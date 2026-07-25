import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { Player } from '../Player.js'

const MENU_ITEMS = [
    {
        id: 'espresso',
        name: 'Night-shift espresso',
        description: 'Double shot, orange peel, zero detours.',
        price: '95k',
        glyph: '☕',
    },
    {
        id: 'tea',
        name: 'Saffron road tea',
        description: 'Black tea, saffron and a little rock candy.',
        price: '75k',
        glyph: '♨',
    },
    {
        id: 'croissant',
        name: 'Way croissant',
        description: 'Warm butter pastry packed for the passenger seat.',
        price: '120k',
        glyph: '◇',
    },
    {
        id: 'sandwich',
        name: 'Ring-road sandwich',
        description: 'Herbs, cheese and tomato on toasted bread.',
        price: '165k',
        glyph: '▰',
    },
]

/**
 * A small roadside easter egg attached to Way Cafe on Market Row.
 * Stop beside the service window, interact, choose a takeaway item, then drive on.
 */
export class CafeStop
{
    constructor()
    {
        this.game = Game.getInstance()
        this.position = new THREE.Vector3(-38.2, 1.5, 9)
        this.items = MENU_ITEMS
        this.selectedId = null
        this.isOpen = false
        this.orderTimer = null
        this.previousFocus = null
        this.previousPlayerState = Player.STATE_DEFAULT

        this.setDom()
        this.setInteractivePoint()
    }

    setDom()
    {
        this.element = this.game.domElement.querySelector('.js-cafe-menu')
        this.listElement = this.element?.querySelector('.js-cafe-menu-list')
        this.closeElement = this.element?.querySelector('.js-cafe-menu-close')
        this.orderElement = this.element?.querySelector('.js-cafe-menu-order')
        this.statusElement = this.element?.querySelector('.js-cafe-menu-status')

        if(!this.element || !this.listElement)
            return

        this.listElement.innerHTML = this.items.map((item) => `
            <button
                class="cafe-menu-item"
                type="button"
                role="radio"
                aria-checked="false"
                data-cafe-item="${item.id}"
            >
                <span class="item-glyph" aria-hidden="true">${item.glyph}</span>
                <span class="item-copy">
                    <strong>${item.name}</strong>
                    <small>${item.description}</small>
                </span>
                <span class="item-price">${item.price}</span>
            </button>
        `).join('')

        this.listElement.querySelectorAll('[data-cafe-item]').forEach((button) =>
        {
            button.addEventListener('click', () => this.select(button.dataset.cafeItem))
        })

        this.closeElement?.addEventListener('click', () => this.close())
        this.orderElement?.addEventListener('click', () => this.placeOrder())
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
            'Way Cafe · کافه',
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
        this.reset()

        this.element.classList.add('is-visible')
        this.element.setAttribute('aria-hidden', 'false')
        document.documentElement.classList.add('is-cafe-menu-open')

        requestAnimationFrame(() =>
        {
            this.listElement.querySelector('[data-cafe-item]')?.focus()
        })
    }

    close()
    {
        if(!this.isOpen)
            return

        this.isOpen = false
        this.element.classList.remove('is-visible', 'is-ordered')
        this.element.setAttribute('aria-hidden', 'true')
        document.documentElement.classList.remove('is-cafe-menu-open')

        if(this.orderTimer)
        {
            window.clearTimeout(this.orderTimer)
            this.orderTimer = null
        }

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

    reset()
    {
        this.selectedId = null
        this.element.classList.remove('is-ordered')
        this.listElement.querySelectorAll('[data-cafe-item]').forEach((button) =>
        {
            button.disabled = false
            button.classList.remove('is-selected')
            button.setAttribute('aria-checked', 'false')
        })

        if(this.orderElement)
        {
            this.orderElement.disabled = true
            this.orderElement.textContent = 'Choose an item'
        }

        if(this.statusElement)
        {
            this.statusElement.hidden = true
            this.statusElement.textContent = ''
        }
    }

    select(id)
    {
        if(!this.isOpen)
            return

        const item = this.items.find((candidate) => candidate.id === id)
        if(!item)
            return

        this.selectedId = item.id
        this.listElement.querySelectorAll('[data-cafe-item]').forEach((button) =>
        {
            const selected = button.dataset.cafeItem === item.id
            button.classList.toggle('is-selected', selected)
            button.setAttribute('aria-checked', String(selected))
        })

        if(this.orderElement)
        {
            this.orderElement.disabled = false
            this.orderElement.textContent = `Take ${item.name} to go`
        }
    }

    placeOrder()
    {
        const item = this.items.find((candidate) => candidate.id === this.selectedId)
        if(!item || !this.isOpen)
            return

        this.element.classList.add('is-ordered')
        this.listElement.querySelectorAll('[data-cafe-item]').forEach((button) =>
        {
            button.disabled = true
        })
        this.orderElement.disabled = true
        this.orderElement.textContent = 'Packed for the road'

        if(this.statusElement)
        {
            this.statusElement.hidden = false
            this.statusElement.textContent = `${item.name} is ready. Drive safe!`
        }

        this.game.achievements.addProgress('cafeTakeaway')
        this.game.audio?.groups?.get?.('click')?.play?.(true)

        this.orderTimer = window.setTimeout(() =>
        {
            this.orderTimer = null
            this.close()
        }, 1800)
    }

    onKeyDown(event)
    {
        const isEscape = event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape'
        if(isEscape)
        {
            event.preventDefault()
            this.close()
            return
        }

        if(event.key !== 'Tab')
            return

        const focusable = [
            ...this.element.querySelectorAll('button:not([disabled])'),
        ]
        if(!focusable.length)
            return

        const first = focusable[0]
        const last = focusable[focusable.length - 1]

        if(event.shiftKey && document.activeElement === first)
        {
            event.preventDefault()
            last.focus()
        }
        else if(!event.shiftKey && document.activeElement === last)
        {
            event.preventDefault()
            first.focus()
        }
    }
}
