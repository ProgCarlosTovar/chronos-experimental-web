import { BufferAttribute, BufferGeometry } from 'three'

export const CORRIDOR_LENGTH = 72

export function createCorridorGeometry() {
    const slices = 288
    const pointsPerFace = 40
    const count = slices * pointsPerFace * 4
    const positions = new Float32Array(count * 3)
    const surface = new Float32Array(count * 2)
    const indices = new Uint16Array(count)
    let seed = 43
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
    }

    let point = 0
    for (let slice = 0; slice < slices; slice++) {
        const rib = slice % 16 === 0
        for (let face = 0; face < 4; face++) {
            for (let column = 0; column < pointsPerFace; column++) {
                const fraction = (column + 0.2 + random() * 0.6) / pointsPerFace
                const across = fraction * 2 - 1
                const edge = column === 0 || column === pointsPerFace - 1
                // Faces 0 and 1 are floor and ceiling. Faces 2 and 3 are side walls.
                positions[point * 3] = face < 2 ? across * 2.6 : (face === 2 ? -2.6 : 2.6)
                positions[point * 3 + 1] = face < 2 ? (face === 0 ? -1.65 : 1.65) : across * 1.65
                positions[point * 3 + 2] = (slice + random() * (rib ? 0.12 : 0.72)) * CORRIDOR_LENGTH / slices
                surface[point * 2] = face
                surface[point * 2 + 1] = rib ? 1 : edge ? 0.65 : 0
                indices[point] = point
                point++
            }
        }
    }

    for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        const previous = indices[i]
        indices[i] = indices[j]
        indices[j] = previous
    }

    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    geometry.setAttribute('a_surface', new BufferAttribute(surface, 2))
    geometry.setIndex(new BufferAttribute(indices, 1))
    return geometry
}
