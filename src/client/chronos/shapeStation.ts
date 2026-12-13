export type Silhouette = { points: Float32Array, color: string }

export function sampleSilhouette({ data, width, height }: ImageData): Float32Array {
    const points: number[] = []
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] < 128) continue
            points.push((x + 0.5 - width / 2) / width, (height / 2 - y - 0.5) / width)
        }
    }
    return new Float32Array(points)
}

export function createShapeStation(panel: HTMLElement) {
    const canvas = panel.querySelector<HTMLCanvasElement>('canvas')!
    const color = panel.querySelector<HTMLInputElement>('input[type="color"]')!
    const clear = panel.querySelector<HTMLButtonElement>('#shape-clear')!
    const context = canvas.getContext('2d')!
    const radius = 11
    type Point = { x: number, y: number }
    let pointer: number | undefined
    let stroke: Point[] = []

    function point(event: PointerEvent): Point {
        const bounds = canvas.getBoundingClientRect()
        return {
            x: (event.clientX - bounds.left) * canvas.width / bounds.width,
            y: (event.clientY - bounds.top) * canvas.height / bounds.height
        }
    }

    canvas.addEventListener('pointerdown', event => {
        if (pointer !== undefined || event.button !== 0) return
        pointer = event.pointerId
        canvas.setPointerCapture(pointer)
        const start = point(event)
        stroke = [start]
        context.fillStyle = color.value
        context.beginPath()
        context.arc(start.x, start.y, radius, 0, Math.PI * 2)
        context.fill()
    })

    function drawTo(end: Point) {
        const previous = stroke[stroke.length - 1]
        stroke.push(end)
        context.strokeStyle = color.value
        context.lineWidth = radius * 2
        context.lineCap = 'round'
        context.beginPath()
        context.moveTo(previous.x, previous.y)
        context.lineTo(end.x, end.y)
        context.stroke()
    }

    canvas.addEventListener('pointermove', event => {
        if (event.pointerId === pointer) drawTo(point(event))
    })
    canvas.addEventListener('pointerup', event => {
        if (event.pointerId !== pointer) return
        const end = point(event)
        drawTo(end)
        const start = stroke[0]
        if (stroke.length > 3 && Math.hypot(end.x - start.x, end.y - start.y) <= radius * 2) {
            context.fillStyle = color.value
            context.beginPath()
            context.moveTo(start.x, start.y)
            for (const { x, y } of stroke) context.lineTo(x, y)
            context.closePath()
            context.fill()
        }
        pointer = undefined
        stroke = []
    })
    canvas.addEventListener('lostpointercapture', event => {
        if (event.pointerId !== pointer) return
        pointer = undefined
        stroke = []
    })

    color.addEventListener('input', () => {
        context.save()
        context.globalCompositeOperation = 'source-in'
        context.fillStyle = color.value
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.restore()
    })
    clear.addEventListener('click', () => context.clearRect(0, 0, canvas.width, canvas.height))

    return {
        read(): Silhouette {
            const sample = document.createElement('canvas')
            sample.width = 64
            sample.height = 40
            const sampler = sample.getContext('2d')!
            sampler.drawImage(canvas, 0, 0, sample.width, sample.height)
            return { points: sampleSilhouette(sampler.getImageData(0, 0, sample.width, sample.height)), color: color.value }
        }
    }
}
