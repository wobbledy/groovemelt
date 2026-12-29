// Runs on the audio thread. While the record is held it plays a short stretch of sound at whatever speed the hand moves.
// The sound is an invented voice, because a page isn't allowed to hear YouTube's player.
class Scratch extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { held: false, target: 0, at: 0, speed: 0, volume: 0 });
    this.port.onmessage = ({ data }) => {
      if (data.voice) this.voice = data.voice;
      if ("held" in data) { this.held = data.held; if (data.held) this.target = this.at = this.speed = 0; }
      if ("to" in data) this.target = data.to * sampleRate;
    };
  }
  sample(at) {
    const sound = this.voice;
    if (!sound) return 0;
    const size = sound.length, low = Math.floor(at), part = at - low, pick = (i) => sound[((i % size) + size) % size];
    return pick(low) * (1 - part) + pick(low + 1) * part;
  }
  process(inputs, [out]) {
    for (let i = 0; i < out[0].length; i++) {
      const step = this.held ? (this.target - this.at) * 0.0016 : 0; // follows the hand, a hair behind, as vinyl does
      this.speed += (Math.max(-6, Math.min(6, step)) - this.speed) * 0.02;
      this.at += this.speed;
      const fast = Math.min(1, Math.abs(this.speed) * 1.6);
      this.volume += ((this.held ? fast : 0) - this.volume) * 0.004;
      const value = this.volume > 0.0005 ? (this.sample(this.at) * 0.85 + (Math.random() - 0.5) * 0.05 * fast) * this.volume : 0;
      for (const channel of out) channel[i] = value;
    }
    return true;
  }
}
registerProcessor("scratch", Scratch);
