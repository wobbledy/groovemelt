// The liquid light show behind the app: oil and ink colors that drift slowly, wake up while music plays,
// take their colors from the cover on screen, and ripple where you rate or play something.
// Drawn small and stretched, at 30 frames a second at most, and stopped whenever the page is hidden.

const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }";
const FRAGMENT = `precision highp float;
uniform vec2 size; uniform float time, wake, trippy; uniform vec3 ink[5]; uniform vec4 drops[4];
void main() {
  vec2 p = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
  // Ripples push the oil outwards as they pass.
  for (int i = 0; i < 4; i++) {
    vec2 away = p - drops[i].xy; float far = length(away), age = drops[i].z;
    p += away / (far + .05) * sin((far - age * 1.1) * 11.) * exp(-pow((far - age * 1.1) * 2.6, 2.)) * exp(-age * 1.1) * .34 * drops[i].w;
  }
  // Fold the plane into itself a few times. This is what makes it look poured rather than blurred.
  vec2 q = p * .62; float t = time * .1;
  for (float i = 1.; i < 6.; i++) {
    q.x += (.62 + .08 * wake) / i * sin(i * 1.55 * q.y + t * 1.3 + i * 1.7);
    q.y += (.62 + .08 * wake) / i * cos(i * 1.35 * q.x - t + i * 2.3);
  }
  float a = .5 + .5 * sin(q.x * 1.9 + t), b = .5 + .5 * sin(q.y * 2.3 - t * .7), c = .5 + .5 * sin((q.x + q.y) * 1.5 + t * 1.6);
  vec3 color = mix(ink[0], ink[1], smoothstep(.12, .8, a));
  color = mix(color, ink[2], smoothstep(.46, .9, b));
  color = mix(color, ink[3], smoothstep(.86, 1., c) * .6);
  color = mix(color, ink[4], smoothstep(.7, 1., a * (1. - b) * 1.5));
  // Dark pools with a thin bright rim, like oil pulling away from water.
  float pool = sin(q.x * 2.6 - q.y * 1.7 + t * .8);
  color = mix(color, ink[0] * .55, smoothstep(.18, .62, pool));
  color += mix(ink[3], ink[1], a) * smoothstep(.13, 0., abs(pool - .2)) * (.24 + .16 * wake);
  // Contour lines that breathe outwards, close enough together to shimmer.
  float deep = q.x * 1.7 + q.y * 1.1 + length(p) * 1.6 - time * .22, line = abs(fract(deep * (2.2 + .5 * wake)) - .5);
  color += mix(ink[2], ink[4], b) * smoothstep(.12, 0., line) * trippy * (.30 + .25 * wake) * smoothstep(.75, .0, pool);
  color = mix(color, color.brg, trippy * .5 * smoothstep(.2, .9, sin(deep * .9 + a * 3.)));
  gl_FragColor = vec4(color, 1.);
}`;

const PALETTES = [ // for covers whose colors can't be read
  ["#04231d", "#0c8f6c", "#e0368c", "#f4bd42", "#ff6a3c"], ["#150a34", "#6a35d9", "#ff5a4d", "#f4bd42", "#17b5a0"],
  ["#052532", "#0b86a8", "#f2712c", "#f7cf58", "#c92f8f"], ["#2a0a22", "#c4246f", "#f48a26", "#f4cf5b", "#1d9c7d"], ["#0a2414", "#3f9a34", "#f0a21f", "#ff6a52", "#8a3fd1"],
];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const hsl = (h, s, l) => [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); });
const hashed = (text) => PALETTES[[...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTES.length].map(rgb);

// The two strongest hues on a cover, set against the app's own gold. Null when there's no real color in it.
function readColors(image) {
  const canvas = document.createElement("canvas"), side = canvas.width = canvas.height = 24, pen = canvas.getContext("2d");
  pen.drawImage(image, 0, 0, side, side);
  const { data } = pen.getImageData(0, 0, side, side), hues = new Array(12).fill(0);
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]], high = Math.max(r, g, b), range = high - Math.min(r, g, b);
    if (range < 36) continue;
    const h = high === r ? ((g - b) / range + 6) % 6 : high === g ? (b - r) / range + 2 : (r - g) / range + 4;
    hues[Math.floor(h * 2) % 12] += range / 255;
  }
  const first = hues.indexOf(Math.max(...hues));
  if (hues[first] < 5) return null;
  const apart = hues.map((n, i) => (Math.min((i - first + 12) % 12, (first - i + 12) % 12) < 3 ? 0 : n));
  const second = Math.max(...apart) > 3 ? apart.indexOf(Math.max(...apart)) : (first + 5) % 12;
  const h1 = first * 30 + 15, h2 = second * 30 + 15;
  return [hsl(h1, .62, .09), hsl(h1, .72, .4), hsl(h2, .82, .52), rgb("#f4bd42"), hsl((h1 + 300) % 360, .7, .5)];
}

import { Melt } from "./visuals.js";
import { Sound } from "./sound.js";

// Slowly walks a palette around the color wheel, and pushes every color to its strongest. The dark one stays dark.
function turned(colors, by) {
  const c = Math.cos(by), s = Math.sin(by), k = (1 - c) / 3, w = Math.sqrt(1 / 3) * s;
  return colors.map(([r, g, b], i) => {
    const spun = [r * (c + k) + g * (k - w) + b * (k + w), r * (k + w) + g * (c + k) + b * (k - w), r * (k - w) + g * (k + w) + b * (c + k)].map((v) => Math.max(0, v));
    const high = Math.max(...spun), low = Math.min(...spun);
    return i ? spun.map((v) => ((v - low) / (high - low || 1)) * .94 + .03) : spun;
  });
}

