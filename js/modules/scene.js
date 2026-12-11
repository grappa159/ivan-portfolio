export function initScene() {
    const canvas = document.getElementById('webgl-scene');
    if (!canvas) return { destroy() {} };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 4);
    if (reducedMotion || window.innerWidth < 900) return { destroy() {} };

    const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power'
    });
    if (!gl) return { destroy() {} };

    const vertexSource = `
        attribute vec2 position;
        void main() {
            gl_Position = vec4(position, 0.0, 1.0);
        }
    `;

    const fragmentSource = `
        precision mediump float;
        uniform vec2 resolution;
        uniform vec2 mouse;
        uniform float time;
        uniform float state;

        float hash(vec2 p) {
            p = fract(p * vec2(123.34, 345.45));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
        }

        float orb(vec2 uv, vec2 p, float r) {
            return 1.0 - smoothstep(0.0, r, length(uv - p));
        }

        void main() {
            vec2 uv = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
            vec2 m = (mouse * 2.0 - 1.0) * vec2(resolution.x / resolution.y, 1.0);
            float t = time * 0.09;

            vec2 liquid = uv;
            liquid.x += sin(liquid.y * 3.0 + t * 1.4) * 0.014;
            liquid.y += cos(liquid.x * 2.4 - t) * 0.011;
            liquid += normalize(uv - m + 0.0001) * exp(-length(uv - m) * 4.8) * 0.018;

            vec2 p1 = vec2(sin(t * 0.7) * 0.36 + 0.43, cos(t * 0.5) * 0.16 - 0.08);
            vec2 p2 = vec2(cos(t * 0.42) * 0.36 - 0.44, sin(t * 0.58) * 0.16 + 0.24);
            vec2 p3 = m * (0.12 + state * 0.05);

            vec3 color = vec3(0.035, 0.035, 0.048);
            color += vec3(0.46, 0.34, 0.86) * orb(liquid, p1, 0.72) * 0.16;
            color += vec3(0.16, 0.28, 0.58) * orb(liquid, p2, 0.58) * 0.11;
            color += vec3(0.50, 0.42, 0.92) * orb(liquid, p3, 0.34) * 0.045;

            float particles = 0.0;
            for (int i = 0; i < 18; i++) {
                float fi = float(i);
                vec2 seed = vec2(hash(vec2(fi, 1.7)), hash(vec2(fi, 8.3)));
                vec2 particle = seed * 2.0 - 1.0;
                particle.x *= resolution.x / resolution.y;
                particle += vec2(
                    sin(t * (0.24 + hash(vec2(fi, 2.0)) * 0.25) + fi),
                    cos(t * (0.2 + hash(vec2(fi, 4.0)) * 0.23) + fi * 1.3)
                ) * 0.025;
                particle += normalize(particle - m + 0.0001) * exp(-length(particle - m) * 5.0) * 0.012;
                particles += 1.0 - smoothstep(0.002, 0.012, length(liquid - particle));
            }
            color += vec3(0.72, 0.68, 1.0) * particles * 0.34;

            float vignette = 1.0 - smoothstep(0.55, 1.52, length(uv * vec2(0.82, 1.0)));
            color *= 0.68 + vignette * 0.32;
            color += (hash(gl_FragCoord.xy + time * 17.0) - 0.5) * 0.012;

            gl_FragColor = vec4(color, 0.86);
        }
    `;

    const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    };

    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) return { destroy() {} };

    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return { destroy() {} };

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1, 1, -1, -1, 1,
        -1, 1, 1, -1, 1, 1
    ]), gl.STATIC_DRAW);

    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const resolution = gl.getUniformLocation(program, 'resolution');
    const mouseUniform = gl.getUniformLocation(program, 'mouse');
    const timeUniform = gl.getUniformLocation(program, 'time');
    const stateUniform = gl.getUniformLocation(program, 'state');

    let mouseX = 0.5;
    let mouseY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;
    let state = 0;
    let targetState = 0;
    let visible = true;
    let destroyed = false;
    let frame = 0;
    let lastFrame = 0;

    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.25);
        const width = Math.floor(window.innerWidth * dpr);
        const height = Math.floor(window.innerHeight * dpr);
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            gl.viewport(0, 0, width, height);
        }
    };

    const render = (timestamp) => {
        if (destroyed || !visible) return;
        frame = requestAnimationFrame(render);
        if (timestamp - lastFrame < (lowPower ? 50 : 30)) return;
        lastFrame = timestamp;

        mouseX += (targetX - mouseX) * 0.055;
        mouseY += (targetY - mouseY) * 0.055;
        state += (targetState - state) * 0.04;

        gl.uniform2f(resolution, canvas.width, canvas.height);
        gl.uniform2f(mouseUniform, mouseX, mouseY);
        gl.uniform1f(timeUniform, timestamp * 0.001);
        gl.uniform1f(stateUniform, state);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const onMouseMove = (event) => {
        targetX = event.clientX / window.innerWidth;
        targetY = 1 - event.clientY / window.innerHeight;
    };

    const onVisibility = () => {
        visible = !document.hidden;
        if (visible && !destroyed && !frame) frame = requestAnimationFrame(render);
        if (!visible) {
            cancelAnimationFrame(frame);
            frame = 0;
        }
    };

    const cameraObserver = new IntersectionObserver((entries) => {
        const stateMap = { hero: 0, about: 0.18, expertise: 0.34, process: 0.52, projects: 0.68, cases: 0.82, contact: 1 };
        const active = entries.find((entry) => entry.isIntersecting);
        if (active) targetState = stateMap[active.target.dataset.cameraState] ?? targetState;
    }, { threshold: 0.22 });

    document.querySelectorAll('[data-camera-state]').forEach((section) => cameraObserver.observe(section));

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    resize();
    frame = requestAnimationFrame(render);

    return {
        destroy() {
            destroyed = true;
            cancelAnimationFrame(frame);
            cameraObserver.disconnect();
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', onVisibility);
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
            gl.deleteShader(vertex);
            gl.deleteShader(fragment);
        }
    };
}
