import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { InteractivePoints } from '../InteractivePoints.js'
import { Player } from '../Player.js'

const FAVORITE_BOOKS = [
    {
        id: 'rose-garden',
        title: 'I won\'t Promised you a rose garden',
        titleFa: '',
        author: 'Joanne Greenberg',
        note: 'A hard, honest climb through illness and hope.',
        glyph: 'Ⅰ',
    },
    {
        id: 'dead-symphony',
        title: 'سمفونی مردگان',
        titleFa: 'Symphony of the Dead',
        author: 'عباس معروفی',
        note: 'Brothers, memory, and a house that never forgives.',
        glyph: 'Ⅱ',
    },
    {
        id: 'blind-owl',
        title: 'بوف کور',
        titleFa: 'The Blind Owl',
        author: 'صادق هدایت',
        note: 'Night, obsession, and the fever of solitude.',
        glyph: 'Ⅲ',
    },
]

/**
 * Bookstore stop on Market Row listing Mahdi's favorite books.
 */
export class BooksStop
{
    constructor()
    {
        this.game = Game.getInstance()
        this.position = new THREE.Vector3(-38.2, 1.5, -11)
        this.books = FAVORITE_BOOKS
        this.isOpen = false
        this.previousFocus = null
        this.previousPlayerState = Player.STATE_DEFAULT

        this.setDom()
        this.setInteractivePoint()
    }

    setDom()
    {
        this.element = this.game.domElement.querySelector('.js-books-menu')
        this.listElement = this.element?.querySelector('.js-books-menu-list')
        this.closeElement = this.element?.querySelector('.js-books-menu-close')

        if(!this.element || !this.listElement)
            return

        this.listElement.innerHTML = this.books.map((book) => `
            <article class="books-item" data-book-id="${book.id}">
                <span class="item-glyph" aria-hidden="true">${book.glyph}</span>
                <span class="item-copy">
                    <strong dir="${/[\u0600-\u06FF]/.test(book.title) ? 'rtl' : 'ltr'}">${book.title}</strong>
                    ${book.titleFa ? `<span class="book-alt">${book.titleFa}</span>` : ''}
                    <small>${book.author}</small>
                    <em>${book.note}</em>
                </span>
            </article>
        `).join('')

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
            'Favorite books · کتاب‌ها',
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
        document.documentElement.classList.add('is-books-menu-open')

        this.game.achievements.setProgress('favoriteBooks', 1)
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
        document.documentElement.classList.remove('is-books-menu-open')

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
