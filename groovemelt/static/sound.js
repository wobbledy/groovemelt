// What the visualizers dance to, and the sound of a scratch.
//
// A browser won't let a page hear YouTube's player, so the picture follows the song's measured tempo and character,
// kept in step with where the song is.

const SIZE = 1024;
const still = { tempo: 96, bass: 0.6, bright: 0.6, punch: 0.45 };

export class Sound {
  constructor() {
    this.wave = new Uint8Array(SIZE).fill(128);
    this.left = new Uint8Array(SIZE).fill(128);
    this.right = new Uint8Array(SIZE).fill(128);
    Object.assign(this, { feel: still, bass: 0, mid: 0, treble: 0, beat: 0, level: 0 });
  }
  setFeel(feel) { this.feel = { ...still, ...feel }; }
  context() {
    this.audio ||= new AudioContext({ latencyHint: "interactive" });
    if (this.audio.state === "suspended") this.audio.resume().catch(() => {});
    return this.audio;
  }

  // Works out this moment's levels. at is the place in the song, in seconds.
  listen(at, playing) {
    const was = this.beat;
    const f = this.feel, beats = at * f.tempo / 60, k = playing ? 1 : 0, fall = (x, speed) => Math.exp(-(x - Math.floor(x)) * speed);
    const swell = 0.75 + 0.25 * Math.sin(beats * Math.PI / 16);
    this.bass = k * fall(beats, 3.4 + 3 * f.punch) * (0.45 + 0.55 * f.bass) * (Math.floor(beats) % 4 ? 0.85 : 1);
    this.mid = k * fall(beats / 2 + 0.5, 3) * 0.7 * swell;
    this.treble = k * fall(beats * 2, 7) * (0.25 + 0.6 * f.bright);
    this.level = k * swell * 0.6;
    const t = performance.now() / 1000;
    for (let i = 0; i < SIZE; i++) {
      const s = i / 44100 + t, tone = 74 * this.bass * Math.sin(376 * s) + 30 * this.mid * Math.sin(1470 * s + Math.sin(t)) + 14 * k * Math.sin(2765 * s), hiss = 34 * this.treble * (Math.random() - 0.5);
      this.wave[i] = this.left[i] = 128 + tone + hiss;
      this.right[i] = 128 + tone * 0.9 - hiss;
    }
    this.beat = Math.max(this.bass, was * 0.9);
  }

  // ---------- scratching ----------

  scratcher() {
    this.making ||= (async () => {
      const audio = this.context();
      if (!audio.audioWorklet) return null; // only on a secure address
      await audio.audioWorklet.addModule("scratch.js");
      const node = new AudioWorkletNode(audio, "scratch", { outputChannelCount: [2] });
      node.port.postMessage({ voice: voice(audio.sampleRate) });
      node.connect(audio.destination);
      return this.node = node;
    })().catch((error) => { console.warn(`No scratch sound: ${error.message}`); return null; });
    return this.making;
  }
  grab() { this.holding = true; this.context(); this.scratcher().then((node) => { if (this.holding) node?.port.postMessage({ held: true }); }); }
  move(seconds) { this.node?.port.postMessage({ to: seconds }); }
  letGo() { this.holding = false; this.node?.port.postMessage({ held: false }); }
}

// One turn of an invented record: a sung "ahh" that ends in a "sh", the classic thing to scratch.
function voice(rate) {
  const out = new Float32Array(Math.round(rate * 1.8)), peaks = [[730, 90, 1], [1090, 110, 0.6], [2440, 160, 0.35]];
  const tones = Array.from({ length: 28 }, (_, n) => { const hz = 128 * (n + 1); return [hz, peaks.reduce((sum, [at, wide, loud]) => sum + loud * Math.exp(-(((hz - at) / wide) ** 2) / 2), 0.04) / Math.sqrt(n + 1)]; });
  let soft = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, sung = Math.max(0, Math.min(1, t * 20, (1.05 - t) * 6)), shh = Math.max(0, Math.min(1, (t - 0.95) * 8, (1.5 - t) * 5));
    let v = 0;
    if (sung) for (const [hz, loud] of tones) v += loud * Math.sin(2 * Math.PI * hz * t * (1 - 0.03 * t));
    const noise = Math.random() * 2 - 1;
    soft += (noise - soft) * 0.45;
    out[i] = v * sung * 0.34 + (noise - soft) * shh * 0.5;
  }
  return out;
}
