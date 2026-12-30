// The Now Playing screen: the record and the song's name up top, a visualizer behind them if you like, and the player along the bottom.
// The record is live. Drag it to scratch; let go and the song carries on from there.
import { Sound } from "./sound.js";
import { VISUALS, Visuals } from "./visuals.js";

const TURN = 2.6; // seconds of music in one turn. A real one takes 1.8, but that looked rushed

export class Stage {
  // tools: { html, icon, cover, stars, heart, record, saved, toast, trip, calm, feel, playing }
  // playing() gives what's on: { song, on, at, total, hold, release }, or null
  constructor(box, tools) {
    Object.assign(this, { box, tools, sound: new Sound(), key: null, turned: 0, held: null });
    const { html, icon, saved } = tools;
    box.innerHTML = html`<div class="show"></div>
      <header><details class="menu"><summary class="icon" aria-label="Go to" title="Go to">${icon("down")}</summary><div>${tools.places.map(([key, name]) => html`<a href="#${key}">${icon(key)}${name}</a>`)}</div></details><span class="grow"></span>
        <button class="btn main stop-drive" data-act="drive">Stop driving</button>
        <button class="icon start-drive" data-act="drive" aria-label="Driving mode" title="Driving mode">${icon("drive")}</button>
        <label class="picker"><span>Visualizer</span><select aria-label="Visualizer">${Object.entries(VISUALS).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select></label>
        <button class="icon" data-stage="wide" aria-label="Fill the screen" title="Fill the screen">${icon("full")}</button></header>
      <div class="onstage"><div class="spot"></div><div class="words"></div><div class="later"></div></div>`;
    this.$ = (s) => box.querySelector(s);
    this.visuals = new Visuals(this.$(".show"), this.sound, {
      colors: () => tools.trip.colors || [], trouble: tools.toast,
      place: () => { const r = this.disc?.getBoundingClientRect(); return r?.width ? [(r.x + r.width / 2) / innerWidth, 1 - (r.y + r.height / 2) / innerHeight] : [0.5, 0.5]; },
      moment: () => { const now = tools.playing(); return { at: this.held ? this.held.at : now?.at || 0, playing: !!now?.on }; },
    });
    const picker = this.$("select");
    picker.value = saved.get("visual", "melt");
    if (!picker.value) picker.value = "melt";
    picker.addEventListener("change", () => { saved.set("visual", picker.value); this.pick(picker.value); });
    box.addEventListener("click", (e) => { const el = e.target.closest("[data-stage]"); if (el) this[el.dataset.stage](el); });
    box.addEventListener("pointerdown", (e) => this.grab(e));
    for (const type of ["pointermove", "pointerdown", "keydown"]) document.addEventListener(type, () => this.stir(), { passive: true });
    document.addEventListener("keydown", (e) => {
      if (!this.open || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]") || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key.toLowerCase() === "v") { const names = Object.keys(VISUALS); picker.value = names[(names.indexOf(picker.value) + 1) % names.length]; picker.dispatchEvent(new Event("change")); tools.toast(VISUALS[picker.value]); }
    });
  }

  get disc() { return this.$(".spot .disc"); }
  pick(name) { this.box.classList.toggle("lit", name !== "none"); this.visuals.choose(name); this.tools.trip.rest?.(this.open && name !== "none"); this.stir(); }

  enter() {
    if (this.open) return;
    this.open = true;
    this.box.hidden = false;
    this.update();
    this.pick(this.$("select").value);
    this.visuals.start();
    this.last = performance.now();
    const spin = (now) => {
      if (this.still) return;
      this.frame = requestAnimationFrame(spin);
      this.turn(Math.min(0.1, (now - this.last) / 1000));
      this.last = now;
    };
    this.spin = () => { cancelAnimationFrame(this.frame); this.last = performance.now(); this.turn(0); this.frame = requestAnimationFrame(spin); };
    this.spin();
    this.stir();
  }
  // Driving mode: the record and the visualizer hold still.
  halt(on) {
    this.still = on;
    this.key = this.words = null; // the words are laid out differently
    this.visuals.halt(on);
    if (this.open) { this.update(); this.spin(); this.stir(); }
  }
  leave() {
    if (!this.open) return;
    this.open = false;
    if (this.held) this.drop();
    this.box.hidden = true;
    this.visuals.stop();
    this.tools.trip.rest?.(false);
    cancelAnimationFrame(this.frame);
    clearTimeout(this.idle);
    document.body.classList.remove("idle");
  }
  // With a visualizer on, everything but the record, the name and the player bows out after a few quiet seconds.
  // Not on a phone, where there's no mouse to bring it back.
  stir() {
    if (!this.open) return;
    document.body.classList.remove("idle");
    clearTimeout(this.idle);
    if (this.still || matchMedia("(pointer: coarse), (max-width: 899px)").matches) return;
    this.idle = setTimeout(() => { if (this.open && this.visuals.showing !== "none" && !this.held) document.body.classList.add("idle"); }, 4500);
  }

