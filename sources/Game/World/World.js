import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { Floor } from './Floor.js'
import { Grid } from './Grid.js'
import { color, Fn, normalWorld, texture, vec4 } from 'three/tsl'
import { WaterSurface } from './WaterSurface.js'
import { VisualVehicle } from './VisualVehicle.js'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import { Confetti } from './Confetti.js'
import { Intro } from './Intro.js'
import { ParkingLot } from './ParkingLot.js'
import { DevelopersArea } from './DevelopersArea.js'
import { CityMap } from './CityMap.js'
import { CafeStop } from './CafeStop.js'
import { GalleryEaster } from './GalleryEaster.js'
import { BooksStop } from './BooksStop.js'
import { ContactStop } from './ContactStop.js'
import { WorkshopSandbox } from './WorkshopSandbox.js'
import { Whispers } from './Whispers.js'

export class World
{
    constructor()
    {
        this.game = Game.getInstance()

        this.step(0)
    }

    step(step)
    {
        if(step === 0)
        {
            this.grid = new Grid()
            this.intro = new Intro()
        }
        else if(step === 1)
        {
            // Parking-focused world: keep driving core, skip portfolio areas
            this.visualVehicle = new VisualVehicle(this.game.resources.vehicle.scene)
            this.floor = new Floor()
            this.waterSurface = new WaterSurface()
            this.confetti = new Confetti()
            // PoleLights skipped — portfolio placements don't match the city map
            this.cityMap = new CityMap()
            this.parkingLot = new ParkingLot()
            this.developersArea = new DevelopersArea()
            this.cafeStop = new CafeStop()
            this.booksStop = new BooksStop()
            this.contactStop = new ContactStop()
            this.workshopSandbox = new WorkshopSandbox()
            this.galleryEaster = new GalleryEaster()
        }
        else if(step === 2)
        {
            this.whispers = new Whispers()
        }
    }

    setPhysicalFloor()
    {
        this.game.objects.add(
            null,
            {
                type: 'fixed',
                friction: 0.25,
                restitution: 0,
                colliders: [
                    { shape: 'cuboid', parameters: [ 1000, 1, 1000 ], position: { x: 0, y: - 1.01, z: 0 }, category: 'floor' },
                ]
            }
        )
    }

    setTestKtx()
    {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(10, 10, 10),
            new THREE.MeshBasicNodeMaterial(),
        )
        mesh.material.outputNode = vec4(
            texture(this.game.resources.paletteTexture).rgb,
            1
        )
        mesh.position.copy(this.game.player.position)
        mesh.position.y += 2
        this.game.scene.add(mesh)
    }

    setTestShadow()
    {
        const geometry = new THREE.BoxGeometry(1, 1, 1)
        const material = new MeshDefaultMaterial({ colorNode: color('#ff0000') })
        const mesh = new THREE.Mesh(geometry, material)
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.position.copy(this.game.player.position)
        mesh.position.y += 2
        this.game.scene.add(mesh)
    }

    setAxesHelper()
    {
        const axesHelper = new THREE.AxesHelper(5)
        this.game.scene.add(axesHelper)
    }

    setCollisionGroupsTest()
    {
        // Left for debug experiments
    }

    setNormalTest()
    {
        // Left for debug experiments
    }

    setTestMesh()
    {
        const geometry = new THREE.BoxGeometry(1, 1, 1)
        const material = new MeshDefaultMaterial({
            colorNode: Fn(() =>
            {
                return vec4(normalWorld.mul(0.5).add(0.5), 1)
            })(),
        })
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.copy(this.game.player.position)
        mesh.position.y += 2
        this.game.scene.add(mesh)
    }
}
