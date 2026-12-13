const STATIONS = [
    {
        title: 'Entrada',
        heading: 'El tiempo es personal',
        description: 'Compartimos formas de medir el tiempo, pero no necesariamente de vivirlo',
        action: 'Comenzar el recorrido',
        distance: 4
    },
    { title: 'Forma y color', interaction: 'shape', distance: 12 },
    { title: 'Sonido', distance: 20 },
    { title: 'Imágenes', distance: 28 },
    { title: 'Inscripción', distance: 36 },
    { title: 'Reconsideración', distance: 44 },
    { title: 'Revelación', distance: 52 }
]

export function createStationRoute(panel: HTMLElement, onShapeComplete: () => void) {
    const title = panel.querySelector<HTMLHeadingElement>('h2')!
    const description = panel.querySelector<HTMLParagraphElement>('p')!
    const next = panel.querySelector<HTMLButtonElement>('#station-continue')!
    const shape = panel.querySelector<HTMLElement>('#shape-station')!
    let index = 0
    let position = STATIONS[0].distance
    let origin = position
    let start = 0
    let time = 0
    let stopped = true
    let restoreFocus = false

    function showStation() {
        const station = STATIONS[index]
        title.textContent = station.heading ?? station.title
        description.textContent = station.description ?? ''
        description.hidden = !station.description
        shape.hidden = station.interaction !== 'shape'
        panel.toggleAttribute('data-intro', index === 0)
        next.textContent = station.action ?? 'Continuar'
        next.hidden = index === STATIONS.length - 1
        panel.hidden = false
    }

    showStation()

    next.addEventListener('click', () => {
        if (!stopped || index >= STATIONS.length - 1) return
        restoreFocus = document.activeElement === next
        if (STATIONS[index].interaction === 'shape') onShapeComplete()
        index++
        origin = position
        start = time
        stopped = false
        panel.hidden = true
    })

    return {
        update(now: number) {
            time = now
            if (stopped) return position

            const station = STATIONS[index]
            const duration = 3.4
            const progress = Math.min(1, (time - start) / duration)
            // Quintic easing brings both speed and acceleration to zero at each stop.
            const eased = progress ** 3 * (10 + progress * (-15 + 6 * progress))
            position = origin + (station.distance - origin) * eased
            if (progress === 1) {
                position = station.distance
                stopped = true
                showStation()
                if (restoreFocus && document.activeElement === document.body) title.focus()
                restoreFocus = false
            }
            return position
        }
    }
}
