// The player for this computer: the picture, a control bar that never hides, and what's up next.
// YouTube's own embedded player makes the sound. Everything you press is ours.
//
// Keys: Space or K play and pause, J and L skip 10 seconds, arrows left and right 5 seconds, M mute, N next, B back.
//       While the player itself is selected: arrows up and down for volume, F for fullscreen.

const STEPS = 1000;
const clock = (t) => {
  t = Math.max(0, Math.floor(Number.isFinite(t) ? t : 0));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

let youtube;
function loadYouTube() {
  youtube ||= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const script = document.createElement("script");
    const fail = () => { youtube = null; script.remove(); reject(new Error("Can't reach YouTube. Check your internet connection.")); };
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = fail;
    setTimeout(() => window.YT?.Player || fail(), 15000);
    document.head.append(script);
  });
  return youtube;
}

export class Deck {
  // tools: { html, icon, cover, stars, heart, phone, toast, saved, played, changed }
  constructor(box, tools) {
    Object.assign(this, { box, tools, queue: [], index: -1, mixOf: null, playing: false, wanted: false, dragging: false, heard: 0, logged: false, misses: 0, token: 0, turn: 0, failed: new Set() });
    this.swaps = tools.saved.get("swaps", {}); // songs YouTube refuses here, and the upload of each that does play
    this.volume = tools.saved.get("volume", 80);
    this.muted = false;
    const { html, icon } = tools;
    const button = (act, name, label, solid) => html`<button class="icon" data-deck="${act}" aria-label="${label}" title="${label}">${icon(name, solid)}</button>`;
    box.tabIndex = -1;
    box.innerHTML = html`<div class="screen"><div></div></div>
      <div class="bar">
        <input type="range" class="seek" min="0" max="${STEPS}" step="any" value="0" aria-label="Seek">
        <div class="playing"></div>
        <div class="main-row">${button("previous", "previous", "Previous (B)", true)}${button("back10", "back10", "Back 10 seconds (J)")}
          <button class="toggle" data-deck="toggle">${icon("play", true)}</button>
          ${button("forward10", "forward10", "Forward 10 seconds (L)")}${button("next", "next", "Next (N)", true)}</div>
        <div class="keys-row"><span class="time"></span>
          ${button("mute", "sound", "Mute (M)")}<input type="range" class="volume" min="0" max="100" step="1" aria-label="Volume">
          <span class="move"></span>${button("full", "full", "Video fullscreen (F)")}${button("close", "x", "Close player")}</div>
      </div>
      <div class="upnext"></div>`;
    this.$ = (s) => box.querySelector(s);
    this.seek = this.$(".seek");
    this.slider = this.$(".volume");
    this.showVolume();

    box.addEventListener("click", (e) => {
      const el = e.target.closest("[data-deck]");
      if (el) this[el.dataset.deck](el);
    });
    this.seek.addEventListener("input", () => {
      this.dragging = true;
      this.paint(this.seek.value / STEPS * this.duration(), this.duration());
      this.go(this.seek.value / STEPS * this.duration(), false);
    });
    this.seek.addEventListener("change", () => { this.dragging = false; this.go(this.seek.value / STEPS * this.duration()); });
    this.slider.addEventListener("input", () => this.setVolume(Number(this.slider.value)));
    document.addEventListener("fullscreenchange", () => {
      const full = document.fullscreenElement === box, el = this.$("[data-deck=full]"), label = `${full ? "Exit fullscreen" : "Video fullscreen"} (F)`;
      el.innerHTML = icon(full ? "unfull" : "full");
      el.title = label;
      el.setAttribute("aria-label", label);
    });
    // Clicking the picture hands the keyboard to YouTube. Take it back so the keys keep working.
    addEventListener("blur", () => setTimeout(() => { if (box.contains(document.activeElement) && document.activeElement.tagName === "IFRAME") box.focus({ preventScroll: true }); }, 60));
    document.addEventListener("keydown", (e) => this.key(e));
    setInterval(() => this.tick(), 500);
  }

  get song() { return this.queue[this.index] || null; }
  duration() { return this.player?.getDuration?.() || this.song?.duration || 0; }
  position() { return this.player?.getCurrentTime?.() || 0; }
  // YouTube only reports its place a few times a second. This fills in between, for things that move with the music.
  smooth() {
    const said = this.position(), now = performance.now() / 1000;
    if (said !== this.said?.at || !this.playing) this.said = { at: said, time: now };
    return this.said.at + (this.playing ? Math.min(1, now - this.said.time) : 0);
  }
  // A hand on the record: silent until it lets go, then on from wherever it was left.
  hold() { this.holding = true; if (!this.muted) this.player?.mute?.(); }
  release(at) {
    this.holding = false;
    if (at !== null) this.go(at);
    if (!this.muted) this.player?.unMute?.();
  }

  // ---------- the queue ----------

