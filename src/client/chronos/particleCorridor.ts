import { MathUtils, Points } from 'three'
import { CloudPointRenderer } from '../cloudPointRenderer'
import { GeometryHelper } from '../geometryHelper'
import { createCorridorGeometry } from './corridorGeometry'
import { CorridorField, createCorridorMaterial, PROFILE_HEIGHT, PROFILE_WIDTH } from './corridorMaterial'
import { createCorridorSilhouette } from './corridorSilhouette'
import type { Silhouette } from './shapeStation'

export function photoToCorridorField(image: HTMLImageElement): CorridorField {
    const { data } = GeometryHelper.sampleLocalPhoto(image, PROFILE_WIDTH, PROFILE_HEIGHT)
    for (let i = 0; i < data.length; i += 4) {
        const brightness = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255
        data[i + 3] *= 0.32 + 0.68 * brightness
    }
    return data
}

export function createParticleCorridor(canvas: HTMLCanvasElement) {
    const renderer = new CloudPointRenderer(canvas, 'forward')
    const geometry = createCorridorGeometry()
    const { material, uniforms, setField } = createCorridorMaterial()
    const points = new Points(geometry, material)
    points.frustumCulled = false
    renderer.scene.add(points)
    uniforms.u_tint.value = renderer.parallaxUniforms.u_photo_tint.value
    uniforms.u_particle_motion.value = renderer.parallaxUniforms.u_particle_motion.value

    let pointerX = 0
    let pointerY = 0
    let swayX = 0
    let swayY = 0
    let previousTime = 0
    let density = 1
    let drawing: ReturnType<typeof createCorridorSilhouette> | undefined
    let revealStart = 0
    canvas.addEventListener('pointermove', event => {
        const rect = canvas.getBoundingClientRect()
        pointerX = (event.clientX - rect.left) / rect.width * 2 - 1
        pointerY = (event.clientY - rect.top) / rect.height * 2 - 1
    })
    canvas.addEventListener('pointerleave', () => { pointerX = pointerY = 0 })

    return {
        renderer,
        setFields(source?: CorridorField, target?: CorridorField) {
            setField(uniforms.u_from.value, source)
            setField(uniforms.u_to.value, target)
            uniforms.u_field_mix.value = 0
        },
        setMix(mix: number) { uniforms.u_field_mix.value = mix },
        setForm(mix: number) { uniforms.u_form.value = mix },
        addSilhouette(silhouette: Silhouette) {
            if (silhouette.points.length === 0) return
            drawing = createCorridorSilhouette(silhouette, uniforms)
            revealStart = previousTime
            renderer.scene.add(drawing.points)
        },
        update(time: number, travel: number) {
            const options = renderer.localView
            const delta = time - previousTime
            previousTime = time
            uniforms.u_travel.value = travel
            uniforms.u_time.value = time
            uniforms.u_scale.value = options.scale
            uniforms.u_depth.value = options.depth
            uniforms.u_deformation.value = options.deformation
            uniforms.u_point_size.value = options.pointSize
            uniforms.u_saturation.value = options.saturation
            if (drawing) drawing.reveal.value = MathUtils.smoothstep(time, revealStart, revealStart + 1.6)
            if (density !== options.density) {
                density = options.density
                geometry.setDrawRange(0, Math.round(geometry.index!.count * density))
            }

            const dynamic = options.parallax === 'Dynamic'
            const automatic = options.parallax === 'Auto'
            swayX = dynamic ? MathUtils.damp(swayX, 0.6 * pointerX, 3, delta) : automatic ? 0.19 * Math.sin(travel * 0.14) : 0
            swayY = dynamic ? MathUtils.damp(swayY, -0.37 * pointerY, 3, delta) : automatic ? 0.09 * Math.sin(travel * 0.23) : 0
            const camera = renderer.camera
            camera.position.set(0, 0, -travel)
            camera.lookAt(swayX, swayY, -travel - 14)
            camera.rotateX(MathUtils.degToRad(options.rotateX))
            camera.rotateY(MathUtils.degToRad(options.rotateY))
            camera.rotateZ(MathUtils.degToRad(options.rotateZ))
        }
    }
}
