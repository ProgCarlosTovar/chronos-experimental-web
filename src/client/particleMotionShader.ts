export const PARTICLE_MOTION_GLSL = `
    uniform vec3 u_particle_motion;

    uint particleHash(uint value) {
        value = (value ^ (value >> 16u)) * 0x7feb352du;
        value = (value ^ (value >> 15u)) * 0x846ca68bu;
        return value ^ (value >> 16u);
    }

    float particleRandom(uint value) {
        return float(particleHash(value) >> 8u) / 16777216.0;
    }

    float latticeValue(vec2 cell) {
        vec3 p = fract(vec3(cell.xyx) * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
    }

    // Value noise and its two spatial derivatives, sampled from the same four corners.
    vec3 noiseGradient(vec2 point) {
        vec2 cell = floor(point);
        vec2 offset = fract(point);
        vec2 weight = offset * offset * (3.0 - 2.0 * offset);
        vec2 slope = 6.0 * offset * (1.0 - offset);
        float bottomLeft = latticeValue(cell);
        float bottomRight = latticeValue(cell + vec2(1.0, 0.0));
        float topLeft = latticeValue(cell + vec2(0.0, 1.0));
        float topRight = latticeValue(cell + vec2(1.0, 1.0));
        float bottom = mix(bottomLeft, bottomRight, weight.x);
        float top = mix(topLeft, topRight, weight.x);
        return vec3(
            mix(bottom, top, weight.y),
            slope.x * mix(bottomRight - bottomLeft, topRight - topLeft, weight.y),
            slope.y * (top - bottom)
        );
    }

    vec3 moveParticle(vec3 anchor, vec2 grid, float time) {
        uint id = uint(gl_VertexID);
        float seed = particleRandom(id);
        float stagger = seed * 0.42;
        float attraction = smoothstep(stagger, stagger + 0.58, u_particle_motion.z);
        float splash = smoothstep(stagger, stagger + 0.58, u_particle_motion.y);
        float drift = u_particle_motion.x;
        if (attraction >= 1.0 || (drift < 0.001 && splash < 0.001)) return anchor;

        vec3 coarse = noiseGradient(grid * 7.0 + vec2(time * 0.36, -time * 0.24));
        vec3 detail = noiseGradient(grid * 23.0 + vec2(-time * 0.83, time * 0.61));
        // Rotate the gradient in the image plane to follow the noise contours.
        vec3 turbulence = vec3(coarse.z, -coarse.y, 3.0 * (coarse.x - 0.5))
            + 0.35 * vec3(detail.z, -detail.y, 3.0 * (detail.x - 0.5));

        float phase = 6.2831853 * particleRandom(id + 193u);
        float wobble = phase + time * (0.8 + seed);
        vec3 jitter = vec3(cos(wobble), sin(wobble), 2.5 * sin(wobble + phase));
        vec3 burst = vec3(
            grid * 0.6 + 0.17 * vec2(cos(phase), sin(phase)),
            3.4 * (particleRandom(id + 733u) - 0.5)
        );
        vec3 displacement = drift * (0.07 * turbulence + 0.012 * jitter)
            + splash * (burst + 0.11 * turbulence + 0.03 * jitter);
        return anchor + (1.0 - attraction) * displacement;
    }
`
