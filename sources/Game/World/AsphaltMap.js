import * as THREE from 'three/webgpu'
import { color } from 'three/tsl'
import { Game } from '../Game.js'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'

/**
 * Full inland asphalt-tile map with continuous physics so the car
 * never falls through terrain dead spots.
 */
export class AsphaltMap
{
    constructor()
    {
        this.game = Game.getInstance()

        this.mapHalf = this.game.terrain.size * 0.5
        this.coastLine = this.mapHalf * (1 - 2 * 0.16) // ~65.3
        this.tileSize = 6

        this.group = new THREE.Group()
        this.group.name = 'asphaltMap'
        this.game.scene.add(this.group)

        this.setMaterials()
        this.setTiles()
        this.setPhysicalGround()
    }

    setMaterials()
    {
        this.materials = {
            tileA: new MeshDefaultMaterial({
                colorNode: color('#2c2c30'),
                hasWater: false,
                hasReveal: false,
            }),
            tileB: new MeshDefaultMaterial({
                colorNode: color('#26262a'),
                hasWater: false,
                hasReveal: false,
            }),
            joint: new MeshDefaultMaterial({
                colorNode: color('#1a1a1e'),
                hasWater: false,
                hasReveal: false,
                hasLightBounce: false,
            }),
        }
    }

    setTiles()
    {
        const coast = this.coastLine - 0.5
        const size = this.tileSize
        const half = size * 0.5
        const gap = 0.08

        for(let x = -coast + half; x <= coast - half + 0.01; x += size)
        {
            for(let z = -coast + half; z <= coast - half + 0.01; z += size)
            {
                // Skip tiles that sit mostly in deep water fringe
                if(Math.abs(x) > coast || Math.abs(z) > coast)
                    continue

                const ix = Math.round((x + coast) / size)
                const iz = Math.round((z + coast) / size)
                const material = ((ix + iz) & 1) === 0 ? this.materials.tileA : this.materials.tileB

                const tile = new THREE.Mesh(
                    new THREE.BoxGeometry(size - gap, 0.1, size - gap),
                    material
                )
                tile.position.set(x, 0.05, z)
                tile.receiveShadow = true
                tile.castShadow = false
                this.group.add(tile)
            }
        }
    }

    setPhysicalGround()
    {
        // Continuous flat collider covering the whole inland map
        const half = this.coastLine - 0.25
        this.game.objects.add(
            null,
            {
                type: 'fixed',
                friction: 1.0,
                restitution: 0,
                colliders: [
                    {
                        shape: 'cuboid',
                        parameters: [ half, 0.25, half ],
                        position: { x: 0, y: -0.2, z: 0 },
                        category: 'floor',
                    },
                ],
            }
        )
    }
}
