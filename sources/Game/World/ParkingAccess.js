import { Game } from '../Game.js'

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

const PLATE_LETTERS = [
    { fa: 'ب', la: 'B' },
    { fa: 'ج', la: 'J' },
    { fa: 'د', la: 'D' },
    { fa: 'س', la: 'S' },
    { fa: 'ص', la: 'Sad' },
    { fa: 'ط', la: 'T' },
    { fa: 'ق', la: 'Q' },
    { fa: 'ل', la: 'L' },
    { fa: 'م', la: 'M' },
    { fa: 'ن', la: 'N' },
    { fa: 'و', la: 'V' },
    { fa: 'هـ', la: 'H' },
    { fa: 'ی', la: 'Y' },
]

const toPersianDigits = (value) =>
    String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)])

/**
 * Left-side access board + Iranian plate-scan popup with approve/reject.
 */
export class ParkingAccess
{
    constructor()
    {
        this.game = Game.getInstance()
        this.entries = []
        this.maxEntries = 20
        this.popupHideTimer = null
        this.activeEntryId = null

        // Player vehicle plate — true Iranian private format: ۱۲ ب ۳۴۵ | ۱۱
        this.vehicle = {
            partA: '12',
            letter: PLATE_LETTERS[0], // ب
            partB: '345',
            region: '11', // Tehran
            owner: 'مهمان',
            ownerEn: 'Guest Driver',
            model: 'فولیو کوپه',
            modelEn: 'Folio Coupe',
            color: 'نارنجی',
            colorEn: 'Orange',
            type: 'شخصی',
            typeEn: 'Private',
        }

        this.setDom()
        this.bindActions()
        this.ensurePersianFont()
    }

    async ensurePersianFont()
    {
        if(!document.fonts?.load)
            return

        try
        {
            await Promise.all([
                document.fonts.load('700 48px Vazirmatn'),
                document.fonts.load('900 58px Vazirmatn'),
                document.fonts.load('400 18px Vazirmatn'),
            ])
            this.fontReady = true
        }
        catch
        {
            this.fontReady = false
        }
    }

    get platePersian()
    {
        const { partA, letter, partB, region } = this.vehicle
        return `${toPersianDigits(partA)} ${letter.fa} ${toPersianDigits(partB)} — ${toPersianDigits(region)}`
    }

    get plateLatin()
    {
        const { partA, letter, partB, region } = this.vehicle
        return `${partA} ${letter.la} ${partB} IR ${region}`
    }

    setDom()
    {
        this.board = this.game.domElement.querySelector('.js-parking-board')
        this.boardList = this.game.domElement.querySelector('.js-parking-board-list')
        this.boardCount = this.game.domElement.querySelector('.js-parking-board-count')
        this.popup = this.game.domElement.querySelector('.js-parking-popup')
        this.popupPlate = this.game.domElement.querySelector('.js-parking-popup-plate')
        this.popupPlateLatin = this.game.domElement.querySelector('.js-parking-popup-plate-latin')
        this.popupImage = this.game.domElement.querySelector('.js-parking-popup-image')
        this.popupMeta = this.game.domElement.querySelector('.js-parking-popup-meta')
        this.popupDetails = this.game.domElement.querySelector('.js-parking-popup-details')
        this.popupClose = this.game.domElement.querySelector('.js-parking-popup-close')
        this.popupApprove = this.game.domElement.querySelector('.js-parking-popup-approve')
        this.popupReject = this.game.domElement.querySelector('.js-parking-popup-reject')
        this.popupActions = this.game.domElement.querySelector('.js-parking-popup-actions')
        this.popupStatus = this.game.domElement.querySelector('.js-parking-popup-status')
        this.popupBadge = this.game.domElement.querySelector('.js-parking-popup-badge')

        this.onRejectEntry = null
        this.onApproveEntry = null

        this.board?.classList.add('is-visible')
        this.renderBoard()
    }

    bindActions()
    {
        this.popupClose?.addEventListener('click', () => this.hidePopup())
        this.popup?.addEventListener('click', (event) =>
        {
            if(event.target === this.popup)
                this.hidePopup()
        })

        this.popupApprove?.addEventListener('click', () => this.resolveActive('approved'))
        this.popupReject?.addEventListener('click', () => this.resolveActive('rejected'))
    }

