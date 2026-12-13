import type { CloudPointRenderer } from '../cloudPointRenderer'

export function bindTechnicalControls(...panels: HTMLElement[]) {
    let visible = false
    document.addEventListener('keydown', event => {
        if (event.key.toLowerCase() !== 'h' || event.repeat || event.defaultPrevented ||
            event.altKey || event.ctrlKey || event.metaKey ||
            (event.target instanceof HTMLElement &&
                (event.target.isContentEditable || event.target.closest('textarea, input:not([type]), input[type="text"], input[type="search"]')))) return

        visible = !visible
        for (const panel of panels) panel.hidden = !visible
    })
}

export function bindCloudControls(container: HTMLElement, renderer: CloudPointRenderer) {
    const options = renderer.localView
    for (const slider of container.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
        const key = slider.name as keyof typeof options
        const value = options[key]
        if (typeof value !== 'number') continue
        const result = slider.closest('label')?.querySelector('output')
        slider.value = String(value)
        const updateLabel = () => {
            if (result) result.value = slider.value
        }
        updateLabel()
        slider.addEventListener('input', () => {
            if (!Number.isFinite(slider.valueAsNumber)) return
            Object.assign(options, { [key]: slider.valueAsNumber })
            updateLabel()
            renderer.applyLocalView()
        })
    }

    const parallax = container.querySelector<HTMLSelectElement>('[name="parallax"]')!
    parallax.value = options.parallax
    parallax.addEventListener('change', () => {
        options.parallax = parallax.value
        renderer.applyLocalView()
    })

    const tint = container.querySelector<HTMLInputElement>('[name="tint"]')!
    tint.value = options.tint
    const setTint = (color: string) => {
        tint.value = color
        options.tint = tint.value
        renderer.applyLocalView()
    }
    tint.addEventListener('input', () => setTint(tint.value))
    container.querySelector('#reset-color')!.addEventListener('click', () => {
        const saturation = container.querySelector<HTMLInputElement>('[name="saturation"]')!
        saturation.value = '1'
        saturation.dispatchEvent(new Event('input'))
        setTint('#ffffff')
    })
    return setTint
}

export function bindFullscreen(button: HTMLButtonElement, status: HTMLElement) {
    button.hidden = !document.fullscreenEnabled
    document.addEventListener('fullscreenchange', () => {
        const fullscreen = document.fullscreenElement !== null
        button.textContent = fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'
    })
    button.addEventListener('click', async () => {
        try {
            if (document.fullscreenElement) await document.exitFullscreen()
            else await document.documentElement.requestFullscreen()
            status.hidden = true
        } catch {
            status.textContent = 'No se pudo cambiar el modo de pantalla completa.'
            status.hidden = false
        }
    })
}