  // Starts a list. mixOf is the song a mix grew from, so the player can link to why these were picked.
  async load(songs, { start = 0, at = 0, mixOf = null } = {}) {
    this.queue = songs.filter((s) => s.video_id);
    this.index = Math.max(0, this.queue.findIndex((s) => s === songs[start]));
    this.mixOf = mixOf;
    this.misses = 0;
    this.token++;
    if (!this.queue.length) return this.close();
    this.box.hidden = false;
    await this.start(at);
    return this.token;
  }
  // Adds songs to the end, unless something else has been started since.
  extend(songs, token) {
    if (token !== this.token) return;
    const there = new Set(this.queue.map((s) => s.video_id));
    this.queue.push(...songs.filter((s) => s.video_id && !there.has(s.video_id)));
    this.draw();
    if (this.ended) this.next();
  }
  jump(el) { this.index = Number(el.dataset.i); this.start(); }
  next() {
    if (this.index < this.queue.length - 1) { this.index++; return this.start(); }
    this.ended = true;
    this.wanted = this.playing = false;
    this.show();
  }
  previous(past = false) {
    if (past !== true && (this.position() > 4 || this.index === 0)) return this.go(0);
    this.index--;
    const started = this.start();
    this.backing = true; // so a song that won't play is passed over backwards, not bounced off
    return started;
  }

  source(song) { return this.swaps[song.video_id] || song.video_id; }

