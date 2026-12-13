import { CloudPointRenderer } from '../cloudPointRenderer'
import { GeometryHelper } from '../geometryHelper'

const HOLD_SECONDS = 3
const MORPH_SECONDS = 1.4

export function startPhotoCloud(canvas: HTMLCanvasElement, nextButton: HTMLButtonElement) {
    const renderer = new CloudPointRenderer(canvas)
    const frames = new Map<HTMLElement, ImageData>()
    let current: ImageData | undefined
    let target: ImageData | undefined
    let time = 0
    let deadline = 0

    function show(frame?: ImageData) {
        current = frame
        target = undefined
        deadline = time + HOLD_SECONDS
        renderer.setLocalPhotos(frame)
    }

    function next() {
        if (!current || target || frames.size < 2) return
        const ordered = Array.from(frames.values())
        target = ordered[(ordered.indexOf(current) + 1) % ordered.length]
        renderer.setLocalPhotos(current, target)
        deadline = time + MORPH_SECONDS
        nextButton.disabled = true
    }

    function updateButton() {
        nextButton.hidden = frames.size < 2
        nextButton.disabled = target !== undefined
    }

    nextButton.addEventListener('click', next)
    renderer.startLocalPhotos(now => {
        time = now
        if (target) {
            const progress = Math.min(1, 1 - (deadline - time) / MORPH_SECONDS)
            renderer.setLocalPhotoMix(progress * progress * (3 - 2 * progress))
            if (progress === 1) {
                current = target
                target = undefined
                deadline = time + HOLD_SECONDS
                updateButton()
            }
        } else if (time >= deadline) {
            next()
        }
    })

    return {
        add(card: HTMLElement, image: HTMLImageElement) {
            const frame = GeometryHelper.sampleLocalPhoto(image)
            frames.set(card, frame)
            if (!current) show(frame)
            updateButton()
        },
        remove(card: HTMLElement) {
            const frame = frames.get(card)
            if (!frames.delete(card)) return
            if (frame === current) show(target ?? frames.values().next().value)
            else if (frame === target) show(current)
            updateButton()
        }
    }
}
