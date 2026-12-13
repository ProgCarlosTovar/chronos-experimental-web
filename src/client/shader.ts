import { PARTICLE_MOTION_GLSL } from './particleMotionShader'

export const VERTEX_SHADER = `
    #ifdef GL_ES
	precision highp float;
	#endif

    uniform float size;
    uniform float scale;
    #ifndef LOCAL_PHOTO
        #define USE_COLOR
        attribute vec3 color;
    #endif
    #include <common>
    #include <color_pars_vertex>
    #include <morphtarget_pars_vertex>
	
    varying vec2 vUv;
    uniform float u_time;
    uniform float u_minZ;
    uniform float u_maxZ;
    uniform float u_scale;
    uniform vec3 u_camera_angle;
    uniform int u_parallax_type;

    #ifdef LOCAL_PHOTO
        uniform float u_pattern_mix;
        uniform float u_photo_point_size;
        uniform float u_photo_deformation;
        ${PARTICLE_MOTION_GLSL}

        vec3 organicPattern(vec2 grid, float depth, float time) {
            float t = time * 0.65;
            float angle = grid.x * 6.2831853 + u_photo_deformation * 0.5 * sin(grid.y * 8.0 + t);
            float radius = 0.27 + grid.y * 0.42 + 0.025 * depth
                + u_photo_deformation * 0.04 * sin(3.0 * angle - t);
            vec3 ribbon = vec3(
                radius * cos(angle),
                radius * sin(angle) * 0.57 + u_photo_deformation * 0.035 * sin(4.0 * angle + t),
                u_photo_deformation * (1.65 * sin(angle + t) + 0.55 * sin(3.0 * angle - t)) + 2.0 * grid.y
            );
            float turn = 0.55 * sin(t * 0.42);
            ribbon.xy = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * ribbon.xy;
            return ribbon;
        }
    #endif
	
    void main()
	{
        #include <color_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        vColor = color;
        vUv = uv;
        #ifdef LOCAL_PHOTO
            gl_PointSize = u_photo_point_size;
        #else
            gl_PointSize = 2.0;
        #endif

        #if defined( MORPHTARGETS_COUNT )
            vColor *= morphTargetBaseInfluence;
            for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
                #ifdef LOCAL_PHOTO
                    vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
                #else
                    if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
                #endif
            }
        #endif

        if (u_parallax_type == 1) {
            transformed.x += u_scale*u_camera_angle.x*transformed.z*0.05;
            transformed.y += u_scale*u_camera_angle.y*transformed.z*0.02;
        } else if (u_parallax_type == 2) {
            transformed.x += transformed.z*cos(0.5*u_time)*0.01;
            transformed.y += transformed.z*sin(0.5*u_time)*0.005;
        }

        #ifdef LOCAL_PHOTO
            if (u_pattern_mix > 0.0) {
                vec3 patternPosition = organicPattern(position.xy, transformed.z, u_time);
                transformed = mix(transformed, patternPosition, u_pattern_mix);
            }
            transformed = moveParticle(transformed, position.xy, u_time);
        #endif

        vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
        gl_Position = projectionMatrix * mvPosition;
	}
`;

export const FRAGMENT_SHADER = `
    #ifdef GL_ES
	precision highp float;
	#endif

    #ifdef LOCAL_PHOTO
        varying vec4 vColor;
        uniform float u_photo_saturation;
        uniform vec3 u_photo_tint;
    #else
        varying vec3 vColor;
    #endif
    varying vec2 vUv;
    uniform sampler2D u_texture;
    uniform bool u_use_texture;

	void main()
	{
        #ifdef LOCAL_PHOTO
            if (vColor.a <= 0.0) discard;
            vec3 rgb = vColor.rgb / vColor.a;
            float luminance = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
            gl_FragColor = vec4(clamp(mix(vec3(luminance), rgb, u_photo_saturation), 0.0, 1.0) * u_photo_tint, vColor.a);
        #else
        if (u_use_texture) {
            gl_FragColor = texture2D(u_texture, vUv);
        } else {
            gl_FragColor = vec4( vColor, 1.0 );
        }
        #endif
	}
	
`;
