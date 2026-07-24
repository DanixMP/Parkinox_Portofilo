import * as THREE from 'three/webgpu'
import { InteractivePoints } from '../../InteractivePoints.js'
import { InstancedGroup } from '../../InstancedGroup.js'
import { Area } from './Area.js'
import { Fn, texture, uv, vec2, vec3, vec4 } from 'three/tsl'
import gsap from 'gsap'

export class TimeMachineArea extends Area
{
    constructor(model)
    {
        super(model)

        this.setSound()
        this.setRoses()
        this.setInteractivePoint()
        this.setTV()
        this.setAchievement()

        this.game.ticker.events.on('tick', () =>
        {
            this.update()
        }, 10)
    }

    setSound()
    {
        this.sounds = {}
        this.sounds.ding = this.game.audio.register({
            path: 'sounds/cookie/ding.mp3',
            autoplay: false,
            loop: false,
            volume: 0.35,
            antiSpam: 0.15,
        })
    }

    setRoses()
    {
        const baseRose = this.game.resources.roseModel.scene.clone(true)
        baseRose.scale.setScalar(0.68)
        baseRose.position.set(0, 0, 0)
        baseRose.rotation.set(0, 0, 0)

        baseRose.traverse((child) =>
        {
            if(child.isMesh)
            {
                child.castShadow = true
                child.receiveShadow = true
                child.frustumCulled = true
            }
        })

        this.game.materials.updateObject(baseRose)

        const outlet = this.model.getObjectByName('Cylinder')
            ?? this.references.items.get('interactivePoint')[0]

        this.roses = {}
        this.roses.spawnerPosition = outlet.position.clone()
        this.roses.spawnerPosition.y += 1.8
        this.roses.count = 20
        this.roses.visibleCount = 0
        this.roses.realCount = this.roses.count + 2
        this.roses.currentIndex = 0
        this.roses.mass = 0.015
        this.roses.objects = []

        const references = []

        for(let i = 0; i < this.roses.realCount; i++)
        {
            const onDisplay = i >= this.roses.count
            const reference = new THREE.Object3D()

            if(onDisplay)
            {
                reference.position.copy(outlet.position)
                reference.position.y += (i - this.roses.count) * 0.68
            }
            else
            {
                reference.position.copy(this.roses.spawnerPosition)
                reference.position.y += 99
            }

            reference.needsUpdate = true
            references.push(reference)

            const object = this.game.objects.add(
                {
                    model: reference,
                    updateMaterials: false,
                    castShadow: false,
                    receiveShadow: false,
                    parent: null,
                },
                {
                    type: 'dynamic',
                    position: reference.position,
                    rotation: reference.quaternion,
                    friction: 0.7,
                    sleeping: true,
                    enabled: onDisplay,
                    mass: this.roses.mass,
                    colliders: [ { shape: 'ball', parameters: [ 0.8 ], category: 'object' } ],
                    waterGravityMultiplier: -1,
                },
            )

            object.physical.body.lockRotations(true, false)

            this.roses.objects.push(object)
        }

        this.roses.instancedGroup = new InstancedGroup(references, baseRose)
    }

    setInteractivePoint()
    {
        this.interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('interactivePoint')[0].position,
            'Pick a rose',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.giveRose()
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

    giveRose()
    {
        const object = this.roses.objects[this.roses.currentIndex]

        const spawnPosition = this.roses.spawnerPosition.clone()
        spawnPosition.x += (Math.random() - 0.5) * 0.35
        spawnPosition.z += (Math.random() - 0.5) * 0.35

        object.physical.body.setTranslation(spawnPosition)
        object.physical.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true)
        object.physical.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
        object.physical.body.setEnabled(true)
        object.physical.body.wakeUp()

        this.game.ticker.wait(2, () =>
        {
            const impulse = {
                x: (Math.random() - 0.5) * this.roses.mass * 0.8,
                y: Math.random() * this.roses.mass * 1.2,
                z: this.roses.mass * 3,
            }
            object.physical.body.applyImpulse(impulse, true)
            object.physical.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
        })

        this.roses.currentIndex = (this.roses.currentIndex + 1) % this.roses.count
        this.roses.visibleCount = Math.min(this.roses.visibleCount + 1, this.roses.count)

        this.sounds.ding.play()
    }

    setTV()
    {
        let canCollide = true
        let collideIndex = 0

        const screenTextures = [
            this.game.resources.timeMachineScreenFolioTexture,
            this.game.resources.timeMachineScreenMGSTexture,
        ]

        const alertSound = this.game.audio.register({
            path: 'sounds/tv/alert.mp3',
            autoplay: false,
            loop: false,
            volume: 0.3,
            preload: true
        })
    

        const tv = this.references.items.get('tv')[0]
        tv.userData.object.physical.onCollision = (force, position) =>
        {
            if(canCollide)
            {
                canCollide = false
                collideIndex++
                material.outputNode = screenOutputNode()
                material.needsUpdate = true

                const clickSound = this.game.audio.groups.get('click')
                if(clickSound)
                    clickSound.play(true)

                if(collideIndex === 1)
                    alertSound.play()

                gsap.delayedCall(1, () =>
                {
                    canCollide = true
                })
            }
        }

        const screenMesh = this.references.items.get('screen')[0]

        const material = new THREE.MeshBasicNodeMaterial()
        const screenOutputNode = Fn(() =>
        {
            const baseUv = vec2(uv().x, uv().y)
            
            const textureColor = texture(screenTextures[collideIndex % screenTextures.length], baseUv)

            const stripes = texture(
                this.game.noises.perlin,
                vec2(
                    baseUv.y.add(this.game.ticker.elapsedScaledUniform.mul(0.1)),
                    0
                )
            ).r.smoothstep(0, 1)

            return vec4(textureColor.rgb.mul(stripes.mul(collideIndex % screenTextures.length === 0 ? 1 : 3).add(1)), 1)
        })
        material.outputNode = screenOutputNode()

        screenMesh.material = material
    }

    setAchievement()
    {
        this.events.on('boundingIn', () =>
        {
            this.game.achievements.setProgress('areas', 'timeMachine')
        })
    }

    update()
    {
        if(!this.roses?.visibleCount)
            return

        let allSleeping = true

        for(const object of this.roses.objects)
        {
            allSleeping = allSleeping && object.physical.body.isSleeping()

            if(!object.physical.body.isSleeping() && object.physical.body.isEnabled())
                object.visual.object3D.needsUpdate = true
        }

        if(!allSleeping)
            this.roses.instancedGroup.updateBoundings()
    }
}
