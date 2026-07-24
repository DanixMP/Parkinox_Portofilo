import path from 'path'
import { fileURLToPath } from 'url'
import { readFile, writeFile } from 'fs/promises'
import sharp from 'sharp'
import { encodeToKTX2 } from 'ktx2-encoder'
import projects from '../sources/data/projects.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const imagesDir = path.join(root, 'static', 'projects', 'images')

const imageDecoder = async (buffer) =>
{
    const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })

    return {
        data,
        width: info.width,
        height: info.height,
    }
}

const imageNames = [...new Set(projects.flatMap(project => project.images))]

for(const name of imageNames)
{
    const baseName = name.replace(/\.(ktx|png|jpg|jpeg|webp)$/i, '')
    const pngPath = path.join(imagesDir, `${baseName}.png`)
    const ktxPath = path.join(imagesDir, `${baseName}.ktx`)

    const pngBuffer = await readFile(pngPath)
    const ktxBuffer = await encodeToKTX2(pngBuffer, {
        imageDecoder,
        isUASTC: false,
        qualityLevel: 255,
        generateMipmap: false,
        isSetKTX2SRGBTransferFunc: true,
    })

    await writeFile(ktxPath, ktxBuffer)
    console.log('wrote', ktxPath)
}

console.log('Project textures generated.')
