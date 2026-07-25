/**
 * Generate terrain texture for the miniature-city parking map:
 *   R = slab / road
 *   G = grass
 *   B = water depth (high = water)
 *
 * Matches CityMap + ParkingLot + DevelopersArea footprints.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const size = 512
const worldSize = 192

const parking = { x: 0, z: 4, w: 50, d: 38 }
const office = { x: 0, z: -43, w: 24, d: 18 }
const roadWidth = 8
const townHalf = 58

const distToSegment = (px, pz, ax, az, bx, bz) =>
{
    const abx = bx - ax
    const abz = bz - az
    const apx = px - ax
    const apz = pz - az
    const abLenSq = abx * abx + abz * abz
    const t = abLenSq > 0 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq)) : 0
    return Math.hypot(px - (ax + abx * t), pz - (az + abz * t))
}

const data = Buffer.alloc(size * size * 3)
const coastWidth = 0.16
const beachWidth = 0.09
const coastLine = (worldSize * 0.5) * (1 - 2 * coastWidth)

const arteries = [
    // Ring road around the civic parking court.
    [ -31, -43, -31, 49 ],
    [ 31, -43, 31, 49 ],
    [ -35, -23, 35, -23 ],
    [ -35, 29, 35, 29 ],
    // North/south parking and studio approaches.
    [ 0, -36, 0, -15 ],
    [ 0, 23, 0, townHalf ],
    // East/west town approaches.
    [ -townHalf, 29, -35, 29 ],
    [ 35, 29, townHalf, 29 ],
]

for(let y = 0; y < size; y++)
{
    for(let x = 0; x < size; x++)
    {
        const u = (x + 0.5) / size
        const v = (y + 0.5) / size
        const wx = (u - 0.5) * worldSize
        const wz = (v - 0.5) * worldSize
        const edge = Math.min(u, v, 1 - u, 1 - v)

        let r = 0
        let g = 0
        let b = 0

        if(edge < coastWidth)
        {
            const t = edge / coastWidth
            const deepEnd = 1 - beachWidth / coastWidth
            if(t < deepEnd)
            {
                b = Math.round(255 - 40 * (t / deepEnd))
            }
            else
            {
                const beachT = (t - deepEnd) / (1 - deepEnd)
                const ease = beachT * beachT * (3 - 2 * beachT)
                b = Math.round(215 * (1 - ease))
                r = Math.round(210 * ease)
                g = Math.round(12 * ease)
            }
        }
        else
        {
            // Soft inland city pavement
            r = 195
            g = 18
            b = 0
            if(Math.abs(wx) < townHalf && Math.abs(wz) < townHalf)
            {
                r = ((Math.floor(wx / 8) + Math.floor(wz / 8)) & 1) === 0 ? 210 : 190
                g = 20
            }
        }

        for(const [ ax, az, bx, bz ] of arteries)
        {
            if(distToSegment(wx, wz, ax, az, bx, bz) < roadWidth * 0.55 && edge >= coastWidth * 0.9)
            {
                r = 255
                g = 0
                b = 0
            }
        }

        // Parking lot pad
        if(
            Math.abs(wx - parking.x) < parking.w * 0.5 + 1 &&
            Math.abs(wz - parking.z) < parking.d * 0.5 + 1 &&
            edge >= coastWidth
        )
        {
            r = 255
            g = 0
            b = 0
        }

        // Office pad
        if(
            Math.abs(wx - office.x) < office.w * 0.5 + 1 &&
            Math.abs(wz - office.z) < office.d * 0.5 + 1 &&
            edge >= coastWidth
        )
        {
            r = 245
            g = 8
            b = 0
        }

        const i = (y * size + x) * 3
        data[i] = r
        data[i + 1] = g
        data[i + 2] = b
    }
}

const outPng = path.join(__dirname, '../static/terrain/terrain.png')
await sharp(data, { raw: { width: size, height: size, channels: 3 } }).png().toFile(outPng)

const outRes = path.join(__dirname, '../resources/textures/terrain.png')
if(fs.existsSync(path.dirname(outRes)))
    fs.copyFileSync(outPng, outRes)

console.log('Wrote', outPng, 'coastLine≈', coastLine.toFixed(1))
