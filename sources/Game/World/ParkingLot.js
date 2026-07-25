import * as THREE from 'three/webgpu'
import { color, Fn, luminance, texture } from 'three/tsl'
import gsap from 'gsap'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { Game } from '../Game.js'
import { ParkingAccess } from './ParkingAccess.js'

/**
 * The civic parking court at the center of Urmia.
 * A clear north/south spine, planted islands and timber solar canopies make
 * the lot feel like the town's main public place instead of leftover asphalt.
 */
export class ParkingLot
{
    constructor()
    {
        this.game = Game.getInstance()

        this.origin = new THREE.Vector3(0, 0, 4)
        this.lotWidth = 50
        this.lotDepth = 38
        this.stallWidth = 2.8
        this.stallDepth = 5.4
        this.entranceWidth = 9
        this.entrySide = 1
        this.exitSide = -1

        this.group = new THREE.Group()
        this.group.name = 'civicParkingCourt'
        this.game.scene.add(this.group)

        this.access = new ParkingAccess()
        this.access.onRejectEntry = () => this.ejectRejectedVehicle()
        this.isEjecting = false

        this.setMaterials()
        this.setCourt()
        this.setPerimeter()
        this.setStalls()
        this.setParkedCars()
        this.setGardenIslands()
        this.setCanopies()
        this.setGates()
        this.setGroundMarkings()
        this.setUniversityLogo()
        this.setInteractivePoint()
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
            asphalt: material('#252d31'),
            asphaltInset: material('#20272b'),
            line: material('#f3e9d2', { hasLightBounce: false }),
            accessible: material('#68a6b8', { hasLightBounce: false }),
            brick: material('#a6523d'),
            stone: material('#c7b99f'),
            stoneDark: material('#807665'),
            wood: material('#76533c'),
            steel: material('#31454b'),
            planter: material('#8b4c39'),
            foliage: material('#447452'),
            entry: new THREE.MeshBasicNodeMaterial({ colorNode: color('#63bd77') }),
            exit: new THREE.MeshBasicNodeMaterial({ colorNode: color('#e36a59') }),
            glowEntry: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#63bd77'),
                transparent: true,
                opacity: 0.28,
                depthWrite: false,
            }),
            glowExit: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#e36a59'),
                transparent: true,
                opacity: 0.28,
                depthWrite: false,
            }),
            lamp: new THREE.MeshBasicNodeMaterial({ colorNode: color('#ffd786') }),
            canopy: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#5f8991'),
                transparent: true,
                opacity: 0.9,
            }),
        }

        this.carPalette = [
            '#bb5441', '#477688', '#d2a346', '#54775c',
            '#e5dfd0', '#6f5c86', '#283f49', '#a46f4f',
        ]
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

    addCollider(w, h, d, x, y, z, category = 'object')
    {
        this.game.objects.add(null, {
            type: 'fixed',
            friction: category === 'floor' ? 1.2 : 0.55,
            restitution: 0.02,
            colliders: [{
                shape: 'cuboid',
                parameters: [ w * 0.5, h * 0.5, d * 0.5 ],
                position: { x, y, z },
                category,
            }],
        })
    }

    setCourt()
    {
        this.addBox(
            this.lotWidth,
            0.16,
            this.lotDepth,
            this.origin.x,
            0.18,
            this.origin.z,
            this.materials.asphalt,
            { cast: false }
        )
        this.addBox(12, 0.03, 13, 0, 0.28, this.origin.z, this.materials.asphaltInset, { cast: false })

        this.addCollider(
            this.lotWidth,
            0.3,
            this.lotDepth,
            this.origin.x,
            0.02,
            this.origin.z,
            'floor'
        )
    }

    setPerimeter()
    {
        const halfW = this.lotWidth * 0.5
        const halfD = this.lotDepth * 0.5
        const gap = this.entranceWidth * 0.5
        const sideLength = (this.lotWidth - this.entranceWidth) * 0.5

        // Side walls.
        this.addCurb(0.55, this.lotDepth, -halfW, this.origin.z)
        this.addCurb(0.55, this.lotDepth, halfW, this.origin.z)

        // North and south edges leave a ceremonial boulevard opening.
        for(const side of [ -1, 1 ])
        {
            const z = this.origin.z + side * halfD
            this.addCurb(sideLength, 0.55, -gap - sideLength * 0.5, z)
            this.addCurb(sideLength, 0.55, gap + sideLength * 0.5, z)
        }

        // Brick paving marks the inner pedestrian perimeter.
        this.addBox(0.8, 0.04, this.lotDepth - 1.4, -halfW + 1.0, 0.3, this.origin.z, this.materials.brick, { cast: false })
        this.addBox(0.8, 0.04, this.lotDepth - 1.4, halfW - 1.0, 0.3, this.origin.z, this.materials.brick, { cast: false })
    }

    addCurb(w, d, x, z)
    {
        this.addBox(w, 0.55, d, x, 0.47, z, this.materials.stone)
        this.addCollider(w, 0.55, d, x, 0.47, z)
    }

    setStalls()
    {
        const rowDefinitions = [
            { z: this.origin.z - 11.5, rotation: Math.PI },
            { z: this.origin.z + 11.5, rotation: 0 },
        ]
        const xPositions = []

        for(let x = -20.8; x <= 20.8; x += this.stallWidth)
        {
            if(Math.abs(x) < 4.4)
                continue
            xPositions.push(x)
        }

        this.stalls = []

        for(const row of rowDefinitions)
        {
            for(const x of xPositions)
            {
                const stall = {
                    index: this.stalls.length,
                    position: new THREE.Vector3(x, 0.3, row.z),
                    rotation: row.rotation,
                    occupied: false,
                    accessible: Math.abs(x) > 17.5,
                }
                this.stalls.push(stall)
                this.drawStall(stall)
            }
        }
    }

    drawStall(stall)
    {
        const halfW = this.stallWidth * 0.5
        const halfD = this.stallDepth * 0.5
        const lineMaterial = stall.accessible ? this.materials.accessible : this.materials.line

        this.addBox(0.08, 0.025, this.stallDepth, stall.position.x - halfW, 0.31, stall.position.z, lineMaterial, { cast: false })
        this.addBox(0.08, 0.025, this.stallDepth, stall.position.x + halfW, 0.31, stall.position.z, lineMaterial, { cast: false })
        this.addBox(this.stallWidth, 0.025, 0.08, stall.position.x, 0.31, stall.position.z - Math.cos(stall.rotation) * halfD, lineMaterial, { cast: false })

        if(stall.accessible)
        {
            this.addBox(
                0.72,
                0.03,
                0.72,
                stall.position.x,
                0.325,
                stall.position.z,
                this.materials.accessible,
                { cast: false, rotationY: Math.PI * 0.25 }
            )
        }
    }

    setParkedCars()
    {
        let colorIndex = 0

        this.stalls.forEach((stall, index) =>
        {
            if(index % 3 !== 1 || stall.accessible)
                return

            stall.occupied = true
            const bodyMaterial = new MeshDefaultMaterial({
                colorNode: color(this.carPalette[colorIndex++ % this.carPalette.length]),
                hasWater: false,
                hasReveal: false,
            })

            const body = this.addBox(1.82, 0.58, 3.7, stall.position.x, 0.72, stall.position.z, bodyMaterial, { rotationY: stall.rotation })
            const cabin = this.addBox(1.58, 0.58, 1.85, stall.position.x, 1.25, stall.position.z, bodyMaterial, { rotationY: stall.rotation })
            body.castShadow = true
            cabin.castShadow = true

            this.addCollider(1.82, 1.15, 3.7, stall.position.x, 0.8, stall.position.z)
        })
    }

    setGardenIslands()
    {
        for(const x of [ -21.8, 21.8 ])
        {
            this.addBox(2.2, 0.5, 9.5, x, 0.5, this.origin.z, this.materials.planter)
            this.addBox(1.75, 0.16, 8.9, x, 0.84, this.origin.z, this.materials.foliage, { cast: false })
            this.addCollider(2.2, 0.6, 9.5, x, 0.5, this.origin.z)

            for(const zOffset of [ -3, 0, 3 ])
            {
                const trunk = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.12, 0.18, 1.7, 8),
                    this.materials.wood
                )
                trunk.position.set(x, 1.75, this.origin.z + zOffset)
                trunk.castShadow = true
                this.group.add(trunk)

                const crown = new THREE.Mesh(
                    new THREE.SphereGeometry(0.75, 8, 6),
                    this.materials.foliage
                )
                crown.position.set(x, 2.75, this.origin.z + zOffset)
                crown.castShadow = true
                this.group.add(crown)
            }
        }
    }

    setCanopies()
    {
        for(const side of [ -1, 1 ])
        {
            const z = this.origin.z + side * 11.5

            for(const centerX of [ -13, 13 ])
            {
                for(const dx of [ -6.7, 6.7 ])
                {
                    this.addBox(0.18, 3.25, 0.18, centerX + dx, 1.9, z, this.materials.steel)
                }

                const roof = this.addBox(14.5, 0.16, 4.7, centerX, 3.55, z, this.materials.canopy)
                roof.rotation.z = side * Math.PI * 0.025

                // Timber ribs make the canopy feel crafted and cast useful shadows.
                for(let i = -3; i <= 3; i++)
                    this.addBox(0.12, 0.2, 4.9, centerX + i * 2.05, 3.48, z, this.materials.wood)
            }
        }
    }

    setGates()
    {
        const halfD = this.lotDepth * 0.5
        const gates = [
            {
                name: 'entryGate',
                mode: 'entry',
                side: this.entrySide,
                label: 'ENTRY · ورودی',
                color: this.materials.entry,
                glow: this.materials.glowEntry,
                rotation: Math.PI,
            },
            {
                name: 'exitGate',
                mode: 'exit',
                side: this.exitSide,
                label: 'EXIT · خروجی',
                color: this.materials.exit,
                glow: this.materials.glowExit,
                rotation: 0,
            },
        ]

        this.gates = []

        for(const gate of gates)
        {
            const z = this.origin.z + gate.side * halfD

            for(const x of [ -this.entranceWidth * 0.5, this.entranceWidth * 0.5 ])
            {
                this.addBox(0.7, 3.15, 0.7, x, 1.75, z, this.materials.steel)
                this.addBox(0.9, 0.22, 0.9, x, 3.4, z, gate.color, { cast: false })
                this.addCollider(0.7, 3.15, 0.7, x, 1.75, z)
            }

            this.addBox(this.entranceWidth + 1.2, 0.28, 0.5, 0, 3.55, z, this.materials.wood)
            this.addGateSign(gate.label, 0, 3.75, z - gate.side * 0.28, gate.rotation, gate.mode)

            const lineZ = z - gate.side * 0.55
            const glow = this.addBox(this.entranceWidth - 0.6, 0.025, 1.25, 0, 0.32, lineZ, gate.glow, { cast: false })
            this.addBox(this.entranceWidth - 0.9, 0.04, 0.34, 0, 0.345, lineZ, gate.color, { cast: false })

            this.gates.push({
                ...gate,
                lineZ,
                glowMesh: glow,
                pulse: Math.random() * Math.PI * 2,
                cooldownUntil: 0,
                position: new THREE.Vector3(0, 4, z + gate.side * 6),
            })
        }

        this.watchGateCrossings()
    }

    addGateSign(label, x, y, z, rotationY, mode)
    {
        const canvas = document.createElement('canvas')
        canvas.width = 640
        canvas.height = 150
        const context = canvas.getContext('2d')
        context.fillStyle = '#173631'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = mode === 'entry' ? '#63bd77' : '#e36a59'
        context.fillRect(0, 0, 18, canvas.height)
        context.fillStyle = '#f7f0df'
        context.font = '900 58px Vazirmatn, Nunito, sans-serif'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(label, canvas.width * 0.52, canvas.height * 0.53)

        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(6.5, 1.5),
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
        sign.renderOrder = 8
        this.group.add(sign)
    }

    watchGateCrossings()
    {
        this.previousPlayerZ = null

        this.game.ticker.events.on('tick', () =>
        {
            if(!this.game.player)
                return

            const { x, z } = this.game.player.position
            const now = this.game.ticker.elapsed

            for(const gate of this.gates)
            {
                gate.pulse += this.game.ticker.delta * 3
                const scale = 0.95 + Math.sin(gate.pulse) * 0.05
                gate.glowMesh.scale.set(scale, 1, 1)
                gate.glowMesh.material.opacity = 0.2 + Math.sin(gate.pulse) * 0.08
            }

            if(this.previousPlayerZ === null || Math.abs(z - this.previousPlayerZ) > 4)
            {
                this.previousPlayerZ = z
                return
            }

            for(const gate of this.gates)
            {
                if(now < gate.cooldownUntil || Math.abs(x) > this.entranceWidth * 0.5)
                    continue

                const wasOutside = (this.previousPlayerZ - gate.lineZ) * gate.side > 0
                const isOutside = (z - gate.lineZ) * gate.side > 0

                if(gate.mode === 'entry' && wasOutside && !isOutside)
                {
                    gate.cooldownUntil = now + 2.5
                    this.access.onPass(gate.label, 'IN')
                    this.playGateFeedback()
                }
                else if(gate.mode === 'exit' && !wasOutside && isOutside)
                {
                    gate.cooldownUntil = now + 2.5
                    this.access.onPass(gate.label, 'OUT')
                    this.playGateFeedback()
                }
                else if(gate.mode === 'exit' && wasOutside && !isOutside)
                {
                    gate.cooldownUntil = now + 3
                    this.handleWrongWayEntry()
                }
            }

            this.previousPlayerZ = z
        }, 9)
    }

    setGroundMarkings()
    {
        // Direction arrows along the civic spine.
        for(const z of [ this.origin.z - 4, this.origin.z + 4 ])
        {
            this.addBox(0.22, 0.03, 3.5, 0, 0.33, z, this.materials.line, { cast: false })
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.5, 3), this.materials.line)
            tip.rotation.x = Math.PI * 0.5
            tip.rotation.z = z < this.origin.z ? Math.PI : 0
            tip.position.set(0, 0.35, z + (z < this.origin.z ? -2 : 2))
            this.group.add(tip)
        }

        // A sandstone compass ring makes the logo the memorable center point.
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(5.0, 5.35, 48),
            this.materials.stone
        )
        ring.rotation.x = -Math.PI * 0.5
        ring.position.set(this.origin.x, 0.335, this.origin.z)
        this.group.add(ring)
    }

    setUniversityLogo()
    {
        const loader = this.game.resourcesLoader.getLoader('texture')
        loader.load(
            './parking/iau_logo.png?v=5',
            (loadedTexture) =>
            {
                loadedTexture.colorSpace = THREE.SRGBColorSpace
                loadedTexture.flipY = true
                loadedTexture.needsUpdate = true

                const logoMap = texture(loadedTexture)
                const alpha = Fn(() =>
                {
                    const sample = logoMap
                    return sample.a.mul(luminance(sample.rgb).smoothstep(0.05, 0.12))
                })()
                const material = new MeshDefaultMaterial({
                    colorNode: logoMap.rgb,
                    alphaNode: alpha,
                    transparent: true,
                    alphaTest: 0.3,
                    depthWrite: false,
                    hasWater: false,
                    hasReveal: false,
                    hasLightBounce: false,
                    hasCoreShadows: false,
                    hasDropShadows: false,
                    hasFog: false,
                    side: THREE.DoubleSide,
                })
                const logo = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), material)
                logo.rotation.x = -Math.PI * 0.5
                logo.position.set(this.origin.x, 0.35, this.origin.z)
                logo.renderOrder = 3
                this.group.add(logo)
            },
            undefined,
            (error) => console.warn('[ParkingLot] Failed to load university logo', error)
        )
    }

    playGateFeedback()
    {
        this.game.audio?.groups?.get?.('click')?.play?.(true)
    }

    handleWrongWayEntry()
    {
        this.game.achievements.setProgress('wrongWayDriver', 1)
        this.playGateFeedback()
        this.game.view?.roll?.kick?.(0.8)
        this.game.ticker.wait(8, () =>
        {
            this.game.player.respawn('entryGate')
            this.previousPlayerZ = null
        })
    }

    ejectRejectedVehicle()
    {
        if(this.isEjecting)
            return

        const body = this.game.physicalVehicle?.chassis?.physical?.body
        if(!body)
            return

        this.isEjecting = true
        this.game.achievements.setProgress('notAllowedHere', 1)
        this.game.view?.roll?.kick?.(1)

        const outside = new THREE.Vector3(0, 4, this.origin.z + this.lotDepth * 0.5 + 9)
        const position = new THREE.Vector3().copy(body.translation())
        const direction = outside.sub(position).setY(0).normalize()
        const mass = body.mass()

        gsap.delayedCall(0.3, () =>
        {
            body.applyImpulse({
                x: direction.x * mass * 18,
                y: mass * 7,
                z: direction.z * mass * 18,
            }, true)
            body.applyTorqueImpulse({ x: mass, y: mass * 1.6, z: mass * 0.8 }, true)
            this.game.explosions.explode(position, 6, 4, true)
            this.isEjecting = false
        })
    }

    setInteractivePoint()
    {
        const entry = this.gates.find((gate) => gate.mode === 'entry')
        this.game.interactivePoints.create(
            new THREE.Vector3(entry.position.x, 1.4, entry.position.z),
            'ParkinoX · پارکینگ',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () => this.game.player.respawn('entryGate'),
            () => this.game.inputs.interactiveButtons.addItems([ 'interact' ]),
            () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ]),
            () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ])
        )
    }

    registerRespawns()
    {
        for(const gate of this.gates)
        {
            this.game.respawns.items.set(gate.name, {
                name: gate.name,
                position: gate.position.clone(),
                rotation: gate.rotation,
            })
        }

        let freeIndex = 0
        for(const stall of this.stalls)
        {
            if(stall.occupied)
                continue

            const name = `stall${++freeIndex}`
            this.game.respawns.items.set(name, {
                name,
                position: new THREE.Vector3(stall.position.x, 4, stall.position.z),
                rotation: stall.rotation,
            })
        }

        this.game.respawns.defaultName = 'entryGate'

        // The original portfolio spawn is created before this procedural world.
        // Move the player to the new town once the overlay system is available.
        this.game.ticker.wait(5, () =>
        {
            if(this.game.overlay)
                this.game.player.respawn('entryGate')
        })
    }
}