  // Redraws the song when it changes, or when its rating does. The record is only replaced for a new song.
  update() {
    const now = this.tools.playing(), song = now?.song;
    if (!this.open) return;
    if (!song) return void this.nothing();
    const { html, cover, stars, heart, record } = this.tools, key = song.video_id;
    if (key !== this.key) {
      this.key = key;
      this.$(".spot").innerHTML = record(song);
      this.tools.trip.cover?.(cover(song));
      this.sound.setFeel({});
      if (song.id) this.tools.feel(song.id).then((feel) => { if (this.key === key) this.sound.setFeel(feel); }).catch(() => {});
      const image = new Image(), use = (loaded) => { if (this.key === key) this.visuals.setCover(loaded && image); };
      image.crossOrigin = "anonymous";
      image.onload = () => use(true); image.onerror = () => use(false);
      image.src = cover(song);
    }
    const words = String(html`<h1 class="song-title">${song.title}</h1><p class="artist">${song.artist}</p>
      ${song.id ? html`<div class="row">${stars(song, true)}${heart(song)}</div><div class="row extras"><button class="btn" data-act="open-song" data-song="${song.id}">Details</button><a class="btn" href="#mix/${song.id}">Songs like this</a></div>`
        : html`<p class="quiet">New to you. It joins your library once you've listened a little.</p>`}`);
    if (this.words !== words) { this.words = words; this.$(".words").innerHTML = words; }
    const next = this.tools.later(), list = next.length ? String(html`<h2>Up next</h2><ol>${next.map(({ song: s, i }) => html`<li><button data-act="phone-jump" data-i="${i}"><img class="thumb" alt="" loading="lazy" src="${cover(s)}"><span class="grow"><b class="cut">${s.title}</b><span class="cut">${s.artist}</span></span></button></li>`)}</ol>`) : "";
    if (this.list !== list) { this.list = list; this.$(".later").innerHTML = list; }
  }

  // Driving mode can be turned on before anything plays, so it offers a few big buttons.
  async nothing() {
    if (this.key === "nothing" || !this.still) return;
    this.key = "nothing";
    this.list = this.words = null;
    this.$(".spot").innerHTML = this.$(".later").innerHTML = "";
    const view = await this.tools.picks();
    if (this.key === "nothing") this.$(".words").innerHTML = view;
  }

  // ---------- the record ----------

  turn(seconds) {
    const now = this.tools.playing(), disc = this.disc;
    if (!now || !disc) return;
    if (!this.held) { // comes up to speed and slows down like a real platter
      this.speed = (this.speed || 0) + ((now.on ? 1 : 0) - (this.speed || 0)) * Math.min(1, seconds * 5);
      this.turned += this.speed * seconds / TURN * 360;
    }
    disc.style.transform = `rotate(${this.turned.toFixed(2)}deg)`;
    const arm = this.$(".arm"), part = now.total ? Math.min(1, (this.held ? this.held.at : now.at) / now.total) : 0;
    if (arm) arm.style.transform = `rotate(${now.on || this.held ? 6 + 15 * part : -17}deg)`;
  }
  angle(e) { const r = this.held.box; return Math.atan2(e.clientY - r.y - r.height / 2, e.clientX - r.x - r.width / 2) * 180 / Math.PI; }
  grab(e) {
    const spot = e.target.closest(".record"), now = this.tools.playing();
    if (!spot || !now || this.held || this.still || e.button) return;
    const box = spot.getBoundingClientRect();
    if (Math.hypot(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2) > box.width / 2) return;
    e.preventDefault();
    spot.setPointerCapture(e.pointerId);
    this.held = { box, pointer: e.pointerId, start: now.at, at: now.at, moved: 0, total: now.total, was: now.on };
    this.held.angle = this.angle(e);
    spot.classList.add("held");
    now.hold?.();
    this.sound.grab();
    spot.onpointermove = (m) => this.drag(m);
    spot.onpointerup = spot.onpointercancel = spot.onlostpointercapture = () => this.drop();
  }
  drag(e) {
    const { held } = this;
    if (!held || e.pointerId !== held.pointer) return;
    const angle = this.angle(e), step = ((angle - held.angle + 540) % 360) - 180;
    held.angle = angle;
    this.turned += step;
    held.moved += step / 360 * TURN;
    held.at = Math.max(0, Math.min(held.total ? held.total - 1 : Infinity, held.start + held.moved));
    this.sound.move(held.moved);
    this.tools.trip.stirUp?.(Math.abs(step));
  }
  drop() {
    const { held } = this, spot = this.$(".record");
    if (!held) return;
    this.held = null;
    spot.onpointermove = spot.onpointerup = spot.onpointercancel = spot.onlostpointercapture = null;
    spot.classList.remove("held");
    this.sound.letGo();
    this.speed = 0;
    this.tools.playing()?.release?.(Math.abs(held.moved) > 0.12 ? held.at : null);
  }

  wide() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
}
