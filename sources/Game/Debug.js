import * as THREE from 'three/webgpu'
import { Pane } from 'tweakpane'
import * as EssentialsPlugin from '@tweakpane/plugin-essentials'
import * as CamerakitPlugin from '@tweakpane/plugin-camerakit'

export class Debug
{
    constructor()
    {
        
        this.active = !!location.hash.match(/debug/i)
        this.sandbox = false

        if(this.active)
            this.enablePanel()
    }

    enablePanel()
    {
        if(this.panel)
            return

        this.active = true
        this.panel = new Pane()
        this.panel.registerPlugin(EssentialsPlugin)
        this.panel.registerPlugin(CamerakitPlugin)

        addEventListener('keydown', (event) =>
        {
            if(event.code === 'KeyH')
                this.panel.hidden = !this.panel.hidden
        })
    }

    enableSandbox()
    {
        if(this.sandbox)
            return false

        this.sandbox = true
        document.documentElement.classList.add('is-sandbox')

        if(!location.hash.match(/debug/i))
            location.hash = 'debug'

        this.enablePanel()
        return true
    }

    addManualBinding(panel, object, property, settings, update, manual = false)
    {
        const binding = {}
        binding.manual = manual
        binding.manualValue = object[property]
        binding.update = () =>
        {
            object[property] = binding.manual ? binding.manualValue : update()
        }

        if(this.active && panel)
        {
            binding.instance = panel.addBinding(binding, 'manualValue', settings)
            binding.instance.on('change', () => { binding.manual = true })
            
            this.addButtons(
                panel,
                {
                    manual: () =>
                    {
                        binding.manual = true
                        binding.manualValue = object[property]
                        binding.instance.refresh()
                    },
                    auto: () =>
                    {
                        binding.manual = false
                        binding.update()
                        binding.manualValue = object[property]
                    }
                },
                ''
            )
        }

        return binding
    }

    addThreeColorBinding(panel, object, label)
    {
        if(!this.active || !panel)
            return null

        return panel.addBinding({ color: object.getHex(THREE.SRGBColorSpace) }, 'color', { label: label, view: 'color' })
                    .on('change', tweak => { object.set(tweak.value) })
    }

    addButtons(panel, buttons, title = '')
    {
        if(!this.active || !panel)
            return

        const buttonKeys = Object.keys(buttons)

        panel
            .addBlade({
                view: 'buttongrid',
                size: [ buttonKeys.length, 1 ],
                cells: (x, y) => ({
                    title: [
                        buttonKeys,
                    ][y][x],
                }),
                label: title,
            })
            .on('click', (event) =>
            {
                buttons[event.cell.title](event.cell.title)
            })
    }
}