  async start(at = 0) {
    const song = this.song, id = this.source(song);
    this.turn++;
    Object.assign(this, { backing: false, trying: id, others: null, ended: false, wanted: true, heard: 0, logged: false, last: null, began: performance.now() });
    this.draw();
    this.paint(at, song.duration || 0);
    try {
      const YT = await loadYouTube();
      if (this.song !== song) return;
      if (this.player) { await this.ready; if (this.song === song) this.player.loadVideoById({ videoId: id, startSeconds: at }); return; }
      this.ready = new Promise((resolve) => {
        this.player = new YT.Player(this.$(".screen > div"), {
          width: "100%", height: "100%", videoId: id,
          playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, playsinline: 1, rel: 0, start: Math.floor(at) },
          events: {
            onReady: () => { this.player.setVolume(this.volume); resolve(); if (this.song && this.trying !== id) this.player.loadVideoById(this.trying); else if (this.wanted) this.player.playVideo(); },
            onStateChange: ({ data }) => this.state(data),
            onError: () => this.refused(),
          },
        });
      });
      await this.ready;
    } catch (error) { this.wanted = false; this.show(); this.tools.toast(error.message); }
  }
  state(code) {
    if (code === 1) {
      this.playing = this.wanted = true;
      this.misses = 0;
      const song = this.song;
      if (song && this.trying !== this.source(song)) { this.swaps[song.video_id] = this.trying; this.tools.saved.set("swaps", this.swaps); }
    }
    if (code === 2) { // clicking the picture pauses too, but YouTube also says this in passing while it changes songs
      this.playing = false;
      if (performance.now() - this.began > 1500) this.wanted = false;
    }
    if (code === 5) this.playing = false;
    if (code === 0) return this.next();
    this.show();
  }
  // Some owners don't let a video play outside YouTube. Another upload of the same song usually does, so try those first.
  async refused() {
    const song = this.song, turn = this.turn;
    if (!song) return;
    this.others ||= this.tools.alternates(song);
    const others = await this.others;
    if (turn !== this.turn) return;
    const next = [song.video_id, ...others].find((v) => !this.failed.has(v) && v !== this.trying);
    this.failed.add(this.trying);
    if (this.swaps[song.video_id] === this.trying) delete this.swaps[song.video_id];
    if (next) { this.trying = next; this.began = performance.now(); return this.player.loadVideoById(next); }
    const open = () => window.open(`https://www.youtube.com/watch?v=${song.video_id}`, "_blank", "noopener");
    if (++this.misses < 4) { this.tools.toast(`YouTube won't play ${song.title} outside its site`, open, "Open on YouTube"); return this.backing && this.index > 0 ? this.previous(true) : this.next(); }
    this.wanted = this.playing = false;
    this.show();
    this.tools.toast(/^[\d.]+$|^\[/.test(location.hostname) ? "YouTube refuses most songs when Groovemelt is opened by a number. Open it by the computer's name instead."
      : "YouTube has refused several songs in a row. An ad blocker can cause this, so try turning it off for this page.", open, "Open on YouTube");
  }

  // ---------- controls ----------

  toggle() {
    if (!this.song) return;
    if (this.ended || !this.player) { if (this.ended) this.index = 0; return this.start(); }
    if (this.playing || this.wanted) this.pause(); else { this.wanted = true; this.player.playVideo?.(); this.show(); }
  }
  pause() { this.wanted = this.playing = false; this.player?.pauseVideo?.(); this.show(); }
  go(seconds, settle = true) {
    const at = Math.max(0, Math.min(this.duration() || Infinity, seconds));
    this.player?.seekTo?.(at, settle);
    this.last = null;
    if (settle) this.paint(at, this.duration());
  }
  back10() { this.go(this.position() - 10); }
  forward10() { this.go(this.position() + 10); }
  setVolume(value) {
    this.volume = Math.max(0, Math.min(100, Math.round(value)));
    this.muted = this.volume === 0;
    this.player?.unMute?.();
    this.player?.setVolume?.(this.volume);
    this.tools.saved.set("volume", this.volume || 40);
    this.showVolume();
  }
  mute() {
    if (this.muted && this.volume === 0) return this.setVolume(40);
    this.muted = !this.muted;
    this.player?.[this.muted ? "mute" : "unMute"]?.();
    this.showVolume();
  }
  full() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else this.box.requestFullscreen?.().catch(() => {});
  }
  close() {
    if (document.fullscreenElement) this.full();
    this.token++;
    this.player?.stopVideo?.();
    Object.assign(this, { queue: [], index: -1, playing: false, wanted: false });
    this.box.hidden = true;
    this.tools.changed();
  }
  key(e) {
    if (!this.song || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    const el = e.target, mine = this.box.contains(el), name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (/^(SELECT|TEXTAREA)$/.test(el.tagName) || (el.tagName === "INPUT" && !/^(range|checkbox)$/.test(el.type))) return;
    if (name === " " && /^(BUTTON|A|SUMMARY|INPUT)$/.test(el.tagName)) return; // let it press what's selected
    const loose = mine || el === document.body;
    const act = {
      " ": () => this.toggle(), k: () => this.toggle(), j: () => this.back10(), l: () => this.forward10(), m: () => this.mute(),
      n: () => this.next(), b: () => this.previous(),
      ArrowLeft: loose && el !== this.slider && (() => this.go(this.position() - 5)), ArrowRight: loose && el !== this.slider && (() => this.go(this.position() + 5)),
      ArrowUp: mine && el !== this.slider && (() => this.setVolume(this.volume + 5)), ArrowDown: mine && el !== this.slider && (() => this.setVolume(this.volume - 5)),
      f: mine && !e.repeat && (() => this.full()),
    }[name];
    if (!act) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    act();
  }

  // ---------- keeping the screen in step ----------

  tick() {
    if (!this.song || !this.player?.getCurrentTime) return;
    const at = this.position(), total = this.duration();
    if (!this.dragging) this.paint(at, total);
    // A song counts as played after 30 seconds of listening, or half of a shorter one. Skipping ahead doesn't count.
    // Compared with the real clock, because a minimized window checks less often.
    const time = performance.now() / 1000;
    if (this.playing && !this.holding && this.last && at > this.last.at && at - this.last.at < time - this.last.time + 1.5) this.heard += at - this.last.at;
    this.last = this.playing ? { at, time } : null;
    if (!this.logged && total && this.heard >= Math.min(30, total / 2)) { this.logged = true; this.tools.played(this.song, at, total); }
  }
  paint(at, total) {
    const part = total ? Math.min(1, at / total) : 0;
    if (!this.dragging) this.seek.value = part * STEPS;
    this.seek.style.setProperty("--played", `${part * 100}%`);
    this.seek.style.setProperty("--loaded", `${Math.max(part, this.player?.getVideoLoadedFraction?.() || 0) * 100}%`);
    this.seek.setAttribute("aria-valuetext", `${clock(at)} of ${clock(total)}`);
    this.$(".time").textContent = `${clock(at)} / ${clock(total)}`;
  }
  showVolume() {
    const silent = this.muted || this.volume === 0, el = this.$("[data-deck=mute]"), label = `${silent ? "Unmute" : "Mute"} (M)`;
    this.slider.value = silent ? 0 : this.volume;
    this.slider.style.setProperty("--played", `${this.slider.value}%`);
    el.innerHTML = this.tools.icon(silent ? "silent" : "sound");
    el.title = label;
    el.setAttribute("aria-label", label);
  }
  show() {
    const on = this.playing || this.wanted, el = this.$("[data-deck=toggle]"), label = `${on ? "Pause" : "Play"} (K)`;
    el.innerHTML = this.tools.icon(on ? "pause" : "play", true);
    el.title = label;
    el.setAttribute("aria-label", label);
    this.tools.changed();
  }
  // Draws the song and the queue. The picture is left alone, because moving it would restart the song.
  draw() {
    const { html, cover, heart, phone } = this.tools, song = this.song;
    if (!song) return;
    this.$(".playing").innerHTML = html`<button class="open" data-act="open-now" aria-label="Show ${song.title}"><img class="thumb" alt="" src="${cover(song)}"><span class="grow"><b class="cut">${song.title}</b><span class="cut">${song.artist}</span></span></button>${song.id && heart(song)}`;
    this.$(".move").innerHTML = html`${phone("deck-to-phone", "", "Move to")}`;
    const later = this.queue.slice(this.index + 1);
    this.$(".upnext").innerHTML = html`<div class="uphead"><h2>${later.length ? "Up next" : "Last song"}</h2>${this.mixOf && html`<a href="#mix/${this.mixOf}">Why these</a>`}</div>
      <ol>${later.slice(0, 60).map((s, n) => html`<li><button data-deck="jump" data-i="${this.index + 1 + n}"><img class="thumb" alt="" loading="lazy" src="${cover(s)}"><span class="grow"><b class="cut">${s.title}</b><span class="cut">${s.artist}</span></span></button></li>`)}</ol>`;
    this.show();
  }
}