    createEntry(gateName, direction = 'IN')
    {
        const now = new Date()
        const id = `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`
        const platePersian = this.platePersian
        const plateLatin = this.plateLatin
        const image = this.createIranianPlateImage(this.vehicle)

        return {
            id,
            platePersian,
            plateLatin,
            partA: this.vehicle.partA,
            letter: this.vehicle.letter.fa,
            partB: this.vehicle.partB,
            region: this.vehicle.region,
            owner: this.vehicle.owner,
            ownerEn: this.vehicle.ownerEn,
            model: this.vehicle.model,
            modelEn: this.vehicle.modelEn,
            color: this.vehicle.color,
            colorEn: this.vehicle.colorEn,
            type: this.vehicle.type,
            typeEn: this.vehicle.typeEn,
            gate: gateName,
            direction,
            status: 'pending',
            time: now,
            timeLabel: now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            dateLabel: now.toLocaleDateString('fa-IR'),
            image,
        }
    }

    createIranianPlateImage(vehicle)
    {
        const canvas = document.createElement('canvas')
        canvas.width = 520
        canvas.height = 140
        const ctx = canvas.getContext('2d')

        const w = canvas.width
        const h = canvas.height

        // White plate body
        ctx.fillStyle = '#f7f7f5'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = 6
        ctx.strokeRect(3, 3, w - 6, h - 6)

        // Left IR strip
        const stripW = 70
        ctx.fillStyle = '#0b3d91'
        ctx.fillRect(3, 3, stripW, h - 6)

        // Mini flag bars
        ctx.fillStyle = '#239f40'
        ctx.fillRect(14, 18, 48, 10)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(14, 28, 48, 10)
        ctx.fillStyle = '#da0000'
        ctx.fillRect(14, 38, 48, 10)

        ctx.fillStyle = '#ffffff'
        ctx.font = 'bold 13px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('I.R.', stripW * 0.5 + 1.5, 72)
        ctx.fillText('IRAN', stripW * 0.5 + 1.5, 90)

        // Right region box
        const regionW = 88
        const regionX = w - regionW - 3
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(regionX, 3)
        ctx.lineTo(regionX, h - 3)
        ctx.stroke()

        const font = '"Vazirmatn", Tahoma, "Segoe UI", sans-serif'

        ctx.fillStyle = '#111111'
        ctx.font = `bold 18px ${font}`
        ctx.textAlign = 'center'
        ctx.fillText('ایران', regionX + regionW * 0.5, 42)
        ctx.font = `bold 42px ${font}`
        ctx.fillText(toPersianDigits(vehicle.region), regionX + regionW * 0.5, 100)

        // Main serial: ۱۲ ب ۳۴۵  (left-to-right visual order used on Iranian plates)
        const mainCenterX = stripW + (regionX - stripW) * 0.5
        const faA = toPersianDigits(vehicle.partA)
        const faB = toPersianDigits(vehicle.partB)
        const letter = vehicle.letter.fa

        ctx.fillStyle = '#111111'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        ctx.font = `bold 58px ${font}`
        ctx.fillText(faA, mainCenterX - 110, h * 0.58)

        ctx.font = `bold 54px ${font}`
        ctx.fillText(letter, mainCenterX - 20, h * 0.56)

        ctx.font = `bold 58px ${font}`
        ctx.fillText(faB, mainCenterX + 95, h * 0.58)

        return canvas.toDataURL('image/png')
    }

    async onPass(gateName, direction = 'IN')
    {
        await this.ensurePersianFont()

        const entry = this.createEntry(gateName, direction)
        this.entries.unshift(entry)

        if(this.entries.length > this.maxEntries)
            this.entries.length = this.maxEntries

        this.renderBoard()
        this.showPopup(entry)
        return entry
    }

