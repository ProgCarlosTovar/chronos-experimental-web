import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from 'three'
import { PARTICLE_MOTION_GLSL } from '../particleMotionShader'
import { CORRIDOR_LENGTH } from './corridorGeometry'
import type { createCorridorMaterial } from './corridorMaterial'
import type { Silhouette } from './shapeStation'

export function createSilhouetteGeometry(samples: Float32Array) {
    const positions: number[] = []
    const anchors: number[] = []
    // Repeat the same silhouette on the walls so it remains visible at later stations.
    for (let distance = 17.5, side = 1; distance < CORRIDOR_LENGTH - 2; distance += 8, side *= -1) {
        for (let i = 0; i < samples.length; i += 2) {
            const x = samples[i]
            const y = samples[i + 1]
            positions.push(side * 1.65 + 1.52 * x, 0.1 + 1.52 * y, -distance + side * x * 1.7)
            anchors.push(side * 2.53, 0.1 + y * 0.4, -distance + side * x * 2.5)
        }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    geometry.setAttribute('a_anchor', new BufferAttribute(new Float32Array(anchors), 3))
    return geometry
}

type CorridorUniforms = ReturnType<typeof createCorridorMaterial>['uniforms']

export function createCorridorSilhouette(silhouette: Silhouette, corridor: CorridorUniforms) {
    const rgb = Number.parseInt(silhouette.color.slice(1), 16)
    const reveal = { value: 0 }
    const material = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
            u_reveal: reveal,
            u_travel: corridor.u_travel,
            u_time: corridor.u_time,
            u_scale: corridor.u_scale,
            u_point_size: corridor.u_point_size,
            u_particle_motion: corridor.u_particle_motion,
            u_color: { value: new Vector3((rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255) }
        },
        vertexShader: `
            attribute vec3 a_anchor;
            uniform float u_reveal, u_travel, u_time, u_scale, u_point_size;
            varying float v_opacity;
            ${PARTICLE_MOTION_GLSL}

            void main() {
                vec3 point = mix(a_anchor, position, u_reveal);
                point.xy *= u_scale;
                point += moveParticle(vec3(0.0), position.xy * 0.32, u_time) * vec3(0.10, 0.10, 0.06);
                float depth = -point.z - u_travel;
                v_opacity = u_reveal * smoothstep(0.45, 2.2, depth) * exp(-max(depth, 0.0) * 0.055);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
                gl_PointSize = clamp(u_point_size * (0.6 + 6.0 / (max(depth, 0.0) + 2.0)), 1.0, 10.0);
            }
        `,
        fragmentShader: `
            uniform vec3 u_color;
            varying float v_opacity;
            void main() {
                float coverage = 1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5));
                if (coverage * v_opacity < 0.012) discard;
                gl_FragColor = vec4(u_color, coverage * v_opacity);
            }
        `
    })
    const points = new Points(createSilhouetteGeometry(silhouette.points), material)
    points.frustumCulled = false
    points.renderOrder = 1
    return { points, reveal }
}
