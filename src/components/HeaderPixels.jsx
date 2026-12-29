import { useEffect, useRef } from 'react';

// A band of square pixels glowing behind the header and hero, with slow waves travelling
// through it. Pixels near the mouse heat up. Our own take on Originkit's "Data Pixel Arc".
// Decoration only: without WebGL the band shows a plain CSS gradient.

// Taken as they are from the "California Haze" film card: its four swatches, plus the
// dusty tone the picture itself shows between violet and coral.
const COLORS = ['#181722', '#6a587b', '#9a8085', '#e08266', '#fce3c4'];

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';

const FRAGMENT = `
precision highp float;
uniform vec2 size;      // of the canvas, in screen pixels
uniform vec2 cell;      // pitch of the grid and side of a square, in screen pixels
uniform int column;     // 1 when the text sits above the video instead of beside it
uniform float time;
uniform vec3 mouse;     // where it is, 0 to 1 across and down, and how much it heats
uniform vec3 color[5];

// 0 behind the white text, 1 where nothing has to be read.
float open(vec2 at) {
  return mix(max(smoothstep(0.47, 0.66, at.x), smoothstep(0.36, 0.58, at.x) * smoothstep(0.36, 0.18, at.y)),
             max(smoothstep(0.61, 0.72, at.y), smoothstep(0.50, 0.90, at.x) * smoothstep(0.22, 0.05, at.y)), float(column));
}

void main() {
  gl_FragColor = vec4(color[0], 1.0);
  vec2 spot = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);   // 0,0 is top left
  vec2 tile = floor(spot / cell.x);
  vec2 inside = spot - tile * cell.x;
  if (max(inside.x, inside.y) > cell.y) return;

  vec2 at = (tile + 0.5) * cell.x / size;
  // Its bright middle lies low, where the video leaves it in view.
  float off = (at.y - mix(0.88, 0.97, float(column))) / mix(0.36, 0.50, float(column));
  float band = exp(-off * off);
  float heat = 1.18 * band;
  // Added rather than multiplied, so the waves also lift pixels past the edge of the band.
  heat += sqrt(band) * (0.20 * sin(5.6 * at.x - 0.55 * time) + 0.13 * sin(3.4 * at.x + 7.0 * at.y + 0.80 * time));
  heat *= smoothstep(-0.03, 0.20, at.x) * smoothstep(1.03, 0.80, at.x);
  vec2 away = (at - mouse.xy) * size / (0.28 * min(size.x, size.y));
  heat += 0.46 * mouse.z * exp(-2.0 * dot(away, away));
  // Behind the white text: the violet end only.
  float free = open(at);
  heat = mix(0.34 - log(1.0 + exp((0.34 - heat) * 14.0)) / 14.0, heat, free);
  if (heat <= 0.0) return;

  vec3 tone = mix(color[1], color[2], smoothstep(0.25, 0.55, heat));
  tone = mix(tone, color[3], smoothstep(0.50, 0.85, heat));
  tone = mix(tone, color[4], smoothstep(0.85, 1.25, heat));
  vec3 linear = pow(mix(color[0], tone, smoothstep(0.0, 0.42, heat)), vec3(2.2));
  // Dimmed all over, and never brighter behind the white text than it stands out from.
  linear *= 0.55;
  linear *= min(1.0, mix(0.03, 1.0, free) / dot(linear, vec3(0.2126, 0.7152, 0.0722)));
  gl_FragColor = vec4(pow(linear, vec3(1.0 / 2.2)), 1.0);
}`;

const PITCH = 10;       // CSS pixels from one square to the next
const FILL = 0.69;      // how much of that the square takes
const FRAME_MS = 1000 / 30;
const EASE = 7;         // how fast the glow follows the mouse
// Where the waves start, so the first (or only) frame is a good-looking one.
const START = 7;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// Every WebGL call the band makes. Privacy extensions and some bots hand out a fake
// context that lacks some of them; the band then stays the plain gradient.
const GL_CALLS = [
  'createProgram', 'createShader', 'shaderSource', 'compileShader', 'attachShader', 'linkProgram',
  'getProgramParameter', 'useProgram', 'bindBuffer', 'createBuffer', 'bufferData', 'getAttribLocation',
  'enableVertexAttribArray', 'vertexAttribPointer', 'getUniformLocation', 'viewport', 'drawArrays',
  'uniform1f', 'uniform1i', 'uniform2f', 'uniform3f', 'uniform3fv',
];

