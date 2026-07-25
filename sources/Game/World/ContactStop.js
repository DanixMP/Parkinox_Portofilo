import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { Player } from '../Player.js'

/**
 * Contact Us stop: opens a card with Telegram @MPHXQ.
 */
export class ContactStop
{
    constructor()
    {
        this.game = Game.getInstance()
        this.position = new THREE.Vector3(-38.2, 1.5, -38)
        this.telegramUrl = 'https://t.me/MPHXQ'
        this.telegramHandle = '@MPHXQ'
        this.isOpen = false
        this.previousFocus = null
        this.previousPlayerState = Player.STATE_DEFAULT

        this.setDom()
        this.setInteractivePoint()
    }

    setDom()
    {
        this.element = this.game.domElement.querySelector('.js-contact-menu')
        this.closeElement = this.element?.querySelector('.js-contact-menu-close')
        this.linkElement = this.element?.querySelector('.js-contact-menu-link')

        if(!this.element)
            return

        if(this.linkElement)
        {
            this.linkElement.href = this.telegramUrl
            this.linkElement.textContent = `Message ${this.telegramHandle}`
        }

        this.closeElement?.addEventListener('click', () => this.close())
        this.element.addEventListener('pointerdown', (event) =>
        {
            if(event.target === this.element)
                this.close()
        })
        this.element.addEventListener('keydown', (event) => this.onKeyDown(event))
        this.linkElement?.addEventListener('click', () =>
        {
            this.game.achievements.setProgress('contactUs', 1)
            this.game.audio?.groups?.get?.('click')?.play?.(true)
        })
    }

    setInteractivePoint()
    {
        this.game.interactivePoints.create(
            this.position,
            'Contact us · تماس',
            InteractivePoints.ALIGN_LEFT,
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
        document.documentElement.classList.add('is-contact-menu-open')

        this.game.achievements.setProgress('contactUs', 1)
        this.game.audio?.groups?.get?.('click')?.play?.(true)

        requestAnimationFrame(() =>
        {
            this.linkElement?.focus()
        })
    }

    close()
    {
        if(!this.isOpen)
            return

        this.isOpen = false
        this.element.classList.remove('is-visible')
        this.element.setAttribute('aria-hidden', 'true')
        document.documentElement.classList.remove('is-contact-menu-open')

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
