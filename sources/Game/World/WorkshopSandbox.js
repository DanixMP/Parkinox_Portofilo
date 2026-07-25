import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { Player } from '../Player.js'

/**
 * Sandbox workshop: interact to unlock all achievements and enter sandbox/debug mode.
 */
export class WorkshopSandbox
{
    constructor()
    {
        this.game = Game.getInstance()
        this.position = new THREE.Vector3(-20, 1.5, -36.2)
        this.isOpen = false
        this.activated = false
        this.previousFocus = null
        this.previousPlayerState = Player.STATE_DEFAULT

        this.setDom()
        this.setInteractivePoint()
    }

    setDom()
    {
        this.element = this.game.domElement.querySelector('.js-sandbox-menu')
        this.closeElement = this.element?.querySelector('.js-sandbox-menu-close')
        this.activateElement = this.element?.querySelector('.js-sandbox-menu-activate')
        this.statusElement = this.element?.querySelector('.js-sandbox-menu-status')

        if(!this.element)
            return

        this.closeElement?.addEventListener('click', () => this.close())
        this.activateElement?.addEventListener('click', () => this.activate())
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
            'Sandbox mode · سندباکس',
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
        document.documentElement.classList.add('is-sandbox-menu-open')

        if(this.activated)
        {
            this.element.classList.add('is-activated')
            if(this.activateElement)
            {
                this.activateElement.disabled = true
                this.activateElement.textContent = 'Sandbox already on'
            }
            if(this.statusElement)
            {
                this.statusElement.hidden = false
                this.statusElement.textContent = 'All achievements unlocked. Debug panel is ready (press H to hide).'
            }
        }

        requestAnimationFrame(() =>
        {
            (this.activated ? this.closeElement : this.activateElement)?.focus()
        })
    }

    close()
    {
        if(!this.isOpen)
            return

        this.isOpen = false
        this.element.classList.remove('is-visible')
        this.element.setAttribute('aria-hidden', 'true')
        document.documentElement.classList.remove('is-sandbox-menu-open')

        if(this.game.player.state === Player.STATE_LOCKED)
            this.game.player.state = this.previousPlayerState

        if(this.previousFocus instanceof HTMLElement)
            this.previousFocus.focus({ preventScroll: true })
    }

    activate()
    {
        if(this.activated)
            return

        this.activated = true
        this.game.debug.enableSandbox()
        this.game.achievements.achieveAll()
        this.game.achievements.setProgress('debug', 1)
        this.game.achievements.setProgress('hacker', 1)
        this.game.audio?.groups?.get?.('click')?.play?.(true)

        this.element.classList.add('is-activated')
        if(this.activateElement)
        {
            this.activateElement.disabled = true
            this.activateElement.textContent = 'Sandbox unlocked'
        }
        if(this.statusElement)
        {
            this.statusElement.hidden = false
            this.statusElement.textContent = 'Sandbox mode on. Every achievement is unlocked.'
        }

        this.game.notifications?.show?.(
            /* html */`
                <div class="top">
                    <div class="title">Sandbox mode</div>
                </div>
                <div class="bottom">
                    <div class="description">All achievements unlocked. Debug tools enabled.</div>
                </div>
            `,
            'sandbox',
            4,
            null,
            'sandbox-mode'
        )

        window.setTimeout(() => this.close(), 1600)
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
