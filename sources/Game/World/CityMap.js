import * as THREE from 'three/webgpu'
import { color, texture } from 'three/tsl'
import { Game } from '../Game.js'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'

/**
 * Urmia is a compact, drivable town arranged around one civic
 * parking court. Every street, building and garden is generated in code so
 * the layout stays lightweight and easy to iterate on.
 */
export class CityMap
{
    constructor()
    {
        this.game = Game.getInstance()

        this.coastLine = this.game.terrain.size * 0.34
        this.townHalf = 58
        this.roadWidth = 8
        this.parking = { x: 0, z: 4, w: 50, d: 38 }
        this.office = { x: 0, z: -43, w: 24, d: 18 }
        this.colliders = []

        this.group = new THREE.Group()
        this.group.name = 'urmia'
        this.game.scene.add(this.group)

        this.setMaterials()
        this.setGround()
        this.setRoadNetwork()
        this.setTownBlocks()
        this.setGardens()
        this.setStreetFurniture()
        this.setWayfinding()
        this.setPhysics()
        this.registerRespawns()
    }

    setMaterials()
    {
        const material = (value, options = {}) => new MeshDefaultMaterial({
            colorNode: color(value),
            hasWater: false,
            hasReveal: false,
            ...options,
        })

        this.materials = {
            grass: material('#52715a'),
            grassDark: material('#3f604d'),
            asphalt: material('#293238'),
            asphaltEdge: material('#20272c'),
            line: material('#f1e5c8', { hasLightBounce: false }),
            crossing: material('#f7f0df', { hasLightBounce: false }),
            sidewalk: material('#c9bea8'),
            sidewalkEdge: material('#9d927f'),
            brick: material('#a6523d'),
            brickDark: material('#773b32'),
            sandstone: material('#d9c7a6'),
            cream: material('#eee6d4'),
            sage: material('#77937c'),
            blue: material('#587a84'),
            slate: material('#34464c'),
            roof: material('#4b4b45'),
            roofWarm: material('#765243'),
            wood: material('#76533c'),
            trunk: material('#604634'),
            foliage: material('#3d754f'),
            foliageLight: material('#5b8d5f'),
            water: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#78b6bd'),
                transparent: true,
                opacity: 0.82,
                depthWrite: false,
            }),
            glass: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#91c4ca'),
                transparent: true,
                opacity: 0.72,
                depthWrite: false,
            }),
            glassWarm: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#ffd68a'),
                transparent: true,
                opacity: 0.82,
                depthWrite: false,
            }),
            lamp: new THREE.MeshBasicNodeMaterial({ colorNode: color('#ffd88a') }),
            accent: new THREE.MeshBasicNodeMaterial({ colorNode: color('#f0b84d') }),
        }
    }

    addBox(w, h, d, x, y, z, material, options = {})
    {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
        mesh.position.set(x, y, z)
        mesh.rotation.y = options.rotationY || 0
        mesh.castShadow = options.cast ?? true
        mesh.receiveShadow = options.receive ?? true
        ;(options.parent || this.group).add(mesh)
        return mesh
    }

    addCylinder(radiusTop, radiusBottom, height, x, y, z, material, segments = 10)
    {
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
            material
        )
        mesh.position.set(x, y, z)
        mesh.castShadow = true
        mesh.receiveShadow = true
        this.group.add(mesh)
        return mesh
    }

    addCollider(w, h, d, x, y, z, rotationY = 0)
    {
        const collider = {
            shape: 'cuboid',
            parameters: [ w * 0.5, h * 0.5, d * 0.5 ],
            position: { x, y, z },
            category: 'object',
        }

        if(rotationY)
        {
            const quaternion = new THREE.Quaternion()
            quaternion.setFromEuler(new THREE.Euler(0, rotationY, 0))
            collider.quaternion = quaternion
        }

        this.colliders.push(collider)
    }

    setGround()
    {
        this.addBox(
            this.townHalf * 2,
            0.16,
            this.townHalf * 2,
            0,
            0.02,
            0,
            this.materials.grass,
            { cast: false }
        )

        // Darker outer verge gives the town a soft, planted frame.
        for(const [ x, z, w, d ] of [
            [ -54, 0, 8, 116 ],
            [ 54, 0, 8, 116 ],
            [ 0, -54, 100, 8 ],
            [ 0, 54, 100, 8 ],
        ])
            this.addBox(w, 0.05, d, x, 0.12, z, this.materials.grassDark, { cast: false })
    }

    setRoadNetwork()
    {
        const roads = [
            // Ring road around the parking court.
            { x: -31, z: 3, w: this.roadWidth, d: 92, axis: 'z' },
            { x: 31, z: 3, w: this.roadWidth, d: 92, axis: 'z' },
            { x: 0, z: -23, w: 70, d: this.roadWidth, axis: 'x' },
            { x: 0, z: 29, w: 70, d: this.roadWidth, axis: 'x' },
            // Main boulevard reaches both parking gates.
            { x: 0, z: -27.5, w: 9, d: 17, axis: 'z' },
            { x: 0, z: 43, w: 9, d: 28, axis: 'z' },
            // East and west town approaches.
            { x: -47, z: 29, w: 24, d: 8, axis: 'x' },
            { x: 47, z: 29, w: 24, d: 8, axis: 'x' },
        ]

        for(const road of roads)
        {
            this.addBox(
                road.w,
                0.13,
                road.d,
                road.x,
                0.15,
                road.z,
                this.materials.asphalt,
                { cast: false }
            )
            this.addRoadDashes(road)
        }

        // Warm stone sidewalks hug the ring instead of forming a generic grid.
        const walks = [
            [ -25.5, 3, 2.4, 92 ], [ -36.5, 3, 2.4, 92 ],
            [ 25.5, 3, 2.4, 92 ], [ 36.5, 3, 2.4, 92 ],
            [ 0, -17.5, 48, 2.4 ], [ 0, -28.5, 70, 2.4 ],
            [ 0, 23.5, 48, 2.4 ], [ 0, 34.5, 70, 2.4 ],
            [ -6, -31, 2.2, 10 ], [ 6, -31, 2.2, 10 ],
            [ -6, 43, 2.2, 17 ], [ 6, 43, 2.2, 17 ],
        ]

        for(const [ x, z, w, d ] of walks)
            this.addBox(w, 0.16, d, x, 0.24, z, this.materials.sidewalk, { cast: false })

        this.addCrosswalk(0, -20, 'x')
        this.addCrosswalk(0, 26, 'x')
        this.addCrosswalk(-31, 29, 'z')
        this.addCrosswalk(31, 29, 'z')

        // Small brick thresholds make the central court read as the civic focus.
        this.addBox(12, 0.05, 4, 0, 0.25, -18, this.materials.brick, { cast: false })
        this.addBox(12, 0.05, 4, 0, 0.25, 26, this.materials.brick, { cast: false })
    }

    addRoadDashes(road)
    {
        const alongZ = road.axis === 'z'
        const length = alongZ ? road.d : road.w
        const count = Math.floor(length / 6)

        for(let i = 0; i < count; i++)
        {
            if(i % 2 !== 0)
                continue

            const offset = -length * 0.5 + (i + 0.5) * (length / count)
            this.addBox(
                alongZ ? 0.14 : 1.8,
                0.025,
                alongZ ? 1.8 : 0.14,
                road.x + (alongZ ? 0 : offset),
                0.23,
                road.z + (alongZ ? offset : 0),
                this.materials.line,
                { cast: false }
            )
        }
    }

    addCrosswalk(x, z, direction)
    {
        for(let i = -3; i <= 3; i++)
        {
            this.addBox(
                direction === 'x' ? 0.65 : 4.8,
                0.025,
                direction === 'x' ? 4.8 : 0.65,
                x + (direction === 'x' ? i * 1.05 : 0),
                0.255,
                z + (direction === 'z' ? i * 1.05 : 0),
                this.materials.crossing,
                { cast: false }
            )
        }
    }

    setTownBlocks()
    {
        const buildings = [
            // West: a low, warm market street.
            { name: 'CONTACT US', x: -46, z: -38, w: 14, d: 12, h: 5.2, wall: 'brick', roof: 'roofWarm', awning: '#d8a04d' },
            { name: 'BOOKS', x: -46, z: -11, w: 13, d: 13, h: 6.6, wall: 'sandstone', roof: 'roofWarm', awning: '#5d7e70' },
            { name: 'WAY CAFE', x: -46, z: 9, w: 13, d: 12, h: 4.8, wall: 'cream', roof: 'brickDark', awning: '#a6523d' },
            { name: 'MARKET', x: -47, z: 44, w: 15, d: 13, h: 5.8, wall: 'brick', roof: 'slate', awning: '#e1c45e' },
            // East: taller mixed-use blocks.
            { name: 'ATELIER', x: 46, z: -39, w: 14, d: 12, h: 7.4, wall: 'blue', roof: 'slate', awning: '#d8a04d' },
            { name: 'HOMES', x: 46, z: -10, w: 14, d: 14, h: 10.5, wall: 'sandstone', roof: 'roofWarm' },
            { name: 'CLINIC', x: 46, z: 10, w: 14, d: 12, h: 6.2, wall: 'sage', roof: 'slate', awning: '#f1e5c8' },
            { name: 'HOTEL', x: 47, z: 44, w: 15, d: 13, h: 9.2, wall: 'cream', roof: 'brickDark' },
            // South civic pair frames the entry boulevard.
            { name: 'LIBRARY', x: -17, z: 45, w: 17, d: 13, h: 7.0, wall: 'sandstone', roof: 'roofWarm', columns: true },
            { name: 'TOWN HALL', x: 17, z: 45, w: 17, d: 13, h: 8.2, wall: 'brick', roof: 'slate', columns: true },
            // North corners visually lead toward the developer studio.
            { name: 'SANDBOX', x: -20, z: -44, w: 12, d: 12, h: 5.2, wall: 'sage', roof: 'slate' },
            { name: 'GALLERY', x: 20, z: -44, w: 12, d: 12, h: 5.8, wall: 'cream', roof: 'roofWarm' },
        ]

        for(const definition of buildings)
            this.addBuilding(definition)
    }

    addBuilding(definition)
    {
        const wallMaterial = this.materials[definition.wall]
        const roofMaterial = this.materials[definition.roof]
        const { x, z, w, d, h } = definition

        // Plinth, main volume and parapet create a strong miniature-town silhouette.
        this.addBox(w + 0.7, 0.45, d + 0.7, x, 0.42, z, this.materials.sidewalkEdge)
        this.addBox(w, h, d, x, h * 0.5 + 0.55, z, wallMaterial)
        this.addBox(w + 0.45, 0.35, d + 0.45, x, h + 0.7, z, roofMaterial)

        const floors = Math.max(1, Math.floor((h - 1) / 2.25))
        const frontDirection = x < -30 ? 1 : x > 30 ? -1 : z > 30 ? -1 : 1
        const frontIsX = Math.abs(x) > 30

        for(let floor = 0; floor < floors; floor++)
        {
            const y = 1.75 + floor * 2.15
            const count = Math.max(2, Math.floor((frontIsX ? d : w) / 3))

            for(let index = 0; index < count; index++)
            {
                const offset = (index - (count - 1) * 0.5) * ((frontIsX ? d : w) - 2.2) / Math.max(1, count - 1)
                const glass = (floor + index) % 3 === 0 ? this.materials.glassWarm : this.materials.glass

                if(frontIsX)
                    this.addBox(0.08, 0.95, 1.45, x + frontDirection * (w * 0.5 + 0.05), y, z + offset, glass, { cast: false })
                else
                    this.addBox(1.45, 0.95, 0.08, x + offset, y, z + frontDirection * (d * 0.5 + 0.05), glass, { cast: false })
            }
        }

        // A recessed entrance and a readable shop/civic sign face the ring road.
        if(frontIsX)
        {
            this.addBox(0.1, 2.0, 1.6, x + frontDirection * (w * 0.5 + 0.08), 1.55, z, this.materials.slate)
            if(definition.awning)
                this.addAwning(x + frontDirection * (w * 0.5 + 0.45), z, 2.6, 1.4, frontIsX, definition.awning)
            this.addFacadeSign(definition.name, x + frontDirection * (w * 0.5 + 0.11), 3.45, z, frontDirection > 0 ? Math.PI * 0.5 : -Math.PI * 0.5)
        }
        else
        {
            this.addBox(1.6, 2.0, 0.1, x, 1.55, z + frontDirection * (d * 0.5 + 0.08), this.materials.slate)
            if(definition.awning)
                this.addAwning(x, z + frontDirection * (d * 0.5 + 0.45), 2.6, 1.4, frontIsX, definition.awning)
            this.addFacadeSign(definition.name, x, 3.45, z + frontDirection * (d * 0.5 + 0.11), frontDirection > 0 ? 0 : Math.PI)
        }

        if(definition.columns)
        {
            const columnZ = z - d * 0.5 - 0.6
            for(const dx of [ -w * 0.32, -w * 0.1, w * 0.1, w * 0.32 ])
                this.addCylinder(0.22, 0.27, 3.2, x + dx, 2.05, columnZ, this.materials.cream, 12)

            const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.33, 2.4, 4), roofMaterial)
            roof.position.set(x, h + 2.0, z)
            roof.rotation.y = Math.PI * 0.25
            roof.castShadow = true
            this.group.add(roof)
        }

        this.addCollider(w, h + 0.6, d, x, (h + 0.6) * 0.5, z)
    }

    addAwning(x, z, width, depth, frontIsX, value)
    {
        const material = new THREE.MeshBasicNodeMaterial({ colorNode: color(value) })
        const awning = this.addBox(
            frontIsX ? depth : width,
            0.12,
            frontIsX ? width : depth,
            x,
            2.55,
            z,
            material,
            { cast: false }
        )
        awning.rotation[frontIsX ? 'z' : 'x'] = -Math.PI * 0.08
    }

    addFacadeSign(label, x, y, z, rotationY)
    {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 128
        const context = canvas.getContext('2d')
        context.fillStyle = '#26363a'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#eab654'
        context.fillRect(0, 0, 16, canvas.height)
        context.fillStyle = '#f8f1df'
        const fontSize = label.length > 8 ? 36 : 42
        context.font = `800 ${fontSize}px Nunito, sans-serif`
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(label, canvas.width * 0.52, canvas.height * 0.52)

        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        const signMaterial = new MeshDefaultMaterial({
            colorNode: texture(map),
            hasWater: false,
            hasReveal: false,
            hasLightBounce: false,
            hasFog: false,
            side: THREE.DoubleSide,
        })
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.88), signMaterial)
        sign.position.set(x, y, z)
        sign.rotation.y = rotationY
        sign.renderOrder = 4
        this.group.add(sign)
    }

    setGardens()
    {
        // Two pocket parks break up the urban ring and make the office approach inviting.
        this.addBox(10, 0.18, 11, -18, 0.25, -43, this.materials.grassDark, { cast: false })
        this.addBox(10, 0.18, 11, 18, 0.25, -43, this.materials.grassDark, { cast: false })

        this.addFountain(-18, -43)
        this.addPergola(18, -43)

        const trees = [
            [ -23, -37 ], [ -23, -49 ], [ -14, -49 ],
            [ 14, -49 ], [ 23, -49 ], [ 23, -37 ],
            [ -39, -27 ], [ -39, 24 ], [ 39, -27 ], [ 39, 24 ],
            [ -24, 37 ], [ -9, 37 ], [ 9, 37 ], [ 24, 37 ],
            [ -54, -24 ], [ -54, 23 ], [ 54, -24 ], [ 54, 23 ],
            [ -22, 53 ], [ 22, 53 ],
        ]

        trees.forEach(([ x, z ], index) => this.addTree(x, z, index % 3 === 0 ? 1.15 : 1))
    }

    addTree(x, z, scale = 1)
    {
        this.addCylinder(0.2 * scale, 0.28 * scale, 2.5 * scale, x, 1.4 * scale, z, this.materials.trunk, 8)

        const lower = new THREE.Mesh(
            new THREE.SphereGeometry(1.25 * scale, 9, 7),
            this.materials.foliage
        )
        lower.position.set(x, 3.0 * scale, z)
        lower.castShadow = true
        this.group.add(lower)

        const upper = new THREE.Mesh(
            new THREE.SphereGeometry(0.9 * scale, 9, 7),
            this.materials.foliageLight
        )
        upper.position.set(x - 0.25 * scale, 3.85 * scale, z + 0.1 * scale)
        upper.castShadow = true
        this.group.add(upper)
    }

    addFountain(x, z)
    {
        this.addCylinder(2.5, 2.8, 0.45, x, 0.45, z, this.materials.sandstone, 20)
        this.addCylinder(2.05, 2.05, 0.12, x, 0.72, z, this.materials.water, 20)
        this.addCylinder(0.3, 0.42, 1.5, x, 1.25, z, this.materials.sandstone, 12)
        this.addCollider(5.6, 0.5, 5.6, x, 0.45, z)
    }

    addPergola(x, z)
    {
        for(const dx of [ -3.2, 3.2 ])
        {
            for(const dz of [ -3.2, 3.2 ])
                this.addBox(0.25, 3.2, 0.25, x + dx, 1.8, z + dz, this.materials.wood)
        }

        for(let i = -3; i <= 3; i++)
            this.addBox(7.4, 0.18, 0.24, x, 3.45, z + i * 0.95, this.materials.wood)

        this.addBench(x, z)
    }

    setStreetFurniture()
    {
        const lamps = [
            [ -24, -15 ], [ 24, -15 ], [ -24, 21 ], [ 24, 21 ],
            [ -38, -20 ], [ -38, 2 ], [ -38, 27 ],
            [ 38, -20 ], [ 38, 2 ], [ 38, 27 ],
            [ -8, -28 ], [ 8, -28 ], [ -8, 35 ], [ 8, 35 ],
        ]
        lamps.forEach(([ x, z ]) => this.addLamp(x, z))

        this.addBench(-22, -33, Math.PI * 0.5)
        this.addBench(22, -33, -Math.PI * 0.5)
        this.addBench(-24, 34)
        this.addBench(24, 34, Math.PI)

        // Bollards define the pedestrian threshold without blocking the boulevard.
        for(const z of [ -18, 26 ])
        {
            for(const x of [ -5.2, 5.2 ])
                this.addCylinder(0.16, 0.2, 0.8, x, 0.68, z, this.materials.slate, 10)
        }
    }

    addLamp(x, z)
    {
        this.addCylinder(0.09, 0.15, 4.2, x, 2.3, z, this.materials.slate, 8)
        this.addBox(0.72, 0.18, 0.72, x, 4.45, z, this.materials.lamp, { cast: false })
        this.addBox(0.95, 0.12, 0.95, x, 4.58, z, this.materials.slate)
    }

    addBench(x, z, rotationY = 0)
    {
        const parent = new THREE.Group()
        parent.position.set(x, 0, z)
        parent.rotation.y = rotationY
        this.group.add(parent)

        this.addBox(2.3, 0.18, 0.55, 0, 0.72, 0, this.materials.wood, { parent })
        this.addBox(2.3, 0.18, 0.18, 0, 1.25, 0.32, this.materials.wood, { parent })
        for(const dx of [ -0.9, 0.9 ])
            this.addBox(0.14, 0.72, 0.45, dx, 0.38, 0, this.materials.slate, { parent })
    }

    setWayfinding()
    {
        this.addWayfindingSign('PARKINOX', 'Central parking · Athena Software', -22, 4, 25.2, 0)
        this.addWayfindingSign('STUDIO ↑', 'Meet the team', 7.5, 3.2, -22.8, Math.PI)
        this.addWayfindingSign('MARKET ←', 'Way Cafe · Books · Contact', -30.8, 3.1, 20, Math.PI * 0.5)
    }

    addWayfindingSign(title, subtitle, x, y, z, rotationY)
    {
        const canvas = document.createElement('canvas')
        canvas.width = 768
        canvas.height = 224
        const context = canvas.getContext('2d')
        context.fillStyle = '#173631'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#eab654'
        context.fillRect(0, 0, 18, canvas.height)
        context.fillStyle = '#f8f0dd'
        context.font = '900 64px Nunito, sans-serif'
        context.fillText(title, 52, 92)
        context.fillStyle = '#bed1c1'
        context.font = '700 34px Nunito, sans-serif'
        context.fillText(subtitle, 52, 158)

        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(6.8, 2),
            new MeshDefaultMaterial({
                colorNode: texture(map),
                hasWater: false,
                hasReveal: false,
                hasLightBounce: false,
                hasFog: false,
                side: THREE.DoubleSide,
            })
        )
        sign.position.set(x, y, z)
        sign.rotation.y = rotationY
        sign.scale.x = -1
        sign.renderOrder = 5
        this.group.add(sign)
    }

    setPhysics()
    {
        this.game.objects.add(null, {
            type: 'fixed',
            friction: 1.05,
            restitution: 0,
            colliders: [{
                shape: 'cuboid',
                parameters: [ this.townHalf, 0.3, this.townHalf ],
                position: { x: 0, y: -0.2, z: 0 },
                category: 'floor',
            }],
        })

        if(this.colliders.length)
        {
            this.game.objects.add(null, {
                type: 'fixed',
                friction: 0.6,
                restitution: 0.03,
                colliders: this.colliders,
            })
        }
    }

    registerRespawns()
    {
        const respawns = [
            { name: 'officeExterior', x: 0, z: -29, rotation: Math.PI },
            { name: 'market', x: -35.8, z: 9, rotation: Math.PI * 0.5 },
            { name: 'books', x: -35.8, z: -11, rotation: Math.PI * 0.5 },
            { name: 'contact', x: -35.8, z: -38, rotation: Math.PI * 0.5 },
            { name: 'sandbox', x: -20, z: -36.2, rotation: 0 },
            { name: 'gallery', x: 20, z: -36.2, rotation: 0 },
            { name: 'townHall', x: 14, z: 34, rotation: 0 },
            { name: 'townSquare', x: -18, z: -32, rotation: Math.PI },
        ]

        for(const respawn of respawns)
        {
            this.game.respawns.items.set(respawn.name, {
                name: respawn.name,
                position: new THREE.Vector3(respawn.x, 4, respawn.z),
                rotation: respawn.rotation,
            })
        }
    }
}
