import { bindCloudControls } from './controls'
import type { CorridorField } from './corridorMaterial'
import { createParticleCorridor, photoToCorridorField } from './particleCorridor'
import { createStationRoute } from './stations'
import { createShapeStation } from './shapeStation'

const HOLD_SECONDS = 3
const MORPH_SECONDS = 1.4
const MODE_SECONDS = 1.5

export function startCorridor(canvas: HTMLCanvasElement, nextButton: HTMLButtonElement, modeButton: HTMLButtonElement, controls: HTMLElement, stationPanel: HTMLElement) {
    const corridor = createParticleCorridor(canvas)
    const shape = createShapeStation(stationPanel.querySelector<HTMLElement>('#shape-station')!)
    const route = createStationRoute(stationPanel, () => corridor.addSilhouette(shape.read()))
    const { renderer } = corridor
    const setTint = bindCloudControls(controls, renderer)
    const frames = new Map<HTMLElement, CorridorField>()
    let current: CorridorField | undefined
    let target: CorridorField | undefined
    let queued: CorridorField | undefined
    let time = 0
    let deadline = 0
    let patternMix = 0
    let modeStart = 0
    let modeFrom = 0
    let modeTarget = 0

    function show(frame?: CorridorField) {
        current = frame
        target = undefined
        deadline = time + HOLD_SECONDS
        corridor.setFields(frame)
        updateButtons()
    }

    function next() {
        if (!current || target || frames.size < 2) return
        const ordered = Array.from(frames.values())
        transitionTo(ordered[(ordered.indexOf(current) + 1) % ordered.length])
    }

    function transitionTo(frame: CorridorField) {
        if (!current || current === frame) return
        target = frame
        corridor.setFields(current, frame)
        deadline = time + MORPH_SECONDS
        updateButtons()
    }

    function updateButtons() {
        nextButton.hidden = frames.size < 2
        nextButton.disabled = target !== undefined
        for (const [card, frame] of frames) {
            const thumbnail = card.querySelector('.thumbnail')
            thumbnail?.setAttribute('aria-current', String(frame === (queued ?? target ?? current)))
        }
    }

    nextButton.addEventListener('click', next)
    modeButton.addEventListener('click', () => {
        modeStart = time
        modeFrom = patternMix
        modeTarget = 1 - modeTarget
        modeButton.setAttribute('aria-pressed', String(modeTarget === 1))
    })
    modeButton.hidden = false
    renderer.startLocalPhotos(now => {
        time = now
        corridor.update(time, route.update(time))
        if (patternMix !== modeTarget) {
            const progress = Math.min(1, (time - modeStart) / MODE_SECONDS)
            const eased = progress * progress * (3 - 2 * progress)
            patternMix = progress === 1 ? modeTarget : modeFrom + (modeTarget - modeFrom) * eased
            corridor.setForm(patternMix)
        }
        if (target) {
            const progress = Math.min(1, 1 - (deadline - time) / MORPH_SECONDS)
            corridor.setMix(progress * progress * (3 - 2 * progress))
            if (progress === 1) {
                current = target
                target = undefined
                deadline = time + HOLD_SECONDS
                const pending = queued
                queued = undefined
                if (pending && pending !== current) transitionTo(pending)
                else updateButtons()
            }
        } else if (time >= deadline) {
            next()
        }
    })

    return {
        setTint,
        select(card: HTMLElement) {
            const frame = frames.get(card)
            if (!frame) return
            if (target) {
                queued = frame === target ? undefined : frame
                updateButtons()
            } else if (frame === current) {
                deadline = time + HOLD_SECONDS
            } else {
                transitionTo(frame)
            }
        },
        add(card: HTMLElement, image: HTMLImageElement) {
            const frame = photoToCorridorField(image)
            frames.set(card, frame)
            if (!current && !target) {
                target = frame
                corridor.setFields(undefined, frame)
                deadline = time + MORPH_SECONDS
            }
            updateButtons()
        },
        remove(card: HTMLElement) {
            const frame = frames.get(card)
            if (!frames.delete(card)) return
            if (frame === queued) queued = undefined
            if (frame === current) show(target ?? frames.values().next().value)
            else if (frame === target) show(current ?? frames.values().next().value)
            if (!target && queued) {
                const pending = queued
                queued = undefined
                transitionTo(pending)
            }
            updateButtons()
        }
    }
}
