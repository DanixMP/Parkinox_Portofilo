import * as THREE from 'three/webgpu'
import { color, float, Fn, instancedArray, step, texture, uniform, uv } from 'three/tsl'
import { Inputs } from '../../Inputs/Inputs.js'
import { InteractivePoints } from '../../InteractivePoints.js'
import { Area } from './Area.js'
import gsap from 'gsap'
import { MeshDefaultMaterial } from '../../Materials/MeshDefaultMaterial.js'
import profile from '../../../data/profile.js'
import { createSpawnLetter, getLetterCollider } from '../LandingLetters.js'

export class LandingArea extends Area
{
    constructor(model)
    {
        super(model)

        this.localTime = uniform(0)
        this.letterObjects = []

        this.setLetters()
        this.setKiosk()
        this.setControls()
        this.setBonfire()
        this.setAchievement()
    }

    setLetters()
    {
        const references = this.getLetterReferences()

        if(!references.length)
        {
            console.warn('Landing letter references not found')
            return
        }

        for(const reference of references)
        {
            const object = reference.userData.object

            if(object?.visual)
                object.visual.object3D.visible = false

            if(object?.physical)
                object.physical.body.setEnabled(false)
        }

        this.spawnLetters(references)
    }

    getLetterReferences()
    {
        const references = this.references.items.get('letters')
            ?? this.references.items.get('lettersPhysicalDynamic')
            ?? this.references.items.get('lettersPhysicalDynamic.')
            ?? this.references.getStartingWith('letters').get('physicalDynamic')
            ?? this.references.getStartingWith('letters').get('physicalDynamic.')
            ?? []

        return [ ...references ].sort((a, b) =>
        {
            const na = parseInt(a.name.match(/(\d+)\s*$/)?.[1] ?? '0', 10)
            const nb = parseInt(b.name.match(/(\d+)\s*$/)?.[1] ?? '0', 10)
            return na - nb
        })
    }

    spawnLetters(references)
    {
        const geometries = this.game.spawnLetterModels

        if(!geometries?.size)
        {
            console.warn('Spawn letters missing — showing original letter blocks')

            for(const reference of references)
            {
                const object = reference.userData.object

                if(object?.visual)
                    object.visual.object3D.visible = true

                if(object?.physical)
                    object.physical.body.setEnabled(true)
            }

            return
        }

        this.model.updateMatrixWorld(true)

        const refPositions = references.map((reference) =>
        {
            const position = new THREE.Vector3()
            reference.getWorldPosition(position)
            return position
        })

        const direction = new THREE.Vector3().subVectors(
            refPositions[refPositions.length - 1],
            refPositions[0]
        )
        const spacing = direction.length() / (refPositions.length - 1)
        direction.normalize()

        const perpendicular = new THREE.Vector3(-direction.z, 0, direction.x).normalize()
        const center = refPositions[0].clone().add(refPositions[refPositions.length - 1]).multiplyScalar(0.5)

        const sampleObject = references[0].userData.object
        const sampleState = sampleObject?.physical?.initialState
        const rowRotation = new THREE.Quaternion()

        if(sampleState?.rotation)
            rowRotation.set(sampleState.rotation.x, sampleState.rotation.y, sampleState.rotation.z, sampleState.rotation.w)
        else
            rowRotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.game.respawns.getDefault().rotation)

        const originalHalfHeight = 0.5
        const groundContactY = sampleState
            ? sampleState.position.y - originalHalfHeight
            : refPositions[0].y - originalHalfHeight
        const lines = profile.spawnLines

