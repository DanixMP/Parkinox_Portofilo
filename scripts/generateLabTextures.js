import path from 'path'
import { fileURLToPath } from 'url'
import { access, readFile, writeFile } from 'fs/promises'
import sharp from 'sharp'
import { encodeToKTX2 } from 'ktx2-encoder'
import lab from '../sources/data/lab.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const imagesDir = path.join(root, 'static', 'lab', 'images')
const miniWidth = 240
const miniHeight = 135

const imageDecoder = async (buffer) =>
{
    const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })

    return {
        data,
        width: info.width,
        height: info.height,
    }
}

const encodeKtx = async (buffer, outputPath) =>
{
    const ktxBuffer = await encodeToKTX2(buffer, {
        imageDecoder,
        isUASTC: false,
        qualityLevel: 255,
        generateMipmap: false,
        isSetKTX2SRGBTransferFunc: true,
    })

    await writeFile(outputPath, ktxBuffer)
}

const findSourcePath = async (baseName) =>
{
    for(const extension of [ 'jpg', 'jpeg', 'png', 'webp' ])
    {
        const filePath = path.join(imagesDir, `${baseName}.${extension}`)

        try
        {
            await access(filePath)
            return filePath
        }
        catch
        {
            // Try next extension
        }
    }

    throw new Error(`Missing source image for ${baseName}`)
}

const imageNames = [...new Set(lab.flatMap(entry => [ entry.image, entry.imageMini ]))]

for(const name of imageNames)
{
    const baseName = name.replace(/\.(ktx|png|jpg|jpeg|webp)$/i, '')
    const isMini = baseName.endsWith('-mini')
    const sourceBaseName = isMini ? baseName.replace(/-mini$/, '') : baseName
    const sourcePath = await findSourcePath(sourceBaseName)
    const sourceBuffer = await readFile(sourcePath)

    const outputBuffer = isMini
        ? await sharp(sourceBuffer).resize(miniWidth, miniHeight, { fit: 'cover' }).jpeg({ quality: 90 }).toBuffer()
        : sourceBuffer

    const jpgPath = path.join(imagesDir, `${baseName}.jpg`)
    const ktxPath = path.join(imagesDir, `${baseName}.ktx`)

    if(isMini)
        await writeFile(jpgPath, outputBuffer)
    else if(sourcePath !== jpgPath)
        await writeFile(jpgPath, outputBuffer)

    await encodeKtx(isMini ? outputBuffer : await readFile(jpgPath), ktxPath)
    console.log('wrote', jpgPath, 'and', ktxPath)
}

console.log('Lab textures generated.')
