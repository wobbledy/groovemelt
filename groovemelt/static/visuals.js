// The visualizers. Melt and Kaleidoscope are our own; the rest are Milkdrop classics, loaded the first time one is chosen.
// Milkdrop needs WebGL 2, which some browsers leave out (Firefox can have it switched off). There, our own version of the
// same idea is drawn instead: see PAINTS.
// Each picture is made from the one before, pulled and folded a little, which is where the liquid look comes from.

const VERTEX = "attribute vec2 a; varying vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }";
const FLOW = (paint) => `precision highp float;
varying vec2 v; uniform sampler2D before, wave, cover; uniform vec2 size, middle; uniform float time, bass, mid, treble, beat, fold, hasCover, spin, ringed, zoom, swirl, drip, fresh; uniform vec3 ink[5];
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec3 oil(float x) { x = fract(x) * 4.; return x < 1. ? mix(ink[1], ink[2], x) : x < 2. ? mix(ink[2], ink[4], x - 1.) : x < 3. ? mix(ink[4], ink[3], x - 2.) : mix(ink[3], ink[1], x - 3.); }
${paint}
void main() {
  float wide = size.x / size.y; vec2 p = (v - middle) * vec2(wide, 1.); float far = length(p);
  // Where this spot's color comes from: swirling currents, a push outwards on the beat, and a steady melt downwards.
  float e = .07; vec2 q = p * 2.3 + vec2(time * .06, -time * .05);
  float n0 = noise(q) + .5 * noise(q * 2.1), nx = noise(q + vec2(e, 0)) + .5 * noise((q + vec2(e, 0)) * 2.1), ny = noise(q + vec2(0, e)) + .5 * noise((q + vec2(0, e)) * 2.1);
  vec2 current = vec2(ny - n0, n0 - nx) / e;
  vec2 from = p + current * (.0022 + .0040 * mid) * swirl;
  float turn = (.0025 + .005 * beat) * spin; from = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * from;
  from *= 1. - (.002 + .012 * beat) * zoom;
  float run = noise(vec2(p.x * 7., 3. + time * .04)) * .65 + noise(vec2(p.x * 21., 9.)) * .35; run = smoothstep(.35, .85, run);
  from.y += (1. - fold) * drip * (.0012 + .0135 * run * (.55 + .7 * bass));
  vec2 at = from / vec2(wide, 1.) + middle;
  vec3 color = texture2D(before, abs(at - 2. * max(at - 1., 0.))).rgb;
  color = mix(color, color.gbr, .003 + .006 * treble);
  color = mix(color, pour(p), fresh + .06 * beat);
  if (hasCover > .5) { // the cover hangs at the top and runs
    vec2 c = vec2((v.x - .5) * wide / 1.5 + .5 + .04 * sin(time * .2), (v.y - .80) / .62 + .5), edge = smoothstep(0., .3, c) * smoothstep(1., .7, c);
    color = mix(color, texture2D(cover, clamp(vec2(c.x, 1. - c.y), 0., 1.)).rgb, edge.x * edge.y * (.010 + .05 * bass));
  }
  // A ring around the record that is the sound wave itself.
  float angle = atan(p.y, p.x), sound = texture2D(wave, vec2(abs(angle) / 3.14159, .5)).r - .5;
  color += ringed * oil(angle / 6.283 + time * .05) * smoothstep(.016 + .012 * beat, 0., abs(far - (.335 + .05 * bass + sound * .22))) * (.07 + .34 * beat);
  gl_FragColor = vec4(clamp(color, 0., 1.), 1.);
}`;
// The poured oil used by Melt, Kaleidoscope and the background.
const OIL = `// Fresh paint: the plane folded into itself until it looks poured, banded like an oil slick.
vec3 pour(vec2 p) {
  vec2 q = p * 1.15; float t = time * .16;
  q.y += .35 * noise(vec2(p.x * 4.5, t * .4)) + .16 * noise(vec2(p.x * 13., 4.));
  for (float i = 1.; i < 6.; i++) { q.x += .72 / i * sin(i * 1.5 * q.y + t * 1.2 + i * 1.7); q.y += .66 / i * cos(i * 1.3 * q.x - t + i * 2.3); }
  float deep = q.x * .23 + q.y * .17 + length(p) * .22 - time * .035, band = fract(deep * 5.);
  vec3 c = oil(deep) * (.62 + .5 * band);
  c = mix(c, oil(deep + .5), smoothstep(.72, .98, sin(q.x * 3.1 - q.y * 2.2 + t)));
  c += oil(deep + .25) * smoothstep(.09, 0., abs(band - .5)) * .45; // thin bright contour lines
  return mix(c, ink[0], smoothstep(.45, .95, sin(q.y * 2.4 + q.x * 1.3 - t * .8)) * .82);
}
`;
// Our versions of the Milkdrop ones: what to paint, and how the picture moves. zoom is the push outwards, drip the melt downwards.
const GLOW = "vec3 dim(vec3 c, float k) { return mix(ink[0] * .6, c, clamp(k, 0., 1.)); }\n";
const PAINTS = {
  "Lava lamp": { zoom: .1, swirl: .5, drip: -.25, fresh: .16, paint: `vec3 pour(vec2 p) {
    float heat = 0., hue = 0.;
    for (float i = 0.; i < 13.; i++) {
      float t = time * (.10 + .025 * mod(i * 3., 4.)) + i * 1.37, r = .10 + .075 * hash(vec2(i, 3.)) + .03 * bass;
      vec2 at = vec2(i * .19 - .85 + .12 * hash(vec2(i, 1.)) + .13 * sin(t * 1.7), sin(t) * .62);
      vec2 d = (p + vec2(.0, .04 * sin(p.x * 6. + time * .5))) - at; d.y *= .8; float pull = r * r / (dot(d, d) + .002); heat += pull; hue += pull * i;
    }
    vec3 wax = oil(hue / heat * .11 + time * .02 + p.y * .15);
    return mix(ink[0] * .7 + oil(time * .02 + .4) * .10 * (.7 - p.y), wax * (.7 + .3 * min(heat * .6, 1.3)), smoothstep(.85, 1.05, heat)); }` },
  Butterfly: { zoom: .6, swirl: .8, drip: 0, fresh: .10, paint: `vec3 pour(vec2 p) {
    p.x = abs(p.x); float far = length(p), angle = atan(p.y, p.x), flap = .12 * sin(time * .8) + .12 * beat;
    float wing = .30 + flap + .42 * abs(sin(angle * 1.5 + .55)) + .06 * sin(angle * 9. + time);
    vec2 q = p; for (float i = 1.; i < 5.; i++) { q.x += .5 / i * sin(i * 2.6 * q.y + time * .3 + i); q.y += .5 / i * cos(i * 2.3 * q.x - time * .25); }
    float vein = abs(sin(angle * 11. + q.x * 3.)); vec3 c = oil(far * .9 - time * .06 + q.x * .16) * (.55 + .6 * smoothstep(0., .4, vein));
    c += oil(far + .5) * smoothstep(.05, 0., abs(far - wing * .82)) * .8;
    return mix(c, ink[0] * .5 + oil(q.y * .2 + time * .03) * .16, smoothstep(wing - .03, wing + .05, far)); }` },
  Potion: { zoom: .2, swirl: 1.5, drip: -.9, fresh: .06, paint: `vec3 pour(vec2 p) {
    p.x = abs(p.x); vec2 q = p * 1.5; q.y -= time * .10;
    for (float i = 1.; i < 6.; i++) { q.x += .55 / i * sin(i * 2.1 * q.y + time * .22 + i * 1.3); q.y += .5 / i * cos(i * 1.7 * q.x + i); }
    float band = sin(q.x * 4.5 + q.y * 2.); vec3 c = mix(oil(q.x * .3 + time * .03), oil(q.y * .3 + .45), smoothstep(-.3, .3, band));
    vec2 cell = vec2(p.x * 6., p.y * 6. - time * .9), id = floor(cell); vec2 b = fract(cell) - .5 - .25 * (vec2(hash(id), hash(id + 7.)) - .5);
    c += oil(hash(id) + .2) * smoothstep(.05, .0, abs(length(b) - .20 * hash(id + 3.) - .05 * bass)) * step(.62, hash(id + 9.)); return c; }` },
  "Spiral swing": { zoom: 1.2, swirl: .25, drip: 0, fresh: .13, paint: `vec3 pour(vec2 p) {
    float far = length(p) + .001, angle = atan(p.y, p.x), sway = .7 * sin(time * .22), arm = angle * 5. / 6.283 + log(far) * (1.3 + sway) - time * .16;
    float n = fract(arm), id = mod(floor(arm), 5.); vec3 c = oil(id * .2 + far * .35 + time * .03) * (.45 + .75 * smoothstep(0., .5, n) * smoothstep(1., .6, n));
    c += oil(id * .2 + .5) * smoothstep(.07, 0., abs(n - .5 - .18 * sin(far * 16. - time * 2.))) * .6;
    return dim(c, smoothstep(.0, .16, n) * smoothstep(1., .9, n) + .15); }` },
  Nautilus: { zoom: .5, swirl: .4, drip: 0, fresh: .10, paint: `vec3 pour(vec2 p) {
    float far = length(p) + .001, angle = atan(p.y, p.x) + time * .08, coil = log(far) * 1.25 - angle / 6.283, n = fract(coil), turn = log(far) * 1.25;
    float room = fract((angle + 6.283 * floor(coil)) * 2.2 + n * 1.3), wall = smoothstep(.10, 0., min(n, 1. - n)) + smoothstep(.12, 0., min(room, 1. - room)) * .8;
    vec3 c = oil(turn * .22 + room * .16 + time * .025) * (.35 + .8 * sin(n * 3.14)) * (.7 + .4 * room);
    return c * (1. - .7 * min(wall, 1.)) + oil(turn * .3 + .5) * smoothstep(.05, 0., abs(n - .5 - .22 * sin(room * 6.28))) * .45; }` },
  "Neon web": { zoom: .35, swirl: .6, drip: 0, fresh: .14, paint: `vec3 pour(vec2 p) {
    vec2 q = p * 4.2 + vec2(time * .10, .4 * sin(time * .2)); q += .35 * vec2(sin(q.y * 1.3 + time * .3), cos(q.x * 1.2 - time * .25)); vec2 cell = floor(q), f = fract(q); float one = 9., two = 9., id = 0.;
    for (float y = -1.; y < 2.; y++) for (float x = -1.; x < 2.; x++) { vec2 g = vec2(x, y); float h = hash(cell + g); vec2 d = g + .5 + .42 * sin(time * .45 + 6.283 * vec2(h, hash(cell + g + 5.))) - f; float l = dot(d, d); if (l < one) { two = one; one = l; id = h; } else if (l < two) two = l; }
    float edge = sqrt(two) - sqrt(one); return oil(id * .5 + time * .02) * (.10 + .16 * one) + oil(p.x * .3 + p.y * .2 + time * .05) * (smoothstep(.10 + .06 * beat, 0., edge) * 1.1 + .22 * exp(-edge * 7.)); }` },
  "Oil slick": { zoom: .3, swirl: 1.6, drip: .3, fresh: .05, paint: `vec3 pour(vec2 p) {
    vec2 q = p * 1.1; for (float i = 1.; i < 7.; i++) { q.x += .7 / i * sin(i * 1.7 * q.y + time * .20 + i * 2.1); q.y += .62 / i * cos(i * 1.5 * q.x - time * .16 + i); }
    float deep = q.x * .8 + q.y * .6, line = abs(fract(deep * 3.2) - .5); return ink[0] * .35 + oil(deep * .35 + time * .04) * (smoothstep(.17, 0., line) * 1.1 + .06) + oil(deep * .35 + .5) * smoothstep(.05, 0., abs(fract(deep * 9.6) - .5)) * .28; }` },
  "Molten gold": { zoom: .25, swirl: 1.2, drip: 1.2, fresh: .07, paint: `vec3 pour(vec2 p) {
    vec2 q = p * 1.4; q.y += time * .05; for (float i = 1.; i < 7.; i++) { q.x += .6 / i * sin(i * 1.9 * q.y + time * .17 + i * 1.1); q.y += .55 / i * cos(i * 1.6 * q.x + time * .11 + i * 2.7); }
    float h = .5 + .5 * sin(q.x * 3. + q.y * 2.3), glint = pow(h, 9.); vec3 metal = mix(vec3(.10, .03, .02), vec3(.80, .36, .05), smoothstep(.15, .7, h)); metal = mix(metal, vec3(1., .80, .30), smoothstep(.6, .95, h));
    return metal + vec3(1., .92, .7) * glint * .55 + oil(q.y * .2) * .10 * bass; }` },
  Prism: { zoom: 1.1, swirl: .2, drip: 0, fresh: .11, paint: `vec3 pour(vec2 p) {
    float part = 3.14159 / 6., far = length(p), angle = abs(mod(atan(p.y, p.x) + time * .05, 2. * part) - part); vec2 q = vec2(cos(angle), sin(angle)) * far;
    vec3 c = vec3(0.); for (float i = 0.; i < 3.; i++) { float bend = 1. + i * .035, x = q.x * bend, y = q.y * bend;
      float beam = smoothstep(.10, 0., abs(sin(x * 9. - time * .7) * .5 + sin(y * 13. + time * .4) * .5 - .1)) + .8 * smoothstep(.03, 0., abs(fract(x * 2.2 - y * 1.6 - time * .10) - .5)); c += oil(i * .33 + far * .4 + time * .03) * beam * .7; }
    return ink[0] * .5 + oil(far * .6 + time * .04 + angle) * .22 + c; }` },
  Mirage: { zoom: .15, swirl: .4, drip: 0, fresh: .16, paint: `vec3 pour(vec2 p) {
    float horizon = -.08, below = step(p.y, horizon), y = abs(p.y - horizon); vec2 q = vec2(p.x, y);
    q.x += below * (.03 + .04 * bass) * sin(26. * sqrt(y + .01) * 3. - time * 1.6) * (.3 + y * 2.); q.y += below * .02 * sin(p.x * 14. + time);
    vec2 w = vec2(q.x * .9 + time * .03, q.y * 2.4); for (float i = 1.; i < 5.; i++) { w.x += .5 / i * sin(i * 1.8 * w.y + time * .12 + i); w.y += .3 / i * cos(i * 1.6 * w.x + i * 2.); }
    vec3 sky = mix(oil(.62 + time * .015), oil(.15 + time * .015), smoothstep(0., .6, q.y)) * (.28 + .5 * exp(-q.y * 3.5)); sky = mix(sky, oil(w.x * .25 + w.y * .2 + time * .02), smoothstep(.1, .9, sin(w.x * 2.2 + w.y * 3.)) * .7);
    float sun = length(q - vec2(.12 * sin(time * .1), .26)); sky += oil(.8 + time * .01) * (smoothstep(.17, .155, sun) * step(.25, fract(q.y * 22. - time * .15) + q.y * 1.2) + .16 / (sun * 6. + .5));
    return sky * (1. - .3 * below) + oil(.5) * exp(-y * 60.) * .5; }` },
};
const SHOW = `precision highp float;
varying vec2 v; uniform sampler2D before; uniform vec2 size, middle; uniform float time, beat, fold;
void main() {
  vec2 at = v; float wide = size.x / size.y;
  if (fold > .5) { // mirrors, turning slowly
    vec2 p = (v - middle) * vec2(wide, 1.); float far = length(p), part = 3.14159 / 4., angle = atan(p.y, p.x) + time * .07;
    angle = abs(mod(angle, 2. * part) - part) + time * .045; far *= .82 + .05 * sin(time * .3) - .06 * beat;
    at = abs(mod(vec2(cos(angle), sin(angle)) * far / vec2(wide, 1.) + .5 + 1., 2.) - 1.);
  }
  vec2 px = 1.6 / size; vec3 c = texture2D(before, at).rgb;
  float up = dot(texture2D(before, at + vec2(0, px.y)).rgb, vec3(.4)), down = dot(texture2D(before, at - vec2(0, px.y)).rgb, vec3(.4));
  float left = dot(texture2D(before, at - vec2(px.x, 0)).rgb, vec3(.4)), right = dot(texture2D(before, at + vec2(px.x, 0)).rgb, vec3(.4));
  vec3 slope = normalize(vec3((left - right) * 3.2, (down - up) * 3.2, 1.)); // light it like wet paint
  float shine = pow(max(0., dot(slope, normalize(vec3(-.45, .6, .75)))), 26.);
  c = c * (.74 + .5 * slope.y + .22 * slope.z) + shine * .22 * smoothstep(.05, .5, dot(c, vec3(.4)));
  c = mix(vec3(dot(c, vec3(.33))), c, 1.3);
  gl_FragColor = vec4(c, 1.);
}`;