        for(let lineIndex = 0; lineIndex < lines.length; lineIndex++)
        {
            const text = lines[lineIndex].toUpperCase().replace(/[^A-Z]/g, '')

            if(!text.length)
                continue

            const letterSpacing = text.length > 6 ? spacing * 0.72 : spacing
            const lineWidth = letterSpacing * (text.length - 1)
            const lineStart = center.clone().sub(direction.clone().multiplyScalar(lineWidth * 0.5))
            const lineOffset = (lineIndex - (lines.length - 1) * 0.5) * spacing * 1.15

            for(let i = 0; i < text.length; i++)
            {
                const char = text[i]
                const sourceGeometry = geometries.get(char)

                if(!sourceGeometry)
                    continue

                const box = new THREE.Box3().setFromBufferAttribute(sourceGeometry.attributes.position)
                const size = box.getSize(new THREE.Vector3())
                const targetHeight = 1.05
                const scale = targetHeight / Math.max(size.y, 0.001)

                const model = createSpawnLetter(geometries, char, scale)

                if(!model)
                    continue

                const scaledBox = new THREE.Box3().setFromBufferAttribute(model.geometry.attributes.position)
                const half = scaledBox.getSize(new THREE.Vector3()).multiplyScalar(0.5)

                const position = lineStart.clone()
                    .add(direction.clone().multiplyScalar((text.length - 1 - i) * letterSpacing))
                    .add(perpendicular.clone().multiplyScalar(lineOffset))
                position.y = groundContactY + half.y

                const rotation = rowRotation.clone()

                const object = this.game.objects.add(
                    {
                        model,
                        updateMaterials: false,
                        castShadow: true,
                        receiveShadow: true,
                    },
                    {
                        type: 'dynamic',
                        position,
                        rotation,
                        friction: 0.7,
                        mass: 0.12,
                        sleeping: true,
                        colliders: getLetterCollider(model.geometry),
                        waterGravityMultiplier: -1,
                        contactThreshold: 5,
                        onCollision: (force, collisionPosition) =>
                        {
                            this.game.audio.groups.get('hitBrick').playRandomNext(force, collisionPosition)
                        },
                    },
                )

                this.letterObjects.push(object)
            }
        }
    }

    setKiosk()
    {
        // Interactive point
        const interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('kioskInteractivePoint')[0].position,
            'Map',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.inputs.interactiveButtons.clearItems()
                this.game.modals.open('map')
                // interactivePoint.hide()
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )

        // this.game.map.items.get('map').events.on('close', () =>
        // {
        //     interactivePoint.show()
        // })
    }

    setControls()
    {
        // Interactive point
        const interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('controlsInteractivePoint')[0].position,
            'Controls',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.inputs.interactiveButtons.clearItems()
                this.game.menu.open('controls')
                interactivePoint.hide()
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )

        // Menu instance
        const menuInstance = this.game.menu.items.get('controls')

        menuInstance.events.on('close', () =>
        {
            interactivePoint.show()
        })

        menuInstance.events.on('open', () =>
        {
            if(this.game.inputs.mode === Inputs.MODE_GAMEPAD)
                menuInstance.tabs.goTo('gamepad')
            else if(this.game.inputs.mode === Inputs.MODE_MOUSEKEYBOARD)
                menuInstance.tabs.goTo('mouse-keyboard')
            else if(this.game.inputs.mode === Inputs.MODE_TOUCH)
                menuInstance.tabs.goTo('touch')
        })
    }

    setBonfire()
    {
        const position = this.references.items.get('bonfireHashes')[0].position

        // Particles
        let particles = null
        {
            const emissiveMaterial = this.game.materials.getFromName('emissiveOrangeRadialGradient')
    
            const count = 30
            const elevation = uniform(5)
            const positions = new Float32Array(count * 3)
            const scales = new Float32Array(count)
    
    
            for(let i = 0; i < count; i++)
            {
                const i3 = i * 3
    
                const angle = Math.PI * 2 * Math.random()
                const radius = Math.pow(Math.random(), 1.5) * 1
                positions[i3 + 0] = Math.cos(angle) * radius
                positions[i3 + 1] = Math.random()
                positions[i3 + 2] = Math.sin(angle) * radius
    
                scales[i] = 0.02 + Math.random() * 0.06
            }
            
            const positionAttribute = instancedArray(positions, 'vec3').toAttribute()
            const scaleAttribute = instancedArray(scales, 'float').toAttribute()
    
            const material = new THREE.SpriteNodeMaterial()
            material.outputNode = emissiveMaterial.outputNode
    
            const progress = float(0).toVar()
    
            material.positionNode = Fn(() =>
            {
                const newPosition = positionAttribute.toVar()
                progress.assign(newPosition.y.add(this.localTime.mul(newPosition.y)).fract())
    
                newPosition.y.assign(progress.mul(elevation))
                newPosition.xz.addAssign(this.game.wind.direction.mul(progress))
    
                const progressHide = step(0.8, progress).mul(100)
                newPosition.y.addAssign(progressHide)
                
                return newPosition
            })()
            material.scaleNode = Fn(() =>
            {
                const progressScale = progress.remapClamp(0.5, 1, 1, 0)
                return scaleAttribute.mul(progressScale)
            })()
    
            const geometry = new THREE.CircleGeometry(0.5, 8)
    
            particles = new THREE.Mesh(geometry, material)
            particles.visible = false
            particles.position.copy(position)
            particles.count = count
            this.game.scene.add(particles)
        }

        // Hashes
        {
            const alphaNode = Fn(() =>
            {
                const baseUv = uv(1)
                const distanceToCenter = baseUv.sub(0.5).length()
    
                const voronoi = texture(
                    this.game.noises.voronoi,
                    baseUv
                ).g
    
                voronoi.subAssign(distanceToCenter.remap(0, 0.5, 0.3, 0))
    
                return voronoi
            })()
    
            const material = new MeshDefaultMaterial({
                colorNode: color(0x6F6A87),
                alphaNode: alphaNode,
                hasWater: false,
                hasLightBounce: false
            })
    
            const mesh = this.references.items.get('bonfireHashes')[0]
            mesh.material = material
        }

        // Burn
        const burn = this.references.items.get('bonfireBurn')[0]
        burn.visible = false

        // Interactive point
        this.game.interactivePoints.create(
            this.references.items.get('bonfireInteractivePoint')[0].position,
            'Res(e)t',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.reset()

                gsap.delayedCall(2, () =>
                {
                    // Bonfire
                    particles.visible = true
                    burn.visible = true
                    this.game.ticker.wait(2, () =>
                    {
                        particles.geometry.boundingSphere.center.y = 2
                        particles.geometry.boundingSphere.radius = 2
                    })

                    // Sound
                    this.game.audio.groups.get('campfire').items[0].positions.push(position)
                })
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )
    }

    setAchievement()
    {
        this.events.on('boundingIn', () =>
        {
            this.game.achievements.setProgress('areas', 'landing')
        })
        this.events.on('boundingOut', () =>
        {
            this.game.achievements.setProgress('landingLeave', 1)
        })
    }

    update()
    {
        this.localTime.value += this.game.ticker.deltaScaled * 0.1

        for(const object of this.letterObjects)
        {
            if(!object.physical.body.isSleeping() && object.physical.body.isEnabled())
                object.visual.object3D.needsUpdate = true
        }
    }
}
