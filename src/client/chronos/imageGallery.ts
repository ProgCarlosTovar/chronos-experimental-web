import './index.html'
import { extractDominantColors } from './palette'
import { startCorridor } from './corridorView'
import { bindFullscreen, bindTechnicalControls } from './controls'

function addImage(file: File, gallery: HTMLElement) {
    const card = document.createElement('article')
    const title = document.createElement('h2')
    const remove = document.createElement('button')
    const thumbnail = document.createElement('button')
    const preview = document.createElement('img')
    const status = document.createElement('p')
    const palette = document.createElement('ul')
    const url = URL.createObjectURL(file)

    title.textContent = file.name
    title.title = file.name
    remove.type = 'button'
    remove.className = 'remove-photo'
    remove.textContent = '×'
    remove.setAttribute('aria-label', `Eliminar ${file.name}`)
    preview.alt = `Vista previa de ${file.name}`
    thumbnail.type = 'button'
    thumbnail.className = 'thumbnail'
    thumbnail.setAttribute('aria-label', `Mostrar ${file.name}`)
    thumbnail.hidden = true
    thumbnail.append(preview)
    thumbnail.addEventListener('click', () => cloud?.select(card))
    status.setAttribute('role', 'status')
    status.textContent = 'Procesando imagen…'
    palette.setAttribute('aria-label', 'Colores dominantes')
    palette.hidden = true

    remove.addEventListener('click', () => {
        card.remove()
        URL.revokeObjectURL(url)
        cloud?.remove(card)
    })
    card.append(thumbnail, remove, title, status, palette)
    gallery.append(card)
    preview.src = url

    void processPreview()

    async function processPreview() {
        try {
            await preview.decode()
            if (!card.isConnected) return
            thumbnail.hidden = false
            try {
                cloud?.add(card, preview)
            } catch {
                cloudStatus.textContent = 'No se pudo preparar una imagen para el corredor.'
                cloudStatus.hidden = false
            }
            const colors = extractDominantColors(preview)
            if (colors.length === 0) {
                status.textContent = 'La imagen es completamente transparente.'
                return
            }

            for (const color of colors) {
                const item = document.createElement('li')
                const swatch = document.createElement('button')
                swatch.type = 'button'
                swatch.title = color
                swatch.style.backgroundColor = color
                swatch.setAttribute('aria-label', `Aplicar tinte ${color}`)
                swatch.addEventListener('click', () => cloud?.setTint(color))
                item.append(swatch)
                palette.append(item)
            }
            palette.hidden = false
            status.remove()
        } catch {
            if (card.isConnected) {
                status.textContent = thumbnail.hidden
                    ? 'No se pudo abrir esta imagen.'
                    : 'No se pudo extraer la paleta.'
            }
        } finally {
            URL.revokeObjectURL(url)
        }
    }
}

const input = document.querySelector<HTMLInputElement>('#image-files')!
const gallery = document.querySelector<HTMLElement>('#image-gallery')!
const canvas = document.querySelector<HTMLCanvasElement>('#cloud-canvas')!
const nextButton = document.querySelector<HTMLButtonElement>('#cloud-next')!
const modeButton = document.querySelector<HTMLButtonElement>('#cloud-mode')!
const controls = document.querySelector<HTMLElement>('#cloud-controls')!
const stationPanel = document.querySelector<HTMLElement>('#station-panel')!
const cloudStatus = document.querySelector<HTMLElement>('#cloud-status')!
const addButton = document.querySelector<HTMLButtonElement>('#add-photos')!
const fullscreen = document.querySelector<HTMLButtonElement>('#fullscreen')!
bindFullscreen(fullscreen, document.querySelector<HTMLElement>('#fullscreen-status')!)
addButton.addEventListener('click', () => input.click())
let cloud: ReturnType<typeof startCorridor> | undefined
try {
    cloud = startCorridor(canvas, nextButton, modeButton, controls, stationPanel)
    bindTechnicalControls(controls, document.querySelector<HTMLElement>('#photo-tools')!)
} catch {
    canvas.hidden = true
    controls.hidden = true
    cloudStatus.textContent = 'No se pudo iniciar el corredor 3D.'
    cloudStatus.hidden = false
}

input.addEventListener('change', () => {
    for (const file of Array.from(input.files ?? [])) addImage(file, gallery)
    input.value = ''
})
