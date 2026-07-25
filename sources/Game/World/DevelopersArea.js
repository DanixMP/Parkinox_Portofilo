import * as THREE from 'three/webgpu'
import { color, texture } from 'three/tsl'
import gsap from 'gsap'
import { Game } from '../Game.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import developersData from '../../data/developers.js'

/**
 * An enterable studio at the north end of town. The glass doors open through
 * the standard interaction system; crossing the threshold reveals both the
 * in-world portrait wall and an accessible developer directory.
 */
export class DevelopersArea
{
    constructor()
    {
        this.game = Game.getInstance()
        this.center = new THREE.Vector3(0, 0, -43)
        this.developers = developersData
        this.officeW = 24
        this.officeD = 18
        this.wallH = 5.2
        this.doorWidth = 5.2
        this.doorOpen = false
        this.isInside = false
        this.directoryDismissed = false

        this.group = new THREE.Group()
        this.group.name = 'developerStudio'
        this.game.scene.add(this.group)

        this.portraitsGroup = new THREE.Group()
        this.portraitsGroup.visible = false
        this.group.add(this.portraitsGroup)
        this.portraits = []

        this.setMaterials()
        this.setArchitecture()
        this.setEntrance()
        this.setInterior()
        this.setPortraitWall()
        this.setDirectoryDom()
        this.setZone()
        this.setInteractivePoints()
        this.setPhysical()
        this.registerRespawn()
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
            floor: material('#d4c6aa'),
            floorInset: material('#426758'),
            wall: material('#f0e7d4'),
            brick: material('#a6523d'),
            brickDark: material('#733e35'),
            slate: material('#2d4146'),
            wood: material('#7b573e'),
            woodLight: material('#b1875f'),
            desk: material('#6f4c38'),
            foliage: material('#477756'),
            pot: material('#a65c42'),
            glass: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#9bcbd0'),
                transparent: true,
                opacity: 0.32,
                depthWrite: false,
            }),
            glassDoor: new THREE.MeshBasicNodeMaterial({
                colorNode: color('#b7e3e4'),
                transparent: true,
                opacity: 0.55,
                depthWrite: false,
            }),
            screen: new THREE.MeshBasicNodeMaterial({ colorNode: color('#5cb3a2') }),
            lamp: new THREE.MeshBasicNodeMaterial({ colorNode: color('#ffd98d') }),
            accent: new THREE.MeshBasicNodeMaterial({ colorNode: color('#efb84e') }),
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

    setArchitecture()
    {
        const { x: cx, z: cz } = this.center
        const w = this.officeW
        const d = this.officeD
        const h = this.wallH
        const t = 0.38

        // Stone floor and a green central rug guide visitors to the portrait wall.
        this.addBox(w, 0.22, d, cx, 0.2, cz, this.materials.floor)
        this.addBox(7.5, 0.05, d - 3, cx, 0.35, cz, this.materials.floorInset, { cast: false })

        // Brick back wall anchors the portraits.
        this.addBox(w, h, t, cx, h * 0.5 + 0.3, cz - d * 0.5 + t * 0.5, this.materials.brick)

        // Side walls alternate solid brick piers and tall glass bays.
        for(const side of [ -1, 1 ])
        {
            const x = cx + side * (w * 0.5 - t * 0.5)
            this.addBox(t, h, d, x, h * 0.5 + 0.3, cz, this.materials.wall)

            for(const zOffset of [ -5.3, 0, 5.3 ])
            {
                const glass = this.addBox(
                    0.08,
                    3.25,
                    3.25,
                    cx + side * (w * 0.5 + 0.03),
                    2.35,
                    cz + zOffset,
                    this.materials.glass,
                    { cast: false }
                )
                glass.renderOrder = 3
            }
        }

        // Open south facade, split around the sliding door.
        const sideWidth = (w - this.doorWidth) * 0.5
        const frontZ = cz + d * 0.5 - t * 0.5
        for(const side of [ -1, 1 ])
        {
            const x = cx + side * (this.doorWidth + sideWidth) * 0.5
            this.addBox(sideWidth, 1.0, t, x, 0.8, frontZ, this.materials.brickDark)
            this.addBox(sideWidth, 0.6, t, x, h, frontZ, this.materials.slate)
            this.addBox(sideWidth - 0.7, 3.55, 0.08, x, 2.8, frontZ + 0.04, this.materials.glass, { cast: false })
        }

        // Roof frame stays open in the middle so the top-down camera can see inside.
        this.addBox(w + 0.6, 0.35, 0.7, cx, h + 0.65, cz - d * 0.5, this.materials.slate)
        this.addBox(w + 0.6, 0.35, 0.7, cx, h + 0.65, cz + d * 0.5, this.materials.slate)
        this.addBox(0.7, 0.35, d, cx - w * 0.5, h + 0.65, cz, this.materials.slate)
        this.addBox(0.7, 0.35, d, cx + w * 0.5, h + 0.65, cz, this.materials.slate)

        for(const x of [ -8, -4, 0, 4, 8 ])
            this.addBox(0.22, 0.2, d - 1, cx + x, h + 0.52, cz, this.materials.woodLight)

        // A short brick forecourt connects the ring road to the entrance.
        this.addBox(10, 0.14, 6.5, cx, 0.22, cz + d * 0.5 + 3.0, this.materials.brick, { cast: false })
        for(const x of [ -4.4, 4.4 ])
            this.addPlanter(cx + x, cz + d * 0.5 + 2.5)
    }

    setEntrance()
    {
        const frontZ = this.center.z + this.officeD * 0.5 + 0.05

        // Sliding glass door panels. They are intentionally visual-only so the
        // vehicle never becomes trapped if an input device disconnects.
        this.doors = []
        for(const side of [ -1, 1 ])
        {
            const door = new THREE.Group()
            door.position.set(side * 1.25, 0, frontZ)
            this.group.add(door)

            this.addBox(2.4, 3.25, 0.11, 0, 2.0, 0, this.materials.glassDoor, { parent: door, cast: false })
            this.addBox(0.12, 3.45, 0.15, -side * 1.1, 2.0, 0, this.materials.slate, { parent: door })
            this.addBox(2.4, 0.12, 0.15, 0, 3.65, 0, this.materials.slate, { parent: door })
            this.addBox(2.4, 0.12, 0.15, 0, 0.35, 0, this.materials.slate, { parent: door })
            this.addBox(0.12, 0.65, 0.18, -side * 0.35, 2.0, 0.12, this.materials.accent, { parent: door, cast: false })

            this.doors.push({ side, group: door, closedX: side * 1.25, openX: side * 3.7 })
        }

        this.addStudioSign()
    }

    addStudioSign()
    {
        const canvas = document.createElement('canvas')
        canvas.width = 1024
        canvas.height = 256
        const context = canvas.getContext('2d')
        context.fillStyle = '#173631'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#efb84e'
        context.fillRect(0, 0, 20, canvas.height)
        context.fillStyle = '#fff5df'
        context.font = '900 92px Nunito, sans-serif'
        context.fillText('ATHENA SOFTWARE', 58, 112)
        context.fillStyle = '#c7d8c8'
        context.font = '700 46px Vazirmatn, Nunito, sans-serif'
        context.fillText('Developer office · دفتر توسعه‌دهندگان', 58, 190)

        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(9.2, 2.3),
            new MeshDefaultMaterial({
                colorNode: texture(map),
                hasWater: false,
                hasReveal: false,
                hasLightBounce: false,
                hasFog: false,
                side: THREE.DoubleSide,
            })
        )
        sign.position.set(this.center.x, 4.65, this.center.z + this.officeD * 0.5 + 0.25)
        sign.renderOrder = 6
        this.group.add(sign)
    }

    setInterior()
    {
        const { x: cx, z: cz } = this.center

        // Reception desk near the entrance.
        this.addBox(5.2, 0.18, 1.3, cx - 5.8, 1.0, cz + 4.2, this.materials.desk)
        this.addBox(5.2, 1.0, 0.18, cx - 5.8, 0.55, cz + 4.75, this.materials.wood)
        this.addBox(1.2, 0.72, 0.08, cx - 5.8, 1.52, cz + 3.8, this.materials.screen, { cast: false })

        // Four work tables line the side bays while the center remains drivable.
        const deskDefinitions = [
            [ -7.2, -2.5, Math.PI * 0.5 ],
            [ -7.2, 1.4, Math.PI * 0.5 ],
            [ 7.2, -2.5, -Math.PI * 0.5 ],
            [ 7.2, 1.4, -Math.PI * 0.5 ],
        ]

        for(const [ dx, dz, rotation ] of deskDefinitions)
        {
            const desk = new THREE.Group()
            desk.position.set(cx + dx, 0, cz + dz)
            desk.rotation.y = rotation
            this.group.add(desk)

            this.addBox(2.9, 0.16, 1.45, 0, 1.0, 0, this.materials.desk, { parent: desk })
            for(const x of [ -1.2, 1.2 ])
                this.addBox(0.12, 1.0, 0.12, x, 0.5, 0, this.materials.slate, { parent: desk })
            this.addBox(1.25, 0.82, 0.08, 0, 1.56, -0.38, this.materials.screen, { parent: desk, cast: false })
            this.addBox(0.85, 0.13, 0.85, 0, 0.55, 1.05, this.materials.slate, { parent: desk })
            this.addBox(0.85, 0.9, 0.12, 0, 1.0, 1.38, this.materials.slate, { parent: desk })
        }

        // Warm ceiling lamps run along the open central aisle.
        for(const zOffset of [ -4.8, 0, 4.8 ])
            this.addBox(3.0, 0.08, 0.75, cx, this.wallH + 0.32, cz + zOffset, this.materials.lamp, { cast: false })

        this.addPlanter(cx - 10, cz - 7)
        this.addPlanter(cx + 10, cz - 7)
    }

    addPlanter(x, z)
    {
        this.addBox(1.15, 0.65, 1.15, x, 0.55, z, this.materials.pot)
        this.addBox(0.85, 1.15, 0.85, x, 1.4, z, this.materials.foliage)
    }

    setPortraitWall()
    {
        const loader = this.game.resourcesLoader.getLoader('texture')
        const spacing = 5.2
        const startX = this.center.x - (this.developers.length - 1) * spacing * 0.5
        const wallZ = this.center.z - this.officeD * 0.5 + 0.28

        this.developers.forEach((developer, index) =>
        {
            const portrait = new THREE.Group()
            portrait.position.set(startX + index * spacing, 0, wallZ)
            portrait.scale.setScalar(0.01)
            this.portraitsGroup.add(portrait)

            this.addBox(4.2, 4.45, 0.16, 0, 2.55, 0, this.materials.slate, { parent: portrait })
            this.addBox(3.7, 3.05, 0.08, 0, 3.05, 0.11, this.materials.brickDark, { parent: portrait, cast: false })

            const photo = new THREE.Mesh(
                new THREE.PlaneGeometry(2.85, 2.85),
                new MeshDefaultMaterial({
                    colorNode: color('#36504f'),
                    hasWater: false,
                    hasReveal: false,
                    hasLightBounce: false,
                    hasFog: false,
                    side: THREE.DoubleSide,
                })
            )
            photo.position.set(0, 3.08, 0.17)
            portrait.add(photo)

            loader.load(
                developer.image,
                (loadedTexture) =>
                {
                    loadedTexture.colorSpace = THREE.SRGBColorSpace
                    loadedTexture.flipY = true
                    loadedTexture.needsUpdate = true
                    photo.material = new MeshDefaultMaterial({
                        colorNode: texture(loadedTexture),
                        hasWater: false,
                        hasReveal: false,
                        hasLightBounce: false,
                        hasFog: false,
                        side: THREE.DoubleSide,
                    })
                },
                undefined,
                () => console.warn('[DevelopersArea] Failed to load', developer.image)
            )

            const plaqueMap = this.createPortraitLabel(developer)
            const plaque = new THREE.Mesh(
                new THREE.PlaneGeometry(3.65, 0.95),
                new MeshDefaultMaterial({
                    colorNode: texture(plaqueMap),
                    hasWater: false,
                    hasReveal: false,
                    hasLightBounce: false,
                    hasFog: false,
                    side: THREE.DoubleSide,
                })
            )
            plaque.position.set(0, 1.08, 0.18)
            portrait.add(plaque)

            this.portraits.push({ developer, portrait })
        })
    }

    createPortraitLabel(developer)
    {
        const canvas = document.createElement('canvas')
        canvas.width = 768
        canvas.height = 200
        const context = canvas.getContext('2d')
        context.fillStyle = '#173631'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#efb84e'
        context.fillRect(0, 0, 16, canvas.height)
        context.fillStyle = '#fff5df'
        context.font = '800 48px Nunito, sans-serif'
        context.fillText(developer.name, 42, 78)
        context.fillStyle = '#bcd1c1'
        context.font = '700 34px Vazirmatn, Nunito, sans-serif'
        context.fillText(`${developer.role} · ${developer.roleFa}`, 42, 142)

        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        map.needsUpdate = true
        return map
    }

    setDirectoryDom()
    {
        this.directory = this.game.domElement.querySelector('.js-office-directory')
        this.directoryList = this.game.domElement.querySelector('.js-office-directory-list')
        this.directoryClose = this.game.domElement.querySelector('.js-office-directory-close')

        if(this.directoryList)
        {
            this.directoryList.innerHTML = this.developers.map((developer) =>
            {
                const content = `
                    <img src="${developer.image}" alt="" width="72" height="72" />
                    <span class="member-copy">
                        <strong>${developer.name}</strong>
                        <span>${developer.role}</span>
                        <small>${developer.roleFa}</small>
                    </span>
                    ${developer.url ? '<span class="member-arrow" aria-hidden="true">↗</span>' : ''}
                `

                return developer.url
                    ? `<a class="member" href="${developer.url}" target="_blank" rel="noreferrer" data-developer="${developer.id}" aria-label="Open ${developer.name}'s profile">${content}</a>`
                    : `<div class="member" data-developer="${developer.id}">${content}</div>`
            }).join('')
        }

        this.directoryClose?.addEventListener('click', () =>
        {
            this.directoryDismissed = true
            this.hideDirectory()
        })

        window.addEventListener('keydown', (event) =>
        {
            const isEscape = event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape'
            if(isEscape && this.directory?.classList.contains('is-visible'))
            {
                this.directoryDismissed = true
                this.hideDirectory()
            }
        })
    }

    setZone()
    {
        const zone = this.game.zones.create('cylinder', this.center, 7.8)
        zone.events.on('enter', () => this.enterStudio())
        zone.events.on('leave', () => this.leaveStudio())
    }

    setInteractivePoints()
    {
        this.game.interactivePoints.create(
            new THREE.Vector3(this.center.x, 1.5, this.center.z + this.officeD * 0.5 + 2.2),
            'Open Athena Software · ورود',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () => this.openDoors(),
            () => this.game.inputs.interactiveButtons.addItems([ 'interact' ]),
            () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ]),
            () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ])
        )

        const spacing = 5.2
        const startX = this.center.x - (this.developers.length - 1) * spacing * 0.5
        const wallZ = this.center.z - this.officeD * 0.5 + 1.2

        this.developers.forEach((developer, index) =>
        {
            this.game.interactivePoints.create(
                new THREE.Vector3(startX + index * spacing, 2.0, wallZ),
                developer.name.split(' ')[0],
                InteractivePoints.ALIGN_RIGHT,
                InteractivePoints.STATE_CONCEALED,
                () =>
                {
                    this.directoryDismissed = false
                    this.showDirectory(developer.id)
                },
                () => this.game.inputs.interactiveButtons.addItems([ 'interact' ]),
                () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ]),
                () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ])
            )
        })
    }

    openDoors()
    {
        if(this.doorOpen)
            return

        this.doorOpen = true
        this.game.audio?.groups?.get?.('click')?.play?.(true)

        for(const door of this.doors)
        {
            gsap.to(door.group.position, {
                x: door.openX,
                duration: 0.85,
                ease: 'power3.inOut',
            })
        }
    }

    enterStudio()
    {
        if(this.isInside)
            return

        this.isInside = true
        this.openDoors()
        this.portraitsGroup.visible = true

        this.portraits.forEach(({ portrait }, index) =>
        {
            portrait.scale.setScalar(0.01)
            gsap.to(portrait.scale, {
                x: 1,
                y: 1,
                z: 1,
                duration: 0.5,
                delay: index * 0.08,
                ease: 'back.out(1.45)',
            })
        })

        if(!this.directoryDismissed)
            this.showDirectory()
    }

    leaveStudio()
    {
        if(!this.isInside)
            return

        this.isInside = false
        this.directoryDismissed = false
        this.hideDirectory()

        this.portraits.forEach(({ portrait }, index) =>
        {
            gsap.to(portrait.scale, {
                x: 0.01,
                y: 0.01,
                z: 0.01,
                duration: 0.24,
                delay: index * 0.035,
                ease: 'power2.in',
                onComplete: () =>
                {
                    if(!this.isInside && index === this.portraits.length - 1)
                        this.portraitsGroup.visible = false
                },
            })
        })
    }

    showDirectory(activeDeveloperId = null)
    {
        if(!this.directory)
            return

        this.directory.classList.add('is-visible')
        this.directory.setAttribute('aria-hidden', 'false')
        this.directory.querySelectorAll('[data-developer]').forEach((element) =>
        {
            element.classList.toggle('is-active', element.dataset.developer === activeDeveloperId)
        })
    }

    hideDirectory()
    {
        this.directory?.classList.remove('is-visible')
        this.directory?.setAttribute('aria-hidden', 'true')
    }

    setPhysical()
    {
        const { x: cx, z: cz } = this.center
        const w = this.officeW
        const d = this.officeD
        const h = this.wallH
        const t = 0.38
        const sideWidth = (w - this.doorWidth) * 0.5

        this.game.objects.add(null, {
            type: 'fixed',
            friction: 0.65,
            restitution: 0.02,
            colliders: [
                { shape: 'cuboid', parameters: [ w * 0.5, 0.15, d * 0.5 ], position: { x: cx, y: 0.08, z: cz }, category: 'floor' },
                { shape: 'cuboid', parameters: [ w * 0.5, h * 0.5, t * 0.5 ], position: { x: cx, y: h * 0.5, z: cz - d * 0.5 }, category: 'object' },
                { shape: 'cuboid', parameters: [ t * 0.5, h * 0.5, d * 0.5 ], position: { x: cx - w * 0.5, y: h * 0.5, z: cz }, category: 'object' },
                { shape: 'cuboid', parameters: [ t * 0.5, h * 0.5, d * 0.5 ], position: { x: cx + w * 0.5, y: h * 0.5, z: cz }, category: 'object' },
                {
                    shape: 'cuboid',
                    parameters: [ sideWidth * 0.5, h * 0.5, t * 0.5 ],
                    position: { x: cx - (this.doorWidth + sideWidth) * 0.5, y: h * 0.5, z: cz + d * 0.5 },
                    category: 'object',
                },
                {
                    shape: 'cuboid',
                    parameters: [ sideWidth * 0.5, h * 0.5, t * 0.5 ],
                    position: { x: cx + (this.doorWidth + sideWidth) * 0.5, y: h * 0.5, z: cz + d * 0.5 },
                    category: 'object',
                },
            ],
        })
    }

    registerRespawn()
    {
        this.game.respawns.items.set('officeInterior', {
            name: 'officeInterior',
            position: new THREE.Vector3(this.center.x, 4, this.center.z + 3.8),
            rotation: Math.PI,
        })
    }
}