    showPopup(entry)
    {
        if(!this.popup)
            return

        this.activeEntryId = entry.id

        if(this.popupBadge)
        {
            this.popupBadge.textContent = entry.direction === 'IN'
                ? 'پلاک در ورودی شناسایی شد · Plate detected at Entry'
                : 'پلاک در خروجی شناسایی شد · Plate detected at Exit'
            this.popupBadge.classList.toggle('is-entry', entry.direction === 'IN')
            this.popupBadge.classList.toggle('is-exit', entry.direction === 'OUT')
        }

        this.popupPlate.textContent = entry.platePersian
        if(this.popupPlateLatin)
            this.popupPlateLatin.textContent = entry.plateLatin

        this.popupImage.src = entry.image
        this.popupMeta.textContent = `${entry.direction === 'IN' ? 'ورود · IN' : 'خروج · OUT'} · ${entry.gate} · ${entry.timeLabel}`
        this.popupDetails.innerHTML = `
            <div><span>مالک</span><strong>${entry.owner}</strong></div>
            <div><span>Owner</span><strong>${entry.ownerEn}</strong></div>
            <div><span>مدل</span><strong>${entry.model}</strong></div>
            <div><span>رنگ</span><strong>${entry.color}</strong></div>
            <div><span>نوع</span><strong>${entry.type}</strong></div>
            <div><span>کد شهر</span><strong>${toPersianDigits(entry.region)}</strong></div>
        `

        this.updatePopupDecisionUi(entry)
        this.popup.classList.add('is-visible')

        if(this.popupHideTimer)
            window.clearTimeout(this.popupHideTimer)

        // Keep open longer while pending decision; shorter if already decided
        const delay = entry.status === 'pending' ? 20000 : 4000
        this.popupHideTimer = window.setTimeout(() => this.hidePopup(), delay)
    }

    updatePopupDecisionUi(entry)
    {
        const pending = entry.status === 'pending'

        if(this.popupActions)
            this.popupActions.hidden = !pending

        if(this.popupStatus)
        {
            this.popupStatus.hidden = pending
            this.popupStatus.className = `js-parking-popup-status status is-${entry.status}`
            this.popupStatus.textContent = entry.status === 'approved'
                ? 'تایید شد · Approved'
                : entry.status === 'rejected'
                    ? 'رد شد · Rejected'
                    : ''
        }

        if(this.popupApprove)
            this.popupApprove.disabled = !pending
        if(this.popupReject)
            this.popupReject.disabled = !pending
    }

    resolveActive(status)
    {
        const entry = this.entries.find((item) => item.id === this.activeEntryId)
        if(!entry || entry.status !== 'pending')
            return

        entry.status = status
        entry.resolvedAt = new Date()
        this.renderBoard()
        this.updatePopupDecisionUi(entry)

        if(this.popupHideTimer)
            window.clearTimeout(this.popupHideTimer)

        this.popupHideTimer = window.setTimeout(() => this.hidePopup(), 1600)

        const click = this.game.audio?.groups?.get?.('click')
        if(click)
            click.play(true)

        if(entry.direction === 'IN')
        {
            if(status === 'rejected' && typeof this.onRejectEntry === 'function')
                this.onRejectEntry(entry)
            else if(status === 'approved' && typeof this.onApproveEntry === 'function')
                this.onApproveEntry(entry)
        }
    }

    hidePopup()
    {
        this.popup?.classList.remove('is-visible')
        this.activeEntryId = null

        if(this.popupHideTimer)
        {
            window.clearTimeout(this.popupHideTimer)
            this.popupHideTimer = null
        }
    }

    statusLabel(status)
    {
        if(status === 'approved')
            return 'تایید'
        if(status === 'rejected')
            return 'رد'
        return 'در انتظار'
    }

    renderBoard()
    {
        if(!this.boardList)
            return

        if(this.boardCount)
            this.boardCount.textContent = String(this.entries.length)

        if(!this.entries.length)
        {
            this.boardList.innerHTML = `
                <div class="empty">
                    از خط ورودی عبور کنید تا پلاک ثبت شود.
                    <br />Cross an entrance line to log a plate scan.
                </div>
            `
            return
        }

        this.boardList.innerHTML = this.entries.map((entry) => `
            <button class="entry is-${entry.status}" type="button" data-id="${entry.id}">
                <img class="thumb" src="${entry.image}" alt="${entry.platePersian}" />
                <div class="info">
                    <div class="plate" dir="rtl">${entry.platePersian}</div>
                    <div class="meta ${entry.direction === 'IN' ? 'is-in' : 'is-out'}">${entry.direction === 'IN' ? 'ورود' : 'خروج'} · ${entry.gate}</div>
                    <div class="time">${entry.timeLabel} · <span class="state">${this.statusLabel(entry.status)}</span></div>
                </div>
            </button>
        `).join('')

        this.boardList.querySelectorAll('.entry').forEach((button) =>
        {
            button.addEventListener('click', () =>
            {
                const entry = this.entries.find((item) => item.id === button.dataset.id)
                if(entry)
                    this.showPopup(entry)
            })
        })
    }
}
