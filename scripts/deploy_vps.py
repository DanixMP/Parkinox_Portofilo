#!/usr/bin/env python3
import os
import sys
import tarfile
import tempfile
from pathlib import Path

import paramiko
from scp import SCPClient

HOST = os.environ.get('DEPLOY_HOST', '192.168.1.50')
USER = os.environ.get('DEPLOY_USER', 'rosalin')
PASSWORD = os.environ.get('DEPLOY_PASSWORD', '')
SUDO_PASSWORD = os.environ.get('DEPLOY_SUDO_PASSWORD', PASSWORD)
REMOTE_DIR = '/home/rosalin/portfolio'
ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'

NGINX_CONFIG = r'''# parinox.ir — Mahdi Pourghaffar portfolio (static)
server {
    server_name parinox.ir www.parinox.ir;

    root /home/rosalin/portfolio;
    index index.html;

    client_max_body_size 50M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|wasm|ktx|glb|mp3|ogg|webp|png|jpg|jpeg|svg|ico|woff2?|ttf)$ {
        expires 7d;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    listen 443 ssl;
    listen [::]:443 ssl;
    ssl_certificate /etc/letsencrypt/live/voip.parinox.ir/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voip.parinox.ir/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

server {
    if ($host = www.parinox.ir) {
        return 301 https://$host$request_uri;
    }

    if ($host = parinox.ir) {
        return 301 https://$host$request_uri;
    }

    listen 80;
    listen [::]:80;
    server_name parinox.ir www.parinox.ir;
    return 404;
}
'''


def run(client, command, sudo=False):
    if sudo:
        command = f"echo '{SUDO_PASSWORD}' | sudo -S bash -lc {repr(command)}"
    stdin, stdout, stderr = client.exec_command(command, get_pty=True)
    out = stdout.read().decode(errors='replace')
    err = stderr.read().decode(errors='replace')
    code = stdout.channel.recv_exit_status()
    return code, out, err


def main():
    if not DIST.exists():
        print('dist/ not found — run npm run build first', file=sys.stderr)
        sys.exit(1)

    if not PASSWORD:
        print('Set DEPLOY_PASSWORD (and optionally DEPLOY_SUDO_PASSWORD) before running.', file=sys.stderr)
        sys.exit(1)

    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    print(f'Connecting to {HOST}...')
    client.connect(HOST, username=USER, password=PASSWORD, timeout=30)

    print('Inspecting server...')
    for cmd in [
        'hostname',
        'df -h /home/rosalin',
        'ss -tlnp | grep -E ":3000|:8000|:3001" || true',
    ]:
        code, out, _ = run(client, cmd)
        print(out)

    print('Creating remote directory...')
    run(client, f'mkdir -p {REMOTE_DIR}')

    print('Packaging dist...')
    with tempfile.NamedTemporaryFile(suffix='.tar.gz', delete=False) as tmp:
        tar_path = tmp.name
        with tarfile.open(tar_path, 'w:gz') as tar:
            tar.add(DIST, arcname='.')

    try:
        print('Uploading build (this may take a while)...')
        with SCPClient(client.get_transport(), progress=lambda f, s, t: None) as scp:
            scp.put(tar_path, '/tmp/portfolio-deploy.tar.gz')

        print('Extracting on server...')
        run(client, f'rm -rf {REMOTE_DIR}/*')
        run(client, f'tar -xzf /tmp/portfolio-deploy.tar.gz -C {REMOTE_DIR}')
        run(client, 'rm -f /tmp/portfolio-deploy.tar.gz')
    finally:
        os.unlink(tar_path)

    print('Backing up nginx config...')
    run(client, 'cp /etc/nginx/sites-available/parinox /etc/nginx/sites-available/parinox.bak-$(date +%Y%m%d%H%M%S)', sudo=True)

    print('Writing new nginx config...')
    sftp = client.open_sftp()
    with sftp.file('/tmp/parinox-nginx.conf', 'w') as f:
        f.write(NGINX_CONFIG)
    sftp.close()

    run(client, 'mv /tmp/parinox-nginx.conf /etc/nginx/sites-available/parinox', sudo=True)
    run(client, 'nginx -t', sudo=True)
    run(client, 'systemctl reload nginx', sudo=True)

    print('Setting permissions...')
    run(client, f'chown -R rosalin:rosalin {REMOTE_DIR}', sudo=True)

    code, out, err = run(client, f'ls -la {REMOTE_DIR} | head -20')
    print(out)

    print('Deployment complete.')
    print('Main site: https://parinox.ir')
    print('Subdomains (voip, yolda) unchanged.')
    client.close()


if __name__ == '__main__':
    main()
