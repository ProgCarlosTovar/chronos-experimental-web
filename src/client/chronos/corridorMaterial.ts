import { DataTexture, LinearFilter, RGBAFormat, ShaderMaterial, Vector3 } from 'three'
import { PARTICLE_MOTION_GLSL } from '../particleMotionShader'
import { CORRIDOR_LENGTH } from './corridorGeometry'

export const PROFILE_WIDTH = 48
export const PROFILE_HEIGHT = 24

// Each field pixel stores a material color (RGB) and its influence on relief (A).
// A producer can fill the field from a photo or any future input without changing the renderer.
export type CorridorField = Uint8ClampedArray

function fieldTexture() {
    const texture = new DataTexture(new Uint8Array(PROFILE_WIDTH * PROFILE_HEIGHT * 4), PROFILE_WIDTH, PROFILE_HEIGHT, RGBAFormat)
    texture.minFilter = texture.magFilter = LinearFilter
    texture.needsUpdate = true
    return texture
}

export function createCorridorMaterial() {
    const from = fieldTexture()
    const to = fieldTexture()
    const uniforms = {
        u_from: { value: from },
        u_to: { value: to },
        u_field_mix: { value: 0 },
        u_travel: { value: 0 },
        u_time: { value: 0 },
        u_form: { value: 0 },
        u_scale: { value: 1 },
        u_depth: { value: 0.35 },
        u_deformation: { value: 1 },
        u_point_size: { value: 2 },
        u_saturation: { value: 1 },
        u_tint: { value: new Vector3(1, 1, 1) },
        u_particle_motion: { value: new Vector3(0.25, 0, 0) }
    }
    const material = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms,
        vertexShader: `
            attribute vec2 a_surface;
            uniform sampler2D u_from, u_to;
            uniform float u_field_mix, u_travel, u_time, u_form;
            uniform float u_scale, u_depth, u_deformation, u_point_size;
            varying vec3 v_color;
            varying float v_opacity;
            ${PARTICLE_MOTION_GLSL}

            void main() {
                const float lengthZ = ${CORRIDOR_LENGTH.toFixed(1)};
                const float tau = 6.2831853;
                float phase = position.z / lengthZ * tau;
                float distanceZ = position.z - u_travel;
                float edge = a_surface.y;
                bool horizontal = a_surface.x < 1.5;
                vec2 normal = horizontal
                    ? vec2(0.0, a_surface.x < 0.5 ? -1.0 : 1.0)
                    : vec2(a_surface.x < 2.5 ? -1.0 : 1.0, 0.0);
                float across = horizontal ? position.x / 5.2 + 0.5 : position.y / 3.3 + 0.5;
                vec2 fieldUV = vec2(across, 0.5 + 0.46 * sin(phase * 2.0 + a_surface.x * 0.7));
                vec4 field = mix(texture2D(u_from, fieldUV), texture2D(u_to, fieldUV), u_field_mix);
                float ripple = sin(phase * 6.0 + across * tau + u_time * 0.65);
                float relief = (0.055 * ripple + field.a * 0.32) * u_depth * u_deformation;
                vec2 crossSection = position.xy + normal * relief;
                vec2 organic = crossSection * (1.0 + 0.14 * sin(phase * 4.0 - u_time * 0.4) * u_deformation);
                organic += vec2(0.42 * sin(phase * 3.0), 0.27 * cos(phase * 2.0 + u_time * 0.45));
                crossSection = mix(crossSection, organic, u_form);
                crossSection *= u_scale;

                vec3 flow = moveParticle(vec3(0.0), vec2(across, position.z / lengthZ), u_time);
                vec3 point = vec3(crossSection, -position.z) + flow * vec3(0.5, 0.5, 0.22);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
                gl_PointSize = clamp(u_point_size * (0.43 + 4.4 / (max(distanceZ, 0.0) + 3.0)), 1.0, 12.0);

                vec3 neutral = mix(vec3(0.57, 0.65, 0.64), vec3(0.88, 0.94, 0.89), edge);
                v_color = mix(neutral, field.rgb, field.a * 0.78);
                float farFade = exp(-max(distanceZ, 0.0) * 0.04) * (1.0 - smoothstep(44.0, 66.0, distanceZ));
                float surfaceLight = a_surface.x == 1.0 ? 0.72 : 1.0;
                v_opacity = smoothstep(0.25, 2.2, distanceZ) * farFade * surfaceLight * mix(0.53, 0.92, edge);
            }
        `,
        fragmentShader: `
            uniform vec3 u_tint;
            uniform float u_saturation;
            varying vec3 v_color;
            varying float v_opacity;
            void main() {
                float radius = length(gl_PointCoord - 0.5) * 2.0;
                float coverage = 1.0 - smoothstep(0.25, 1.0, radius);
                if (coverage * v_opacity < 0.012) discard;
                float luma = dot(v_color, vec3(0.2126, 0.7152, 0.0722));
                vec3 color = clamp(mix(vec3(luma), v_color, u_saturation), 0.0, 1.0) * u_tint;
                gl_FragColor = vec4(color, coverage * v_opacity);
            }
        `
    })

    function setField(texture: DataTexture, field?: CorridorField) {
        if (field) texture.image.data.set(field)
        else texture.image.data.fill(0)
        texture.needsUpdate = true
    }

    return { material, uniforms, setField }
}