// Decoration only, so any failure here must leave the page working.
function createPixels(canvas) {
  try {
    return setUpPixels(canvas);
  } catch {
    return null;
  }
}

function setUpPixels(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl || GL_CALLS.some((name) => typeof gl[name] !== 'function')) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const [size, cell, column, time, mouse, color] = ['size', 'cell', 'column', 'time', 'mouse', 'color']
    .map((name) => gl.getUniformLocation(program, name));
  gl.uniform3fv(color, COLORS.flatMap(rgb));

  return (elapsed, glow) => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(clientWidth * sharp);
    const height = Math.round(clientHeight * sharp);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(size, width, height);
    gl.uniform2f(cell, Math.round(PITCH * sharp), Math.round(PITCH * FILL * sharp));
    gl.uniform1i(column, clientWidth < 1024 ? 1 : 0);
    gl.uniform1f(time, START + elapsed);
    gl.uniform3f(mouse, glow.x, glow.y, glow.heat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export default function HeaderPixels() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!window.WebGLRenderingContext) return undefined;
    const paint = createPixels(canvas);
    if (!paint) return undefined;

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;
    let elapsed = 0;
    let visible = true;
    let broken = false;
    // A drawing call that fails later stops the band instead of crashing the page.
    const draw = (...args) => {
      if (broken) return;
      try {
        paint(...args);
      } catch {
        broken = true;
        window.cancelAnimationFrame(frame);
        delete canvas.dataset.ready;
      }
    };
    let mouse = null;   // where the mouse is now
    const glow = { x: 0.5, y: 0.5, heat: 0 };   // follows it, a little behind

    const tick = (now) => {
      frame = window.requestAnimationFrame(tick);
      // The slow waves need few frames; following the mouse gets every one.
      if (now - last < FRAME_MS - 2 && !mouse && glow.heat < 0.01) return;
      // Capped, so returning to the tab continues the waves instead of jumping.
      const seconds = Math.min(now - last, 100) / 1000;
      const near = 1 - Math.exp(-EASE * seconds);
      if (mouse) {
        // A glow that has gone out starts again at the mouse instead of crossing the band.
        const step = glow.heat < 0.01 ? 1 : near;
        glow.x += (mouse.x - glow.x) * step;
        glow.y += (mouse.y - glow.y) * step;
      }
      glow.heat += ((mouse ? 1 : 0) - glow.heat) * near;
      elapsed += seconds;
      last = now;
      draw(elapsed, glow);
    };
    const update = () => {
      window.cancelAnimationFrame(frame);
      draw(elapsed, glow);
      if (!broken && visible && !still?.matches) {
        last = performance.now();
        frame = window.requestAnimationFrame(tick);
      }
    };

    // Followed on the window: the band itself lies under the text and lets clicks through.
    const follow = (event) => {
      if (event.pointerType === 'touch') return;
      const box = canvas.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      // Right-to-left pages show the band mirrored.
      mouse = inside ? { x: document.documentElement.dir === 'rtl' ? 1 - x : x, y } : null;
    };
    const leave = () => { mouse = null; };
    window.addEventListener('pointermove', follow, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);

    // Scrolled out of view: stop drawing.
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    seen.observe(canvas);
    const resized = new ResizeObserver(update);
    resized.observe(canvas);
    still?.addEventListener?.('change', update);
    update();
    if (!broken) canvas.dataset.ready = '';

    // The browser took the graphics context away: fall back to the plain band.
    const lost = () => { window.cancelAnimationFrame(frame); delete canvas.dataset.ready; };
    canvas.addEventListener('webglcontextlost', lost);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow);
      document.documentElement.removeEventListener('pointerleave', leave);
      seen.disconnect();
      resized.disconnect();
      still?.removeEventListener?.('change', update);
      canvas.removeEventListener('webglcontextlost', lost);
    };
  }, []);

  return <div className="landing-top-band" aria-hidden="true"><canvas ref={ref} /></div>;
}