export class Melt {
  constructor(canvas) {
    const gl = this.gl = open(canvas, "webgl", { alpha: false, antialias: false, depth: false });
    Object.assign(this, { canvas, time: Math.random() * 50, fold: 0, which: 0, ringed: 1 });
    this.flows = {};
    this.names = ["before", "wave", "cover", "size", "middle", "time", "bass", "mid", "treble", "beat", "fold", "hasCover", "spin", "ringed", "zoom", "swirl", "drip", "fresh", "ink"];
    this.setStyle("melt");
    this.final = this.program(SHOW, ["before", "size", "middle", "time", "beat", "fold"]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.wave = this.texture(gl.LINEAR); this.cover = this.texture(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.shape = new Uint8Array(256);
  }
  // Which paint to use. Each is prepared the first time it's asked for.
  setStyle(name) {
    this.style = { zoom: 1, swirl: 1, drip: 1, fresh: .05, ...PAINTS[name] };
    this.flow = this.flows[PAINTS[name] ? name : "oil"] ||= this.program(FLOW(GLOW + (this.style.paint || OIL)), this.names);
    this.fold = name === "kaleidoscope" ? 1 : 0;
  }
  program(text, names) {
    const { gl } = this, made = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(made, s); }
    gl.bindAttribLocation(made, 0, "a"); gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.isContextLost() ? "The graphics driver restarted." : `This graphics card couldn't run the picture. ${gl.getProgramInfoLog(made) || ""}`.trim());
    return { made, at: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(made, n)])) };
  }
  texture(filter) {
    const { gl } = this, made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return made;
  }
  fit(width, height) {
    const { gl } = this, scale = Math.min(1, 900 / Math.max(width, height));
    this.canvas.width = Math.round(width * scale); this.canvas.height = Math.round(height * scale);
    this.sides?.forEach((s) => { gl.deleteTexture(s.texture); gl.deleteFramebuffer(s.frame); });
    this.sides = [0, 1].map(() => {
      const texture = this.texture(gl.LINEAR), frame = gl.createFramebuffer();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.canvas.width, this.canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, frame };
    });
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  setCover(image) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.cover);
    this.hasCover = 0;
    if (image) try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); this.hasCover = 1; } catch { /* the site keeps its pixels private */ }
  }
  draw(sound, seconds, colors, middle) {
    const { gl } = this, [from, to] = [this.sides[this.which], this.sides[1 - this.which]], { at } = this.flow, bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
    this.time += seconds * (0.7 + 1.6 * sound.level + 1.2 * sound.beat);
    for (let i = 0; i < 256; i++) { let sum = 0; for (let k = 0; k < 24; k++) sum += sound.wave[(i * 3 + k) % 1024]; this.shape[i] = sum / 24; }
    gl.useProgram(this.flow.made);
    bind(0, from.texture); bind(1, this.wave);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, this.shape);
    bind(2, this.cover);
    gl.uniform1i(at.before, 0); gl.uniform1i(at.wave, 1); gl.uniform1i(at.cover, 2);
    gl.uniform2f(at.size, this.canvas.width, this.canvas.height); gl.uniform2f(at.middle, ...middle);
    for (const k of ["bass", "mid", "treble", "beat"]) gl.uniform1f(at[k], sound[k]);
    gl.uniform1f(at.time, this.time); gl.uniform1f(at.fold, this.fold); gl.uniform1f(at.hasCover, this.style.paint ? 0 : this.hasCover || 0); gl.uniform1f(at.spin, 1); gl.uniform1f(at.ringed, this.style.paint ? 0 : this.ringed);
    for (const k of ["zoom", "swirl", "drip", "fresh"]) gl.uniform1f(at[k], this.style[k]);
    gl.uniform3fv(at.ink, colors.flat());
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(this.final.made);
    bind(0, to.texture); gl.uniform1i(this.final.at.before, 0);
    gl.uniform2f(this.final.at.size, this.canvas.width, this.canvas.height); gl.uniform2f(this.final.at.middle, ...middle);
    gl.uniform1f(this.final.at.time, this.time); gl.uniform1f(this.final.at.beat, sound.beat); gl.uniform1f(this.final.at.fold, this.fold);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.which = 1 - this.which;
  }
}

