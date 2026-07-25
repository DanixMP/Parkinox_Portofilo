import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dir = path.join(__dirname, '../static/developers')
fs.mkdirSync(dir, { recursive: true })

const people = [
    { file: 'mahdi.png', initials: 'MP', bg: '#1a5c4a', fg: '#2dff7a' },
    { file: 'soheil.png', initials: 'SJ', bg: '#173b5c', fg: '#72c6e8' },
]

for(const person of people)
{
    const size = 512
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <rect width="100%" height="100%" fill="${person.bg}"/>
  <circle cx="256" cy="200" r="90" fill="${person.fg}" opacity="0.25"/>
  <text x="256" y="235" text-anchor="middle" font-family="Arial Black, Arial" font-size="120" font-weight="900" fill="${person.fg}">${person.initials}</text>
</svg>`
    await sharp(Buffer.from(svg)).png().toFile(path.join(dir, person.file))
}

console.log('Wrote', people.map((p) => p.file).join(', '))
