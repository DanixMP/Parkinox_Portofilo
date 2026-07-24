import * as THREE from 'three/webgpu'
import { attribute, float, Fn, luminance } from 'three/tsl'
import { VOXLoader, buildMesh } from 'three/addons/loaders/VOXLoader.js'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import profile from '../../data/profile.js'

const createLetterMaterial = () =>
{
    const colorAttr = attribute('color', 'vec3')

    return new MeshDefaultMaterial({
        colorNode: colorAttr,
        alphaNode: Fn(() =>
        {
            const lum = luminance(colorAttr)
            return lum.greaterThan(0.97).select(float(0), float(1))
        })(),
        transparent: true,
        hasWater: false,
        hasLightBounce: false,
        hasReveal: false,
    })
}

const stripNearWhiteFaces = (geometry) =>
{
    const colorAttr = geometry.attributes.color

    if(!colorAttr || !geometry.index)
        return

    const colors = colorAttr.array
    const indices = geometry.index.array
    const kept = []

    for(let i = 0; i < indices.length; i += 3)
    {
        let remove = true

        for(let j = 0; j < 3; j++)
        {
            const vi = indices[i + j] * 3
            const r = colors[vi]
            const g = colors[vi + 1]
            const b = colors[vi + 2]
            const lum = r * 0.299 + g * 0.587 + b * 0.114

            if(lum < 0.97)
            {
                remove = false
                break
            }
        }

        if(!remove)
        {
            kept.push(indices[i], indices[i + 1], indices[i + 2])
        }
    }

    geometry.setIndex(kept)
}

const prepareLetterGeometry = (geometry) =>
{
    geometry.rotateX(-Math.PI * 0.5)
    geometry.rotateY(Math.PI)
    geometry.rotateZ(Math.PI)
    stripNearWhiteFaces(geometry)
    geometry.computeBoundingBox()

    const box = geometry.boundingBox
    const center = new THREE.Vector3()
    box.getCenter(center)

    geometry.translate(-center.x, -box.min.y, -center.z)
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()

    return geometry
}

const getSpawnCharacters = (lines = profile.spawnLines) =>
{
    const characters = new Set()

    for(const line of lines)
    {
        for(const char of line.toUpperCase())
        {
            if(char >= 'A' && char <= 'Z')
                characters.add(char)
        }
    }

    return [ ...characters ]
}

export const preloadSpawnLetters = async (lines = profile.spawnLines) =>
{
    const loader = new VOXLoader()
    const characters = getSpawnCharacters(lines)
    const geometries = new Map()

    await Promise.all(characters.map(async (char) =>
    {
        try
        {
            const result = await loader.loadAsync(`/letters/MagicaVoxel/${char}.vox`)

            if(!result.chunks?.[0])
            {
                console.warn(`Letter "${char}" has no voxel chunk`)
                return
            }

            const mesh = buildMesh(result.chunks[0])
            prepareLetterGeometry(mesh.geometry)
            geometries.set(char, mesh.geometry)
        }
        catch(error)
        {
            console.warn(`Could not preload letter "${char}"`, error)
        }
    }))

    if(geometries.size === 0)
        console.error('No spawn letters loaded — check static/letters/MagicaVoxel/')

    return geometries
}

export const createSpawnLetter = (geometries, char, scale = 1) =>
{
    const source = geometries.get(char)

    if(!source)
        return null

    const geometry = source.clone()

    if(scale !== 1)
        geometry.scale(scale, scale, scale)

    const mesh = new THREE.Mesh(geometry, createLetterMaterial())
    mesh.castShadow = true
    mesh.receiveShadow = true

    return mesh
}

export const getLetterCollider = (geometry) =>
{
    const positions = geometry.attributes.position.array
    const indices = geometry.index?.array

    if(indices?.length >= 9)
    {
        return [
            {
                shape: 'hull',
                parameters: [ positions, indices ],
                category: 'object',
            },
        ]
    }

    geometry.computeBoundingBox()
    const size = geometry.boundingBox.getSize(new THREE.Vector3())

    return [
        {
            shape: 'cuboid',
            parameters: [ size.x * 0.5, size.y * 0.5, size.z * 0.5 ],
            category: 'object',
        },
    ]
}