// Asks the browser for a drawing surface, and passes on its own reason when it says no.
function open(canvas, kind, options) {
  let why = "";
  const note = (e) => { why = e.statusMessage; };
  canvas.addEventListener("webglcontextcreationerror", note);
  const gl = canvas.getContext(kind, options);
  canvas.removeEventListener("webglcontextcreationerror", note);
  if (gl && !gl.isContextLost()) return gl;
  console.warn(`No ${kind}: ${why || "no reason given"}`);
  throw new Error("This browser has graphics turned off. Turn on graphics acceleration in its settings under System, then restart it.");
}

// In the order they're offered. The Milkdrop ones are looked up by label in milkdrop.js.
export const VISUALS = {
  none: "Off", melt: "Melt", kaleidoscope: "Kaleidoscope", "Lava lamp": "Lava lamp", Butterfly: "Butterfly", Potion: "Potion", "Spiral swing": "Spiral swing", Nautilus: "Nautilus",
  "Neon web": "Neon web", "Oil slick": "Oil slick", "Molten gold": "Molten gold", Prism: "Prism", Mirage: "Mirage", surprise: "Keep changing",
};
const OURS = ["melt", "kaleidoscope"], CYCLE = Object.keys(VISUALS).filter((k) => k !== "none" && k !== "surprise");