export class Trip {
  constructor(box, mode) {
    this.box = box;
    this.canvas = document.createElement("canvas");
    const gl = this.gl = this.canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    this.on = !!gl && this.build();
    if (!this.on) return;
    Object.assign(this, { time: 40 + Math.random() * 200, wake: 0, target: 0, colors: PALETTES[0].map(rgb), next: PALETTES[0].map(rgb), drops: Array.from({ length: 4 }, () => ({ x: 0, y: 0, at: -99, force: 0 })), turn: 0, last: 0 });
    box.append(this.canvas);
    this.calm = matchMedia("(prefers-reduced-motion: reduce)");
    this.calm.addEventListener("change", () => this.setMode(this.mode));
    addEventListener("resize", () => this.fit());
    document.addEventListener("visibilitychange", () => this.run());
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(this.frame); });
    this.canvas.addEventListener("webglcontextrestored", () => { if (this.build()) { this.fit(); this.run(); } });
    this.fit();
    this.setMode(mode);
  }
  build() {
    const { gl } = this, program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(["size", "time", "wake", "trippy", "ink", "drops"].map((n) => [n, gl.getUniformLocation(program, n)]));
    return true;
  }
  fit() {
    this.wax?.fit(innerWidth, innerHeight);
    const scale = Math.min(.6, 620 / Math.max(innerWidth, innerHeight));
    this.canvas.width = Math.max(2, Math.round(innerWidth * scale));
    this.canvas.height = Math.max(2, Math.round(innerHeight * scale));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.paint();
  }
  get moving() { return this.mode !== "still" && !this.calm?.matches; }
  setMode(mode) {
    this.mode = mode;
    document.documentElement.dataset.trip = mode;
    if (mode === "melting" && this.moving && !this.wax) try {
      if (!this.puddle) {
        this.puddle = document.createElement("canvas");
        this.puddle.addEventListener("webglcontextlost", () => { // the driver restarted, so pour a new one
          this.puddle.remove();
          this.puddle = this.melter = this.wax = null;
          setTimeout(() => this.setMode(this.mode), 1500);
        });
      }
      this.melter ||= new Melt(this.puddle);
      this.melter.ringed = 0;
      this.sound ||= new Sound();
      this.box.append(this.puddle);
      this.wax = this.melter;
      this.wax.fit(innerWidth, innerHeight);
    } catch (error) { console.warn(error.message); this.puddle = this.melter = null; }
    if ((mode !== "melting" || !this.moving) && this.wax) { this.puddle.remove(); this.wax = null; }
    this.run();
  }
  run() {
    if (!this.on) return;
    cancelAnimationFrame(this.frame);
    this.last = 0;
    if (document.hidden) return;
    if (!this.moving) { this.colors = this.next; return this.paint(); }
    const step = (now) => {
      this.frame = requestAnimationFrame(step);
      if (now - this.last < 31) return;
      const passed = Math.min(.1, (now - (this.last || now)) / 1000), ease = 1 - Math.exp(-passed * 1.6);
      this.last = now;
      this.wake += (this.target - this.wake) * ease;
      this.time += passed * (this.mode === "mellow" ? .45 + .4 * this.wake : 1.2 + 1.6 * this.wake);
      this.colors = this.colors.map((c, i) => c.map((v, k) => v + (this.next[i][k] - v) * ease));
      if (this.resting || this.halted) return;
      if (this.wax) { // melting: the whole background is one of the visualizers, running down the page
        this.sound.listen(this.time * .6, true);
        for (const k of ["bass", "mid", "treble", "beat"]) this.sound[k] *= .35 + .65 * this.wake; // easy while nothing's playing
        return this.wax.draw(this.sound, passed, turned(this.colors, this.time * .09), [.5, .5]);
      }
      this.paint();
    };
    this.frame = requestAnimationFrame(step);
  }
  paint() {
    if (!this.colors) return;
    const { gl, at } = this, now = performance.now() / 1000;
    gl.uniform2f(at.size, this.canvas.width, this.canvas.height);
    gl.uniform1f(at.time, this.time); gl.uniform1f(at.wake, this.wake); gl.uniform1f(at.trippy, this.mode === "mellow" ? 0 : 1);
    gl.uniform3fv(at.ink, this.colors.flat());
    gl.uniform4fv(at.drops, this.drops.flatMap((d) => { const age = now - d.at; return [d.x, d.y, Math.min(age, 9), age < 5 ? d.force : 0]; }));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  rest(on) { this.resting = on; } // a visualizer is covering it, so only the colors keep moving
  halt(on) { this.halted = on; } // Driving mode: the picture stays, and nothing on it moves
  stirUp(amount) { this.time += Math.min(0.08, amount * 0.004); }
  playing(on) { this.target = on ? 1 : 0; }
  ripple(x, y, force = 1) {
    if (!this.on || !this.moving) return;
    const small = Math.min(innerWidth, innerHeight);
    this.drops[this.turn++ % 4] = { x: (x * 2 - innerWidth) / small, y: (innerHeight - y * 2) / small, at: performance.now() / 1000, force: this.mode === "mellow" ? force * .5 : force };
  }
  cover(url) {
    if (url === this.url) return;
    this.url = url;
    const use = (colors) => { if (this.url === url) { this.next = colors; if (!this.moving) this.run(); } };
    const image = new Image();
    if (!url.startsWith("data:")) image.crossOrigin = "anonymous";
    image.onload = () => { let found = null; try { found = readColors(image); } catch { /* the site keeps its pixels private */ } use(found || hashed(url)); };
    image.onerror = () => use(hashed(url));
    image.src = url;
  }
}
