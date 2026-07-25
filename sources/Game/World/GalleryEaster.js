import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { Player } from '../Player.js'

/**
 * Gallery building easter egg: interact to reveal a hidden image.
 */
export class GalleryEaster
{
    constructor()
    {
        this.game = Game.getInstance()
        this.position = new THREE.Vector3(20, 1.5, -36.2)
        this.isOpen = false
        this.previousFocus = null
        this.previousPlayerState = Player.STATE_DEFAULT

        this.setDom()
        this.setInteractivePoint()
    }

    setDom()
    {
        this.element = this.game.domElement.querySelector('.js-gallery-easter')
        this.closeElement = this.element?.querySelector('.js-gallery-easter-close')
        this.imageElement = this.element?.querySelector('.js-gallery-easter-image')

        if(!this.element)
            return

        this.closeElement?.addEventListener('click', () => this.close())
        this.element.addEventListener('pointerdown', (event) =>
        {
            if(event.target === this.element)
                this.close()
        })
        this.element.addEventListener('keydown', (event) => this.onKeyDown(event))
    }

    setInteractivePoint()
    {
        this.game.interactivePoints.create(
            this.position,
            'Peek inside · گالری',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () => this.open(),
            () => this.game.inputs.interactiveButtons.addItems([ 'interact' ]),
            () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ]),
            () => this.game.inputs.interactiveButtons.removeItems([ 'interact' ])
        )
    }

    open()
    {
        if(this.isOpen || !this.element)
            return

        this.isOpen = true
        this.previousFocus = document.activeElement
        this.previousPlayerState = this.game.player.state
        this.game.player.state = Player.STATE_LOCKED
        this.stopVehicle()

        this.element.classList.add('is-visible')
        this.element.setAttribute('aria-hidden', 'false')
        document.documentElement.classList.add('is-gallery-easter-open')

        this.game.achievements.setProgress('galleryEaster', 1)
        this.game.audio?.groups?.get?.('click')?.play?.(true)

        requestAnimationFrame(() =>
        {
            this.closeElement?.focus()
        })
    }

    close()
    {
        if(!this.isOpen)
            return

        this.isOpen = false
        this.element.classList.remove('is-visible')
        this.element.setAttribute('aria-hidden', 'true')
        document.documentElement.classList.remove('is-gallery-easter-open')

        if(this.game.player.state === Player.STATE_LOCKED)
            this.game.player.state = this.previousPlayerState

        if(this.previousFocus instanceof HTMLElement)
            this.previousFocus.focus({ preventScroll: true })
    }

    stopVehicle()
    {
        const body = this.game.physicalVehicle?.chassis?.physical?.body
        body?.setLinvel({ x: 0, y: 0, z: 0 }, true)
        body?.setAngvel({ x: 0, y: 0, z: 0 }, true)
    }

    onKeyDown(event)
    {
        const isEscape = event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape'
        if(isEscape)
        {
            event.preventDefault()
            this.close()
        }
    }
}