export class Visuals {
  // place() gives where the record is, colors() the palette, moment() the place in the song.
  constructor(box, sound, { place, colors, moment, trouble }) {
    Object.assign(this, { box, sound, place, colors, moment, trouble, name: "none", showing: null, on: false, layers: {} });
    addEventListener("resize", () => { this.fit(); this.drawn = null; if (this.still) this.run(); });
    document.addEventListener("visibilitychange", () => this.run());
  }
  layer(kind) {
    if (!this.layers[kind]) { this.layers[kind] = document.createElement("canvas"); this.layers[kind].hidden = true; this.box.append(this.layers[kind]);
      // When the graphics driver restarts, everything drawn there is gone for good, so start over on a new canvas.
      this.layers[kind].addEventListener("webglcontextlost", () => { this.drop(kind); setTimeout(() => this.on && this.showing !== "none" && this.show(this.showing), 1200); });
    }
    return this.layers[kind];
  }
  drop(kind) {
    this.layers[kind]?.remove();
    delete this.layers[kind];
    if (kind === "ours") this.melt = null; else this.engine = null;
  }
  async choose(name) {
    this.name = name in VISUALS ? name : "none";
    clearInterval(this.changing);
    if (this.name === "surprise") {
      this.changing = setInterval(() => this.on && !document.hidden && this.show(this.another()), 25000);
      return this.show(this.another());
    }
    return this.show(this.name);
  }
  // Drawn by us: always for two of them, and for all of them where the browser has no WebGL 2.
  isOurs(name) { return OURS.includes(name) || (this.plain && name in PAINTS); }
  another() { const rest = CYCLE.filter((k) => k !== this.showing); return rest[Math.floor(Math.random() * rest.length)]; }
  async show(name, tries = 0) {
    this.showing = name;
    try {
      if (this.isOurs(name)) { this.melt ||= new Melt(this.layer("ours")); this.melt.setStyle(name); this.melt.setCover(this.image); }
      else if (name !== "none") {
        this.milk ||= await import("./milkdrop.js");
        if (this.showing !== name) return;
        const canvas = this.layer("milk"), first = !this.engine;
        if (first) open(canvas, "webgl2", { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false });
        this.engine ||= this.milk.butterchurn.createVisualizer(this.sound.context(), canvas, { width: 800, height: 500, pixelRatio: 1, textureRatio: 1 });
        this.engine.loadPreset(this.milk.presets.find((p) => p.label === name).preset, first ? 0 : 2.5);
      }
    } catch (error) {
      if (this.showing !== name) return;
      const ours = this.isOurs(name);
      this.drop(ours ? "ours" : "milk");
      if (!tries && !/^This browser/.test(error.message)) { await new Promise((r) => setTimeout(r, 700)); return this.showing === name ? this.show(name, 1) : undefined; }
      if (!ours) { this.plain = true; return this.show(name); }
      this.trouble(error.message);
      this.showing = "none";
    }
    for (const [kind, canvas] of Object.entries(this.layers || {})) canvas.hidden = this.showing === "none" || kind !== (this.isOurs(this.showing) ? "ours" : "milk");
    this.fit();
    this.run();
  }
  setCover(image) { this.image = image; this.melt?.setCover(image); }
  start() { this.on = true; this.fit(); this.run(); }
  stop() { this.on = false; cancelAnimationFrame(this.frame); }
  fit() {
    const width = this.box.clientWidth, height = this.box.clientHeight;
    if (!width || !height) return;
    if (this.isOurs(this.showing)) this.melt?.fit(width, height);
    if (this.engine && !this.layers.milk.hidden) {
      const scale = Math.min(1, 1000 / Math.max(width, height)), w = Math.round(width * scale), h = Math.round(height * scale);
      this.layers.milk.width = w; this.layers.milk.height = h;
      this.engine.setRendererSize(w, h);
    }
  }
  halt(on) { this.still = on; this.run(); }
  run() {
    cancelAnimationFrame(this.frame);
    if (!this.on || document.hidden || this.showing === "none" || !this.showing) return;
    if (this.still) { // Driving mode: one picture that holds still. A visualizer that hasn't run yet needs a moment to form.
      for (let n = this.drawn === this.showing ? 0 : 40; n > 0; n--) this.draw(1 / 30);
      return;
    }
    let last = performance.now();
    const step = (now) => {
      this.frame = requestAnimationFrame(step);
      if (now - last < 15) return;
      this.draw(Math.min(0.1, (now - last) / 1000));
      last = now;
    };
    this.frame = requestAnimationFrame(step);
  }
  draw(seconds) {
    const { at, playing } = this.moment();
    this.drawn = this.showing;
    this.sound.listen(at, playing);
    if (this.isOurs(this.showing)) this.melt?.draw(this.sound, seconds, this.colors(), this.place());
    else this.engine?.render({ audioLevels: { timeByteArray: this.sound.wave, timeByteArrayL: this.sound.left, timeByteArrayR: this.sound.right }, elapsedTime: seconds });
  }
}
