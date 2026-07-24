import os
import paramiko

PASSWORD = os.environ.get('DEPLOY_PASSWORD', '')
if not PASSWORD:
    raise SystemExit('Set DEPLOY_PASSWORD')

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('192.168.1.50', username='rosalin', password=PASSWORD, timeout=15)

cmds = [
    'df -h /',
    'du -sh /home/rosalin/portfolio /home/rosalin/rose-os /home/rosalin/parinox 2>/dev/null || true',
    'systemctl is-active nginx',
    'curl -sk -o /dev/null -w "parinox:%{http_code}\n" -H Host:parinox.ir https://127.0.0.1/',
    'curl -sk -o /dev/null -w "voip:%{http_code}\n" -H Host:voip.parinox.ir https://127.0.0.1/',
    'curl -sk -o /dev/null -w "yolda:%{http_code}\n" -H Host:yolda.parinox.ir https://127.0.0.1/',
]

for cmd in cmds:
    _, stdout, _ = client.exec_command(cmd)
    print(stdout.read().decode('utf-8', 'replace').strip())

client.close()
