import path from 'path'
import { fileURLToPath } from 'url'
import { mkdir, writeFile } from 'fs/promises'
import sharp from 'sharp'
import career from '../sources/data/career.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const height = 60

const escapeXml = (value) =>
{
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
}

const createTexture = async (line1, line2, width) =>
{
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#000000"/>
    <text x="6" y="24" fill="#ff1f1f" font-family="Arial Black, Arial, sans-serif" font-size="20" font-weight="900">${escapeXml(line1)}</text>
    <text x="6" y="50" fill="#ff1f1f" font-family="Arial, Arial, sans-serif" font-size="16" font-weight="700">${escapeXml(line2)}</text>
</svg>`

    return sharp(Buffer.from(svg)).png().toBuffer()
}

const outputDirs = [
    path.join(root, 'static', 'career'),
    path.join(root, 'resources', 'textures', 'career'),
]

for(const outputDir of outputDirs)
    await mkdir(outputDir, { recursive: true })

for(const [ name, label ] of Object.entries(career.labels))
{
    if(label.hidden)
        continue

    const buffer = await createTexture(label.line1, label.line2, label.width ?? 320)

    for(const outputDir of outputDirs)
    {
        const filePath = path.join(outputDir, `${name}.png`)
        await writeFile(filePath, buffer)
        console.log('wrote', filePath)
    }
}

console.log('Career textures generated.')
