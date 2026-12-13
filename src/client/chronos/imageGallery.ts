import './index.html'
import { extractDominantColors } from './palette'
import { startPhotoCloud } from './photoCloud'

function addImage(file: File, gallery: HTMLElement) {
    const card = document.createElement('article')
    const title = document.createElement('h2')
    const remove = document.createElement('button')
    const preview = document.createElement('img')
    const status = document.createElement('p')
    const palette = document.createElement('ul')
    const url = URL.createObjectURL(file)

    title.textContent = file.name
    remove.type = 'button'
    remove.textContent = 'Eliminar'
    remove.setAttribute('aria-label', `Eliminar ${file.name}`)
    preview.alt = `Vista previa de ${file.name}`
    preview.hidden = true
    status.setAttribute('role', 'status')
    status.textContent = 'Procesando imagen…'
    palette.setAttribute('aria-label', 'Colores dominantes')
    palette.hidden = true

    remove.addEventListener('click', () => {
        card.remove()
        URL.revokeObjectURL(url)
        cloud?.remove(card)
    })
    card.append(title, remove, preview, status, palette)
    gallery.append(card)
    preview.src = url

    void processPreview()

    async function processPreview() {
        try {
            await preview.decode()
            if (!card.isConnected) return
            preview.hidden = false
            try {
                cloud?.add(card, preview)
            } catch {
                cloudStatus.textContent = 'No se pudo preparar una imagen para la nube de puntos.'
                cloudStatus.hidden = false
            }
            const colors = extractDominantColors(preview)
            if (colors.length === 0) {
                status.textContent = 'La imagen es completamente transparente.'
                return
            }

            for (const color of colors) {
                const item = document.createElement('li')
                const swatch = document.createElement('span')
                swatch.style.backgroundColor = color
                swatch.setAttribute('aria-hidden', 'true')
                item.append(swatch, color)
                palette.append(item)
            }
            palette.hidden = false
            status.remove()
        } catch {
            if (card.isConnected) {
                status.textContent = preview.hidden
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
const cloudStatus = document.querySelector<HTMLElement>('#cloud-status')!
let cloud: ReturnType<typeof startPhotoCloud> | undefined
try {
    cloud = startPhotoCloud(canvas, nextButton)
} catch {
    canvas.hidden = true
    cloudStatus.textContent = 'No se pudo iniciar la nube de puntos 3D.'
    cloudStatus.hidden = false
}

input.addEventListener('change', () => {
    for (const file of Array.from(input.files ?? [])) addImage(file, gallery)
    input.value = ''
})
