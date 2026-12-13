type RGB = [number, number, number]
type Sample = { rgb: RGB, weight: number }

const PALETTE_SIZE = 5
const MAX_SAMPLE_SIDE = 128

function describe(samples: Sample[]) {
    const min: RGB = [255, 255, 255]
    const max: RGB = [0, 0, 0]
    let weight = 0
    for (const sample of samples) {
        weight += sample.weight
        sample.rgb.forEach((value, channel) => {
            min[channel] = Math.min(min[channel], value)
            max[channel] = Math.max(max[channel], value)
        })
    }

    const ranges = max.map((value, channel) => value - min[channel])
    const range = Math.max(...ranges)
    return { samples, weight, channel: ranges.indexOf(range), score: range * weight }
}

function representative(samples: Sample[], weight: number): string {
    const sums: RGB = [0, 0, 0]
    for (const sample of samples) {
        sample.rgb.forEach((value, channel) => {
            sums[channel] += value * sample.weight
        })
    }
    return '#' + sums.map(sum => Math.round(sum / weight).toString(16).padStart(2, '0')).join('')
}

export function extractDominantColors(image: HTMLImageElement): string[] {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, MAX_SAMPLE_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D no está disponible.')

    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    const histogram = new Map<number, Sample>()
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue
        const rgb: RGB = [data[i], data[i + 1], data[i + 2]]
        const key = (rgb[0] << 16) | (rgb[1] << 8) | rgb[2]
        const weight = data[i + 3] / 255
        const existing = histogram.get(key)
        if (existing) existing.weight += weight
        else histogram.set(key, { rgb, weight })
    }

    if (histogram.size === 0) return []

    const groups = [describe(Array.from(histogram.values()))]
    while (groups.length < PALETTE_SIZE) {
        groups.sort((a, b) => b.score - a.score)
        const { samples, channel, weight, score } = groups[0]
        if (score === 0) break

        samples.sort((a, b) => a.rgb[channel] - b.rgb[channel])
        let split = 1
        let leftWeight = samples[0].weight
        while (split < samples.length - 1 && leftWeight < weight / 2) {
            leftWeight += samples[split].weight
            split++
        }
        groups.splice(0, 1, describe(samples.slice(0, split)), describe(samples.slice(split)))
    }

    groups.sort((a, b) => b.weight - a.weight)
    const colors = groups.map(group => representative(group.samples, group.weight))
    while (colors.length < PALETTE_SIZE) colors.push(colors[0])
    return colors
}
