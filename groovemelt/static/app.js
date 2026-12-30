import { Deck } from "./deck.js";
import { Drip } from "./drip.js";
import { Stage } from "./stage.js";
import { Trip } from "./trip.js";
import { Timeline, group, longDate, rangeText, toIso, toNumber } from "./timeline.js";

// ---------- small helpers ----------
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escape = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// html`...` escapes every value unless it was itself made with html`...`.
class Safe { constructor(text) { this.text = text; } toString() { return this.text; } }
const show = (v) => v instanceof Safe ? v.text : Array.isArray(v) ? v.map(show).join("") : v === null || v === undefined || v === false ? "" : escape(v);
const html = (parts, ...values) => new Safe(parts.reduce((out, part, i) => out + show(values[i - 1]) + part));

async function api(path, { method = "GET", body, form } = {}) {
  let response;
  try {
    response = await fetch(`api/${path}`, {
      method, body: form || (body === undefined ? undefined : JSON.stringify(body)),
      headers: form || body === undefined ? {} : { "Content-Type": "application/json" },
      redirect: "manual",
    });
  } catch { throw new Error("Can't reach the Groovemelt server. Check that it's running and you're on the same network."); }
  // Our own server never redirects, so this is Cloudflare asking for a new sign-in. Reloading shows its page.
  if (response.type === "opaqueredirect") { location.reload(); throw new Error("Signing in again."); }
  if (response.status === 413) throw new Error("That file is too big to upload over the internet. Import it at home, using the server's own address.");
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && path !== "login") { start(); throw new Error("Sign in again."); }
  if (!response.ok) throw new Error(data.error || "The server couldn't do that.");
  return data;
}

const saved = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } },
};
const plural = (n, one, many = `${one}s`) => `${Number(n).toLocaleString()} ${n === 1 ? one : many}`;
const day = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const when = (iso) => new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const length = (seconds) => seconds >= 3600 ? `${Math.floor(seconds / 3600)} hr ${Math.round((seconds % 3600) / 60)} min` : `${Math.max(1, Math.round(seconds / 60))} min`;
const android = /Android/i.test(navigator.userAgent) && !window.groovemeltDemo; // the demo always plays in the page

const PATHS = {
  home: '<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01"/>',
  rate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',
  library: '<path d="M4 5v14M9 5v14M14 5.5l5 13"/>',
  playlists: '<path d="M4 6h16M4 12h10M4 18h7"/><path d="M17 12v7m3.5-3.500h-7"/>',
  stats: '<path d="M5 20v-7M12 20V4M19 20v-11"/>',
  setup: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  star: '<path d="M12 2.600l2.900 6 6.500.900-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.900z"/>',
  heart: '<path d="M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.400c0 6.200-8.500 11.200-8.500 11.200z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  next: '<path d="M6 5l9 7-9 7zM18.500 5v14"/>', previous: '<path d="M18 5l-9 7 9 7zM5.500 5v14"/>',
  discover: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  drive: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M3.500 10.500l6 .800M20.500 10.500l-6 .800M12 14.500V21"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', forward: '<path d="M9 5l7 7-7 7"/>',
  trash: '<path d="M4 7h16M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10 11v5M14 11v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  phone: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>', computer: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', silent: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', unfull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
  back10: '<path d="M4.500 13a7.500 7.500 0 1 0 2.500-5.600L4.500 9.500M4.500 5v4.500H9"/><text x="12" y="16" text-anchor="middle" font-size="7.500" font-weight="800" fill="currentColor" stroke="none">10</text>',
  forward10: '<path d="M19.500 13a7.500 7.500 0 1 1-2.500-5.600l2.500 2.100M19.500 5v4.500H15"/><text x="12" y="16" text-anchor="middle" font-size="7.500" font-weight="800" fill="currentColor" stroke="none">10</text>',
};
const icon = (name, solid) => new Safe(`<svg class="i ${solid ? "solid" : ""}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`);
const cover = (s) => s.thumb || (s.video_id ? `https://i.ytimg.com/vi/${s.video_id}/mqdefault.jpg` : "icon.svg");
document.addEventListener("error", (e) => { if (e.target.tagName === "IMG" && !e.target.src.endsWith("icon.svg")) e.target.src = "icon.svg"; }, true);

const stars = (song, big) => html`<span class="stars ${big ? "big" : ""}" role="group" aria-label="Rating" data-song="${song.id}">${[1, 2, 3, 4, 5].map((n) =>
  html`<button class="${n <= song.rating ? "on" : ""}" data-act="star" data-n="${n}" aria-label="${plural(n, "star")}" aria-pressed="${n === song.rating}">${icon("star")}</button>`)}</span>`;
const heart = (song) => html`<button class="icon ${song.favorite ? "on" : ""}" data-act="favorite" data-song="${song.id}" aria-label="Favorite" aria-pressed="${!!song.favorite}">${icon("heart", song.favorite)}</button>`;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
// Fills the background with the glow of a cover. Two layers, so one can fade into the next.
// The liquid light show takes over wherever the browser can draw it.
const trip = new Trip($("#aura"), saved.get("trip", "trippy"));
if (!trip.on) document.documentElement.dataset.trip = saved.get("trip", "trippy");
const drip = new Drip(calm);
drip.set();
calm.addEventListener("change", () => drip.set());
let auraUrl = null;
function aura(url) {
  if (url && trip.on) return trip.cover(url);
  if (!url || url === auraUrl) return;
  auraUrl = url;
  const image = new Image();
  image.alt = "";
  image.onload = () => {
    if (auraUrl !== url) return;
    const box = $("#aura"), old = [...box.children];
    box.append(image);
    requestAnimationFrame(() => requestAnimationFrame(() => image.classList.add("in")));
    setTimeout(() => old.forEach((el) => el.remove()), 1200);
  };
  image.src = url;
}

// Our own small pop-ups. ask() gives the typed text and sure() gives true; both give null when cancelled.
function popUp(content) {
  const box = $("#ask");
  box.returnValue = "";
  box.innerHTML = content;
  box.showModal();
  $("input", box)?.select();
  return new Promise((resolve) => { box.onclose = () => resolve(box.returnValue === "ok" ? $("input", box)?.value.trim() ?? true : null); });
}
const popButtons = (label, danger) => html`<div class="row end"><button type="button" class="btn" data-act="cancel-ask">Cancel</button><button class="btn ${danger ? "destroy" : "main"}" value="ok">${label}</button></div>`;
const ask = (question, value = "", label = "Save") => popUp(html`<form method="dialog" class="sheet"><label class="field"><span class="question">${question}</span><input type="text" value="${value}" required maxlength="120"></label>${popButtons(label)}</form>`);
const sure = (question, detail, label, danger = true) => popUp(html`<form method="dialog" class="sheet"><h2>${question}</h2><p>${detail}</p>${popButtons(label, danger)}</form>`);

let toastTimer;
function toast(text, undo, label = "Undo") {
  const box = $("#toast");
  box.innerHTML = html`<span>${text}</span>${undo && html`<button>${label}</button>`}`;
  box.classList.add("show");
  if (undo) $("button", box).onclick = () => { box.classList.remove("show"); undo(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), undo ? 6000 : 4200);
}

// ---------- state ----------
let info = null;                      // counts, scenarios, genres, devices
const known = new Map();              // songs on screen, by id
const keep = (songs) => { songs.forEach((s) => known.set(s.id, s)); return songs; };
let device = saved.get("device", null);
let now = null;
const refresh = async () => {
  info = await api("overview");
  if (!info.devices.some((d) => d.id === device)) device = info.devices[0]?.id ?? null;
  return info;
};
const tagName = (id) => info.tags.find((t) => t.id === id)?.name;

async function change(ids, edit) {
  const { song } = await api("songs", { method: "PATCH", body: { ids, change: edit } });
  if (song) { known.set(song.id, song); redrawSong(song); }
  return song;
}
// Updates every place a song's stars or heart appear, without redrawing the page.
function redrawSong(song) {
  for (const el of $$(`.stars[data-song="${song.id}"]`)) el.outerHTML = stars(song, el.classList.contains("big"));
  for (const el of $$(`button[data-act=favorite][data-song="${song.id}"]`)) el.outerHTML = heart(song);
  for (const el of $$(`.score[data-song="${song.id}"]`)) el.outerHTML = score(song);
  if (now?.library_song?.id === song.id) now.library_song = song;
  deck?.queue.forEach((s, i) => { if (s.id === song.id) deck.queue[i] = song; });
}
function popStars(id, count) {
  const last = $$(`.stars.big[data-song="${id}"] button`)[count - 1]?.getBoundingClientRect();
  if (last) trip.ripple(last.x + last.width / 2, last.y + last.height / 2, count / 4);
  if (calm.matches) return;
  for (const el of $$(`.stars.big[data-song="${id}"]`)) $$("button", el).slice(0, count).forEach((star, i) => star.animate(
    [{ transform: "scale(.5)" }, { transform: "scale(1.28) rotate(8deg)", offset: 0.55 }, { transform: "scale(1)" }], { duration: 340, delay: i * 45, easing: "ease-out", fill: "backwards" }));
}
const score = (s) => html`<span class="score" data-song="${s.id}" aria-label="${s.rating ? plural(s.rating, "star") : "Not rated"}">${s.rating ? html`${s.rating}${icon("star")}` : ""}</span>`;

// Deletes songs and returns a function that puts them back.
async function deleteSongs(ids) {
  const { deleted } = await api("songs/delete", { method: "POST", body: { ids } });
  return () => api("deleted/restore", { method: "POST", body: { songs: deleted } });
}

// ---------- playing ----------
const metrolistLink = (video) => `intent://music.youtube.com/watch?v=${video}#Intent;scheme=https;package=com.metrolist.music;end`;

const connected = () => !!device && !!now && !now.error;
const deviceName = () => info?.devices.find((d) => d.id === device)?.name || "your phone";

// On a computer, Play plays here and the round phone button sends it to Metrolist. On Android, Play is Metrolist,
// unless you've chosen Groovemelt under Setup, or for now because Metrolist couldn't be reached.
let deck = null, hereForNow = false;
const target = (el) => el?.dataset.to || (android && !hereForNow && saved.get("playOn", "metrolist") !== "here" ? "phone" : "here");
const phone = (act, data = "", verb = "Play on") => !android && html`<button class="to-phone" data-act="${act}" data-to="phone" ${new Safe(data)} aria-label="${verb} ${deviceName()}" title="${verb} ${deviceName()}">${icon("phone")}</button>`;
let onPhone = saved.get("onPhone", []); // what was last sent to the phone from here, so it can be brought back

// Plays a list as it is. Playing a single song goes through playMix instead.
async function play(songs, { to = target(), start = 0 } = {}) {
  if (!songs.slice(start).some((s) => s.video_id)) return toast("These songs have no YouTube Music version to play.");
  if (to === "here") { openNow(); return void await deck.load(songs, { start: songs.indexOf(songs.slice(start).find((s) => s.video_id)) }); }
  const rest = songs.slice(start).filter((s) => s.video_id).slice(0, 500);
  await send(rest, { text: rest.length === 1 ? "Playing" : `Playing ${plural(rest.length, "song")}` });
}
// Makes sure Metrolist can be controlled. If it can't, offers the two things that work anyway.
async function reachPhone(playHere, song) {
  if (device) await poll(); // it may have come back since the last look
  if (connected()) return true;
  if (!android) { toast(device ? "Open Metrolist on your phone first, with its Remote API on." : "Connect Metrolist under Setup first."); return false; }
  // Opening a song by its link is the one thing Metrolist always accepts, from anywhere.
  await popUp(html`<form method="dialog" class="sheet"><h2>${device ? "Can't reach Metrolist" : "Where should it play?"}</h2>
      <p>${device ? "Metrolist has to be open, and your phone on your home Wi-Fi, before Groovemelt can control it." : "Groovemelt can control Metrolist once you connect it, which takes a few minutes."}</p>
      <div class="stack choices"><button class="btn main" value="here">Play it here</button><p class="quiet">Works anywhere, as long as Groovemelt stays on the screen.</p>
      <button class="btn" value="open">Open this song in Metrolist</button><p class="quiet">Works anywhere, and keeps playing with the screen off.</p>
      ${!device && html`<button class="btn" value="setup">Connect Metrolist</button>`}<button class="btn" value="">Cancel</button></div></form>`);
  const choice = $("#ask").returnValue;
  if (choice === "here") { hereForNow = true; await playHere(); }
  else if (choice === "open") location.href = metrolistLink(song.video_id);
  else if (choice === "setup") location.hash = "setup/metrolist";
  return false;
}
// Sends songs to Metrolist.
async function send(songs, { text = "Playing", said, more, label } = {}) {
  const only = () => { location.href = metrolistLink(songs[0].video_id); };
  if (!connected() && !(await reachPhone(() => play(songs, { to: "here" }), songs[0]))) return;
  try {
    await api(`devices/${device}/play`, { method: "POST", body: { videos: songs.map((s) => s.video_id), shuffle: false } });
    onPhone = songs.slice(0, 100).map(({ id, video_id, title, artist, thumb }) => ({ id, video_id, title, artist, thumb }));
    saved.set("onPhone", onPhone);
    deck?.pause();
    toast(said || `${text} on ${deviceName()}`, more, label);
    setTimeout(async () => { await poll(); if (android && now?.song) openNow(); }, 900);
  } catch (error) {
    if (android && songs.length === 1) only(); else toast(error.message, android && only, "Open in Metrolist");
  }
}

// ---------- mixes ----------
let mix = null;
const buildMix = async (id) => {
  mix = await api("mix", { method: "POST", body: { song_id: id } });
  keep([mix.seed, ...mix.items.filter((i) => !i.new).map((i) => i.song)]);
  return mix;
};
// Playing a song keeps going with songs like it.
async function playMix(song, to = target()) {
  if (!song?.video_id) return toast("This song has no YouTube Music version to play.");
  if (to === "here") openNow();
  if (to === "here") { // start it straight away, and add the rest when it's ready
    const [token, made] = await Promise.all([deck.load([song], { mixOf: song.id }), buildMix(song.id).catch((error) => console.warn(error.message))]);
    if (made) deck.extend(made.items.map((i) => i.song), token);
    return;
  }
  if (!connected() && !(await reachPhone(() => playMix(song, "here"), song))) return;
  toast(`Finding songs like ${song.title}`);
  try { await buildMix(song.id); } catch (error) { console.warn(error.message); return send([song], { text: `Playing ${song.title}` }); }
  await startMix("phone");
}
async function startMix(to = target()) {
  const songs = [mix.seed, ...mix.items.map((i) => i.song)];
  if (to === "here") { openNow(); return void await deck.load(songs, { mixOf: mix.seed.id }); }
  await send(songs, {
    text: `${mix.seed.title}, then ${plural(mix.items.length, "song")} like it`,
    more: page() === "mix" ? undefined : () => { location.hash = `mix/${mix.seed.id}`; }, label: "See why",
  });
}

const SIGNALS = {
  artists: ["Artists", "The same artist, artists Deezer calls related, or artists from the same circle."],
  genre: ["Genre", "Genres in common. A rarer one like reggae counts for more than pop."],
  sound: ["Sound", "Tempo, tone, bass, brightness and punch, measured from a 30-second clip."],
  subject: ["Subject", "What the lyrics are about, like getting high, heartbreak or the beach."],
  together: ["Your habits", "How often you've played the two in one sitting."],
  radio: ["YouTube Music", "Whether its own radio for this song plays it, or plays that artist."],
};
const meter = (parts) => html`<span class="meter" title="${Object.entries(SIGNALS).map(([k, [name]]) => `${name}: ${parts[k] === null ? "unknown" : `${Math.round(parts[k] * 100)}%`}`).join("\n")}" role="img" aria-label="${Object.entries(SIGNALS).filter(([k]) => parts[k] !== null).map(([k, [name]]) => `${name} ${Math.round(parts[k] * 100)}%`).join(", ")}">${Object.keys(SIGNALS).map((k) => html`<i class="${parts[k] === null ? "unknown" : ""}" style="height:${parts[k] === null ? 12 : Math.max(8, parts[k] * 100).toFixed(0)}%"></i>`)}</span>`;

async function mixPage(id) {
  if (mix?.seed.id !== id) {
    draw(html`<div class="top"><h1>Finding similar songs</h1></div><p class="quiet">This takes a few seconds the first time.</p>`);
    await buildMix(id);
    if (page() !== "mix") return;
  }
  const { seed, items, weights, listening: l } = mix;
  const row = (item) => {
    const s = item.new ? item.song : known.get(item.song.id) || item.song;
    const text = html`<b class="cut">${s.title}</b><span class="cut">${s.artist}</span>`;
    return html`<li><img class="thumb" loading="lazy" alt="" src="${cover(s)}">
      ${item.new ? html`<div class="open">${text}</div>` : html`<button class="open" data-act="open-song" data-song="${s.id}">${text}</button>`}
      <span class="why ${item.new ? "new" : ""}">${item.why.join(". ")}</span>${item.new ? html`<span class="meter"></span>` : meter(item.parts)}</li>`;
  };
  draw(html`<header class="hero mixhero"><button class="sleeve" data-act="open-song" data-song="${seed.id}" aria-label="Open ${seed.title}"><img alt="" src="${cover(seed)}"><span class="peek">${vinyl(LANES)}</span></button><div>
      <p class="quiet">Songs like</p><h1>${seed.title}</h1><p class="quiet">${seed.artist}</p>
      <div class="row"><button class="btn main" data-act="start-mix">${icon("play", true)}Play</button>${phone("start-mix")}<button class="btn" data-act="new-mix">New mix</button><button class="btn" data-act="save-mix">Save as playlist</button></div>
      <label class="check"><input type="checkbox" data-change="discovery" ${info.discovery ? new Safe("checked") : ""}> Music Discovery: mix in songs I don't have</label></div></header>
    ${l.studied < l.songs && html`<p class="status" style="margin-bottom:20px">Groovemelt has got to know ${l.studied.toLocaleString()} of your ${plural(l.songs, "song")} so far. Mixes keep improving as it works through the rest.</p>`}
    ${items.length ? html`<ul class="songs mixlist">${items.map(row)}</ul>` : html`<p class="empty">Nothing similar turned up yet. Import more music, or try again once Groovemelt has listened to more of your library.</p>`}
    <h2 class="group">How it chooses</h2>
    <div class="how"><div class="ranks">${Object.entries(SIGNALS).map(([k, [name, text]]) => html`<div><span class="grow"><b>${name}</b><span class="track"><i style="width:${(weights[k] / Math.max(...Object.values(weights)) * 100).toFixed(0)}%"></i></span><span class="quiet">${text}</span></span><span class="amount">${k === "together" || k === "radio" ? "up to +" : ""}${Math.round(weights[k] * 100)}%</span></div>`)}</div>
      <ol><li>Every song you own is scored against this one on the first four signals. A signal it knows nothing about counts as a weak match.</li>
        <li>A song needs a real tie to get in: a related artist, a genre plus a similar sound, YouTube Music's radio, or your own habit of playing the two together. Lyrics alone are never enough.</li>
        <li>Your habits and YouTube Music's radio add a bonus on top.</li>
        <li>Your taste adjusts the score. 4 and 5 stars, favorites and shared scenarios go up. 2 stars and songs you just heard go down. 1 star never plays.</li>
        <li>The queue is built one song at a time: 75% how well a song fits this one, 25% how well it follows the song before, plus a little chance so no two mixes match.</li>
        <li>No artist comes up more than 3 times, or twice within 4 songs. Every fourth song is one you don't have, and more once your own similar songs run out. Songs that score too low are left out, so some mixes are shorter.</li></ol></div>`);
  aura(cover(seed));
}

async function poll({ patient = false } = {}) {
  if (!device || document.hidden || !$("#player")) return;
  if (patient && now?.error && performance.now() - now.at < 30000) return; // it's off, so there's no hurry
  const ask = (id) => api(`devices/${id}/now`).catch((error) => ({ error: error.message }));
  const wasOn = !!now && !now.error, before = device;
  let state = await ask(device);
  for (const other of info?.devices || []) { // if this one is off, use another that's on
    if (!state.error) break;
    if (other.id === before) continue;
    const answer = await ask(other.id);
    if (!answer.error) { state = answer; device = other.id; }
  }
  now = state;
  now.at = performance.now();
  drawPlayer();
  // Being off is normal and stays quiet. Only coming online is worth a word.
  if (!now.error && (!wasOn || device !== before)) toast(`Metrolist connected on ${info.devices.find((d) => d.id === device)?.name}`);
}
// Moves the progress line along between checks.
function tickPlayer() {
  const line = $("#player .progress i");
  if (!line || !now?.song) return;
  const total = now.duration_seconds || now.song.duration_seconds || 0;
  const at = Math.min(total, (now.position_seconds || 0) + (now.is_playing ? (performance.now() - now.at) / 1000 : 0));
  line.style.transform = `scaleX(${total ? at / total : 0})`;
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  $("#player .clock").textContent = total ? `${clock(at)} / ${clock(total)}` : "";
}
setInterval(tickPlayer, 500);
setInterval(() => poll({ patient: true }), 5000);
document.addEventListener("visibilitychange", () => poll());

function drawPlayer() {
  const bar = $("#player");
  if (!bar) return;
  // One player at a time: this computer's, unless it's paused and the phone is the one playing.
  const mineIsOn = !!deck?.song && (deck.playing || deck.wanted || !now?.is_playing);
  const active = !mineIsOn && !!device && !!now && !now.error && (!!now.song || info?.devices.length > 1);
  if (deck) $("#deck").classList.toggle("aside", !mineIsOn);
  bar.hidden = !active;
  if (active) {
    const song = now.song, mine = now.library_song;
    const picker = info.devices.length > 1 && html`<select aria-label="Play on" data-change="device">${info.devices.map((d) => html`<option value="${d.id}" ${d.id === device ? new Safe("selected") : ""}>${d.name}</option>`)}</select>`;
    const view = String(!song ? html`<p class="grow quiet">Nothing is playing on ${info.devices.find((d) => d.id === device)?.name}.</p>${picker}` : html`
      <img class="thumb" alt="" src="${cover(mine || song)}">
      <button class="open" data-act="open-now"><b class="cut">${song.title}</b><span class="cut">${song.artists}</span></button>
      ${mine ? html`${stars(mine)}${heart(mine)}` : html`<button class="icon" data-act="adopt" aria-label="Add to library">${icon("plus")}</button>`}
      <span class="clock"></span><div class="buttons">
        <button class="icon" data-act="control" data-do="previous" aria-label="Previous">${icon("previous", true)}</button>
        <button class="icon toggle" data-act="control" data-do="toggle" aria-label="${now.is_playing ? "Pause" : "Play"}">${icon(now.is_playing ? "pause" : "play", true)}</button>
        <button class="icon" data-act="control" data-do="next" aria-label="Next">${icon("next", true)}</button>
      </div>${!android && html`<button class="to-phone here" data-act="to-here" aria-label="Move to this computer" title="Move to this computer">${icon("computer")}</button>`}${picker}<div class="progress"><i></i></div>`);
    if (bar.dataset.view !== view) { bar.innerHTML = view; bar.dataset.view = view; }
  }
  tickPlayer();
  document.documentElement.classList.toggle("phone-on", !!deck && connected());
  document.documentElement.style.setProperty("--bar", active ? `${bar.offsetHeight}px` : mineIsOn ? `${$("#deck .bar").offsetHeight}px` : "0px");
  document.body.classList.toggle("deck-on", mineIsOn);
  stage?.update();
  drawHero();
  const here = deck?.song, showing = here || now?.library_song;
  if (showing && ["home", "library", "playlists", "setup"].includes(page())) aura(cover(showing));
  trip.playing?.(!!(deck?.playing || now?.is_playing));
  $("main .record")?.classList.toggle("spin", !!rating.song && ((deck?.playing && here?.id === rating.song.id) || !!(now?.is_playing && now.library_song?.id === rating.song.id)));
}

// ---------- now playing ----------
let stage = null, before = "";
const openNow = () => { if (page() !== "now") location.hash = "now"; };
// What's on, wherever it's playing.
function playing() {
  if (deck?.song && !$("#deck").classList.contains("aside")) return { song: deck.song, on: deck.playing, at: deck.smooth(), total: deck.duration(), hold: () => deck.hold(), release: (at) => deck.release(at) };
  if (!now?.song || now.error) return null;
  const total = now.duration_seconds || now.song.duration_seconds || 0;
  return { song: now.library_song || { video_id: now.song.video_id, title: now.song.title, artist: now.song.artists, thumb: now.song.thumb }, on: !!now.is_playing, total,
    at: Math.min(total || Infinity, (now.position_seconds || 0) + (now.is_playing ? (performance.now() - now.at) / 1000 : 0)), release: seekPhone };
}
// Metrolist 14.2.1 can't jump to a spot, but the version after it can. Until then a scratch there is only for fun.
let canSeek = true;
async function seekPhone(at) {
  if (at === null || !canSeek) return;
  const state = await api(`devices/${device}/seek`, { method: "POST", body: { position: at } }).catch(() => null);
  if (state?.unsupported) canSeek = false;
  else if (state) { now = state; now.at = performance.now(); drawPlayer(); }
}
// What comes after the current song on the phone, going by what was last sent there.
function later() {
  if (!now?.song || (deck?.song && !$("#deck").classList.contains("aside"))) return [];
  const i = onPhone.findIndex((s) => s.video_id === now.song.video_id);
  return i < 0 ? [] : onPhone.slice(i + 1, i + 31).map((song, n) => ({ song, i: i + 1 + n }));
}

// ---------- home ----------
let shelf = null;
async function homePage() {
  if (!info.songs) return draw(html`<div class="top"><h1>Home</h1></div><div class="empty"><h2>Your library is empty</h2><p>Bring in your YouTube Music history and likes, and your songs show up here, ready to play.</p><a class="btn main" href="#setup">Import my music</a></div>`);
  const [found, lists] = await Promise.all([api("home"), api("playlists")]);
  shelf = found;
  for (const crate of shelf.crates) keep(crate.songs);
  const { latest } = shelf, full = lists.filter((p) => p.songs);
  if (latest) keep([latest]);
  const single = (s) => html`<li><button class="single" data-act="play-one" data-song="${s.id}" aria-label="Play ${s.title} by ${s.artist}"><span class="sleeve"><img alt="" loading="lazy" src="${cover(s)}"><span class="peek">${WAX}</span></span><b class="cut">${s.title}</b><span class="cut quiet">${s.artist}</span></button>${phone("play-one", `data-song="${s.id}"`)}</li>`;
  const crate = (c) => html`<section class="crate"><h2>${c.name}</h2><ul>${c.songs.map(single)}</ul></section>`;
  const [first, ...rest] = shelf.crates;
  if (page() !== "home") return;
  draw(html`${hero() || html`<div class="top"><h1>Home</h1></div>`}
    ${first && crate(first)}
    ${full.length > 0 && html`<section class="crate"><h2>Your playlists</h2><ul>${full.map((p) => html`<li><button class="single" data-act="play-card" data-id="${p.id}" aria-label="Play ${p.name}">${mosaic(p.covers)}<b class="cut">${p.name}</b><span class="cut quiet">${plural(p.songs, "song")}</span></button></li>`)}</ul></section>`}
    ${rest.map(crate)}`);
  aura(cover(playing()?.song || latest || first.songs[0]));
}

// The top of Home: what's on, or what was on last.
function hero() {
  const on = playing()?.song, song = on || shelf?.latest;
  if (!song) return "";
  const act = on ? new Safe('data-act="open-now"') : html`data-act="play-one" data-song="${song.id}"`;
  return html`<header class="hero mixhero homehero" data-key="${song.video_id}${on ? "+" : ""}"><button class="sleeve" ${act} aria-label="${on ? "Show" : "Play"} ${song.title}"><img alt="" src="${cover(song)}"><span class="peek">${vinyl(LANES)}</span></button><div>
      <p class="quiet">${on ? "On now" : "Last played"}</p><h1>${song.title}</h1><p class="quiet">${song.artist}</p>
      <div class="row"><button class="btn main" ${act}>${on ? "Show player" : html`${icon("play", true)}Play again`}</button><button class="btn" data-act="surprise">${icon("dice")}Surprise me</button></div></div></header>`;
}
function drawHero() {
  const old = $(".homehero"), view = old && String(hero());
  if (view && !view.includes(`data-key="${old.dataset.key}"`)) old.outerHTML = view;
}

// ---------- discover ----------
let finds = { songs: [] };
async function discoverPage() {
  finds = await api("discovery");
  keep(finds.songs);
  if (page() !== "discover") return;
  const row = (s) => html`<li data-row="${s.id}"><img class="thumb" loading="lazy" alt="" src="${cover(s)}">
      <button class="open" data-act="open-song" data-song="${s.id}"><b class="cut">${s.title}</b><span class="cut">${s.artist}</span></button>
      <span class="why">${s.because && `Because of ${s.because}`}</span>${stars(s)}${heart(s)}
      <button class="icon" data-act="play-one" data-song="${s.id}" aria-label="Play ${s.title}">${icon("play", true)}</button>
      <button class="icon" data-act="delete-song" data-song="${s.id}" aria-label="Delete ${s.title}">${icon("trash")}</button></li>`;
  draw(html`<div class="top"><h1>Music Discovery</h1></div>
    <label class="switch"><input type="checkbox" role="switch" data-change="discovery" ${finds.on ? new Safe("checked") : ""}><span><b>${finds.on ? "On" : "Off"}</b>
      <span class="quiet">${finds.on ? `Up to ${finds.a_day} new songs a day join your library, picked from what you like, and mixes include songs you don't have.` : "Mixes stick to your library, and nothing new is added."}</span></span></label>
    ${finds.on && finds.holding && html`<p class="status">It's holding off until you've listened to some of these.</p>`}
    <div class="row tools">${finds.songs.length > 0 && html`<button class="btn main" data-act="play-finds">${icon("play", true)}Play these</button>${phone("play-finds")}`}${finds.on && html`<button class="btn" data-act="find-music" id="find-music">Find more now</button>`}</div>
    ${finds.songs.length ? html`<h2 class="group">New to you</h2><p class="quiet">Rate one or favorite it and it's settled in. Delete one and it won't come back.</p><ul class="songs mixlist finds">${finds.songs.map(row)}</ul>`
      : html`<div class="empty"><h2>${finds.kept ? "All caught up" : "Nothing found yet"}</h2><p>${finds.on ? "New songs show up here as they're found." : "Turn it on and it starts looking right away."}</p></div>`}
    ${finds.kept > 0 && html`<p class="quiet">You've kept ${plural(finds.kept, "song")} it found.</p>`}`);
  if (finds.songs[0] && !playing()) aura(cover(finds.songs[0]));
}

// ---------- driving mode ----------
// Big buttons, nothing that moves, and a screen that stays on for as long as Groovemelt is the app in front.
let driving = false, awake = null;
async function stayAwake() {
  if (!driving || awake || document.hidden) return;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (!driving) return void lock.release();
    awake = lock;
    lock.addEventListener("release", () => { if (awake === lock) awake = null; });
  } catch { toast(navigator.wakeLock ? "This device wouldn't keep the screen on. Battery saver can cause this." : "This browser can't keep the screen on."); }
}
document.addEventListener("visibilitychange", stayAwake); // Android lets go of the screen whenever another app is opened
function setDriving(on) {
  driving = on;
  document.body.classList.toggle("driving", on);
  trip.halt(on);
  drip.halt(on);
  stage.halt(on);
  drawPlayer();
  if (on) stayAwake(); else { awake?.release(); awake = null; }
}
// What driving mode offers when nothing is on: the Driving playlist first, if there is one.
async function drivePicks() {
  const lists = (await api("playlists").catch(() => [])).filter((p) => p.songs), first = (p) => (/driv|road|car\b/i.test(p.name) ? 0 : p.name === "Favorites" ? 1 : 2);
  return html`<h1 class="song-title">Pick something</h1><div class="picks">${lists.sort((a, b) => first(a) - first(b)).slice(0, 3).map((p) => html`<button class="btn" data-act="play-card" data-id="${p.id}">${p.name}</button>`)}<button class="btn" data-act="surprise">Surprise me</button></div>`;
}

// ---------- rate ----------
const rating = { mode: saved.get("mode", "most_played"), queue: [], history: [], song: null, left: 0 };
const MODES = { most_played: "Most played", likely: "Artists I rate highly", liked: "Liked on YouTube Music", recent: "Played recently" };

const LANES = 46;
const GROOVES = Array.from({ length: LANES }, (_, i) => {
  const bend = Math.sin(Math.PI * i / (LANES - 1)) * 7.5, points = [];
  for (let n = 0; n < 144; n++) {
    const a = n / 144 * Math.PI * 2, r = 91 + i * 2.25 + bend * Math.sin(a * 6 + i * .115);
    points.push(`${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${points.join("L")}Z`;
});
// Gold at the label, then tangerine, pink, violet and teal towards the edge.
const SPECTRUM = [[244, 189, 66], [255, 122, 60], [240, 62, 140], [150, 92, 240], [40, 200, 170]];
function grooveColor(part) {
  const spot = part * (SPECTRUM.length - 1), i = Math.min(SPECTRUM.length - 2, Math.floor(spot));
  return `rgb(${SPECTRUM[i].map((v, k) => Math.round(v + (SPECTRUM[i + 1][k] - v) * (spot - i))).join(" ")})`;
}
function vinyl(worn) {
  // One lit groove per play, filling from the label outwards. Each groove bends a little further than the last,
  // so the whole record seems to swirl as it turns.
  const rings = Array.from({ length: LANES }, (_, i) => `<path d="${GROOVES[i]}" ${i < worn ? `class="worn" pathLength="1" style="stroke:${grooveColor(i / (LANES - 1))};animation-delay:${i * 14}ms"` : `style="stroke:${grooveColor(i / (LANES - 1))}" stroke-opacity=".26" stroke-width=".8"`}/>`).join("");
  return new Safe(`<svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="198" fill="#050b09"/><g fill="none">${rings}</g></svg>`);
}
const WAX = new Safe('<svg viewBox="0 0 400 400" aria-hidden="true"><use href="#wax"/></svg>'); // one drawing shared by every sleeve on Home
function record(song, fresh, live) {
  return html`<div class="record ${fresh ? "fresh" : ""} ${live ? "live" : ""}">
    <div class="disc">${vinyl(live ? LANES : Math.min(song.plays, LANES))}<img class="art" alt="" src="${cover(song)}"></div>
    <span class="sheen"></span><span class="hole"></span>
    <svg class="arm" viewBox="0 0 120 300" aria-hidden="true"><path d="M88 34L82 190Q81 206 70 217L50 240" fill="none" stroke="#d9d2bd" stroke-width="6" stroke-linecap="round"/><path d="M56 230L34 252l10 11 24-20z" fill="#f3e9cf"/><circle cx="88" cy="34" r="24" fill="#1c2f29"/><circle cx="88" cy="34" r="15" fill="#d9d2bd"/><circle cx="88" cy="34" r="5" fill="#1c2f29"/></svg>
    ${!live && html`<button data-act="play-one" data-song="${song.id}" aria-label="Play ${song.title}">${icon("play", true)}</button>${phone("play-one", `data-song="${song.id}"`)}`}</div>`;
}

async function fillQueue() {
  const data = await api(`queue?mode=${rating.mode}`);
  rating.left = data.left;
  rating.queue = keep(data.songs).filter((s) => s.id !== rating.song?.id);
}

async function ratePage() {
  if (!info.songs && !info.rated) return draw(html`<div class="top"><h1>Rate</h1></div><div class="empty"><h2>Your library is empty</h2><p>Bring in your YouTube Music history and likes. Your most played songs will line up here, ready to rate.</p><a class="btn main" href="#setup">Import my music</a></div>`);
  if (!rating.song || !known.has(rating.song.id)) { rating.song = null; await fillQueue(); rating.song = rating.queue.shift() || null; }
  drawRate();
}

function drawRate() {
  const song = rating.song && known.get(rating.song.id);
  rating.song = song || null;
  const head = html`<div class="top"><h1>Rate</h1><select aria-label="Which songs to rate" data-change="mode">${Object.entries(MODES).map(([k, v]) => html`<option value="${k}" ${k === rating.mode ? new Safe("selected") : ""}>${v}</option>`)}</select></div>`;
  const fresh = !!song && drawRate.last !== song.id;
  drawRate.last = song?.id;
  if (!song) return draw(html`${head}<div class="empty"><h2>Nothing left to rate here</h2><p>${rating.mode === "likely" ? "Rate a few more songs first. When an artist averages about 4 stars, their other songs show up here." : "Pick another group above, or build a playlist from what you've rated."}</p><a class="btn main" href="#playlists">Go to playlists</a></div>`);
  draw(html`${head}
    <div class="rate">${record(song, fresh)}
      <div class="about">
        <h2 class="song-title">${song.title}</h2>
        <p class="artist">${song.artist || "Unknown artist"}</p>
        <p class="quiet">${song.plays ? `Played ${plural(song.plays, "time")}, last on ${day(song.last_played)}` : "No plays recorded yet"}${song.genre ? `. ${song.genre}.` : "."}</p>
        ${stars(song, true)}
        <div class="sets" role="group" aria-label="Scenarios">${info.tags.map((t) => html`<button class="chip" data-act="tag" data-song="${song.id}" data-tag="${t.id}" aria-pressed="${song.tags.includes(t.id)}">${t.name}</button>`)}</div>
        <div class="row actions">
          <button class="btn main" data-act="next-song">${song.rating ? "Next song" : "Skip for now"}</button>
          <button class="btn" data-act="delete-rated">${icon("trash")}Delete</button>
          ${heart(song)}
          ${rating.history.length > 0 && html`<button class="btn" data-act="back">Back</button>`}
        </div>
        <p class="quiet keys">Keys: 1 to 5 rate, F favorite, P play, D delete, Enter next. ${plural(rating.left, "song")} waiting.</p>
      </div>
    </div>`);
  aura(cover(song));
  drawPlayer();
}

async function advance({ skipped = false } = {}) {
  const song = rating.song;
  if (!song) return;
  rating.history.push(song.id);
  if (skipped) await api("songs", { method: "PATCH", body: { ids: [song.id], change: { skipped: true } } });
  rating.left = Math.max(0, rating.left - 1);
  if (!rating.queue.length) await fillQueue();
  rating.song = rating.queue.shift() || null;
  drawRate();
}
function goBack(id) {
  if (rating.song) rating.queue.unshift(rating.song);
  rating.song = known.get(id);
  drawRate();
}

// ---------- library ----------
const lib = { filters: { sort: saved.get("sort", "plays") }, songs: [], total: 0, picked: new Set(), picking: false };

async function libraryPage() {
  const f = lib.filters;
  const option = (value, text, current) => html`<option value="${value}" ${String(current ?? "") === String(value) ? new Safe("selected") : ""}>${text}</option>`;
  draw(html`<div class="top"><h1>Library</h1><button class="btn" data-act="pick-mode">${lib.picking ? "Done selecting" : "Select songs"}</button></div>
    <input type="search" id="q" placeholder="Search songs, artists and albums" aria-label="Search" value="${f.q || ""}">
    <div class="filters">
      <select aria-label="Sort" data-filter="sort">${[["plays", "Most played"], ["recent", "Played recently"], ["forgotten", "Not played in a while"], ["added", "Newest in library"], ["rating", "Highest rated"], ["artist", "Artist"], ["title", "Title"]].map(([v, t]) => option(v, t, f.sort))}</select>
      <select aria-label="Scenario" data-filter="tag">${option("", "Any scenario", f.tag)}${info.tags.map((t) => option(t.id, t.name, f.tag))}${option("none", "No scenario yet", f.tag)}</select>
      <select aria-label="Genre" data-filter="genre">${option("", "Any genre", f.genre)}${info.genres.map((g) => option(g.name || "(none)", `${g.name || "No genre"} (${g.songs})`, f.genre))}</select>
      <select aria-label="When played" data-filter="played">${option("", "Any time", f.played)}${f.played?.includes("_") && option(f.played, rangeText(...f.played.split("_").map(toNumber)), f.played)}${info.years.map((y) => option(y, `Played in ${y}`, f.played))}</select>
      <select aria-label="Rating" data-filter="stars">${option("", "Any rating", f.stars)}${[5, 4, 3, 2].map((n) => option(n, n === 5 ? "5 stars" : `${n} stars and up`, f.stars))}${option("0", "Not rated", f.stars)}</select>
      ${[["favorite", "Favorites"], ["liked", "Liked on YouTube"]].map(([k, t]) => html`<button class="chip" data-act="flag" data-flag="${k}" aria-pressed="${!!f[k]}">${t}</button>`)}
    </div><p class="quiet found"><span id="total"></span><button class="link" data-act="clear-filters" id="clear" hidden>Clear filters</button></p><ul class="songs" id="songs"></ul><div id="more"></div><div id="bulk"></div>`);
  await loadLibrary(true);
}
const rules = () => {
  const f = lib.filters, out = { q: f.q, sort: f.sort, favorite: f.favorite, liked: f.liked };
  if (f.tag === "none") out.untagged = true; else if (f.tag) out.tags = [Number(f.tag)];
  if (f.genre) out.genres = [f.genre];
  if (f.played) [out.played_from, out.played_to] = f.played.includes("_") ? f.played.split("_") : [`${f.played}-01-01`, `${f.played}-12-31`];
  if (f.stars === "0") out.unrated = true; else if (f.stars) out.min_rating = Number(f.stars);
  return out;
};
// Says plainly when filters are hiding songs.
function showTotal() {
  const filtered = Object.entries(lib.filters).some(([k, v]) => k !== "sort" && v);
  $("#total").textContent = filtered ? `${lib.total.toLocaleString()} of ${plural(info.songs, "song")}` : plural(lib.total, "song");
  $("#clear").hidden = !filtered;
}
// Loads the next songs as the end of the list comes into view.
const nearEnd = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) guard(() => loadLibrary(false)); }, { rootMargin: "700px" });
let loadTicket = 0;
async function loadLibrary(fresh) {
  const ticket = ++loadTicket;
  saved.set("sort", lib.filters.sort);
  const data = await api("songs/search", { method: "POST", body: { ...rules(), offset: fresh ? 0 : lib.songs.length, limit: 100 } });
  if (ticket !== loadTicket || !$("#songs")) return; // a newer search already answered
  lib.songs = fresh ? keep(data.songs) : lib.songs.concat(keep(data.songs));
  lib.total = data.total;
  showTotal();
  $("#songs").innerHTML = html`${lib.songs.map((s) => songRow(known.get(s.id), { pick: lib.picking }))}`;
  $("#more").innerHTML = lib.songs.length < data.total ? html`<button class="btn" data-act="more">Show more</button>` : data.total ? "" : html`<p class="empty">${info.songs ? "No songs match these filters." : html`Your library is empty. <a href="#setup">Import your music</a>`}</p>`;
  nearEnd.disconnect();
  if (lib.songs.length < data.total) nearEnd.observe($("#more"));
  drawBulk();
}
const songRow = (s, { pick, tools, playFrom } = {}) => html`<li class="${pick && lib.picked.has(s.id) ? "picked" : ""}" data-row="${s.id}">
  ${pick && html`<input type="checkbox" data-pick="${s.id}" aria-label="Select ${s.title}" ${lib.picked.has(s.id) ? new Safe("checked") : ""}>`}
  <img class="thumb" loading="lazy" alt="" src="${cover(s)}">
  <button class="open" data-act="open-song" data-song="${s.id}"><b class="cut">${s.title}</b><span class="cut">${s.artist}</span></button>
  <span class="meta cut">${s.tags.length ? s.tags.map(tagName).filter(Boolean).join(", ") : s.genre}</span>
  ${score(s)}${stars(s)}<span class="count">${plural(s.period_plays ?? s.plays, "play")}</span>${heart(s)}
  <button class="icon" data-act="${playFrom ? "play-from" : "play-one"}" data-song="${s.id}" aria-label="Play ${s.title}">${icon("play", true)}</button>${phone(playFrom ? "play-from" : "play-one", `data-song="${s.id}"`)}
  ${tools || (!playFrom && html`<button class="icon row-delete" data-act="delete-song" data-song="${s.id}" aria-label="Delete ${s.title}">${icon("trash")}</button>`)}</li>`;

async function drawBulk() {
  const box = $("#bulk");
  if (!box) return;
  if (!lib.picking) { box.innerHTML = ""; return; }
  const own = (await api("playlists")).filter((p) => p.kind === "manual");
  box.innerHTML = html`<div class="bulk"><b class="grow">${plural(lib.picked.size, "song")} selected</b>
    <button class="btn" data-act="pick-all">Select all shown</button>
    <select data-bulk="add_tag" aria-label="Add to scenario"><option value="">Add to scenario</option>${info.tags.map((t) => html`<option value="${t.id}">${t.name}</option>`)}</select>
    <select data-bulk="playlist" aria-label="Add to playlist"><option value="">Add to playlist</option><option value="new">New playlist</option>${own.map((p) => html`<option value="${p.id}">${p.name}</option>`)}</select>
    <select data-bulk="rating" aria-label="Rate"><option value="">Rate</option>${[5, 4, 3, 2, 1].map((n) => html`<option value="${n}">${plural(n, "star")}</option>`)}</select>
    <button class="btn" data-act="bulk-genre">Set genre</button><button class="btn" data-act="bulk-delete">Delete</button></div>`;
}
async function bulk(edit, message) {
  if (!lib.picked.size) return toast("Select some songs first.");
  await api("songs", { method: "PATCH", body: { ids: [...lib.picked], change: edit } });
  toast(`${plural(lib.picked.size, "song")} ${message}`);
  lib.picked.clear();
  await refresh();
  await loadLibrary(true);
}

// ---------- one song ----------
const sheet = $("#sheet");
sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
function openSheet(content) { sheet.innerHTML = content; if (!sheet.open) sheet.showModal(); }

async function songSheet(id) {
  const song = known.get(id);
  const lists = await api("playlists");
  openSheet(html`<div class="sheet">
    <div class="head"><img alt="" src="${cover(song)}"><div class="grow"><h2>${song.title}</h2><p>${song.artist}</p><p class="quiet">${song.album}</p></div><button class="icon" data-act="close" aria-label="Close">${icon("x")}</button></div>
    <div class="row">${stars(song, true)}${heart(song)}</div>
    <p class="quiet">${song.plays ? `Played ${plural(song.plays, "time")} since ${day(song.first_played)}, last on ${day(song.last_played)}.` : "No plays recorded yet."}</p>
    <div class="row" role="group" aria-label="Scenarios">${info.tags.map((t) => html`<button class="chip" data-act="tag" data-song="${id}" data-tag="${t.id}" aria-pressed="${song.tags.includes(t.id)}">${t.name}</button>`)}</div>
    <div class="row">
      <button class="btn main" data-act="play-one" data-song="${id}">${icon("play", true)}Play</button>${phone("play-one", `data-song="${id}"`)}<button class="btn" data-act="see-mix" data-song="${id}">Similar songs</button>
      ${android && song.video_id && html`<a class="btn" href="${metrolistLink(song.video_id)}">Open in Metrolist</a>`}
      <button class="btn danger" data-act="delete-song" data-song="${id}">${icon("trash")}Delete</button>
    </div>
    <label class="field">Genre<input type="text" id="genre" list="genres" value="${song.genre}" placeholder="Hip hop, reggae, pop"></label><datalist id="genres">${info.genres.filter((g) => g.name).map((g) => html`<option value="${g.name}">`)}</datalist>
    <div class="row"><button class="btn" data-act="save-genre" data-song="${id}">Save genre</button><button class="btn" data-act="save-artist-genre" data-song="${id}">Save for every song by this artist</button></div>
    <label class="field">Add to playlist<select data-add="${id}" style="width:100%"><option value="">Choose a playlist</option>${lists.filter((p) => p.kind === "manual").map((p) => html`<option value="${p.id}">${p.name}</option>`)}<option value="new">New playlist</option></select></label>
    <details><summary>Fix the title or artist</summary><form class="stack" data-form="details" data-song="${id}">
      <label class="field">Title<input type="text" name="title" required value="${song.title}"></label><label class="field">Artist<input type="text" name="artist" value="${song.artist}"></label>
      <p class="quiet">If this matches another song you have, the two become one and keep all their plays.</p><button class="btn">Save changes</button></form></details>
  </div>`);
}

// ---------- playlists ----------
function mosaic(songs) {
  const covers = songs.length >= 4 ? songs.slice(0, 4) : songs.slice(0, 1);
  return html`<div class="quad ${covers.length === 1 ? "one" : ""}">${covers.length ? covers.map((c) => html`<img alt="" loading="lazy" src="${cover(c)}">`) : html`<div class="blank">${vinyl(9)}</div>`}</div>`;
}
async function playlistsPage() {
  const all = await api("playlists");
  const block = (title, items) => items.length > 0 && html`<h2 class="group">${title}</h2><div class="lists">${items.map((p) => html`<div class="card">
    <a href="#playlist/${p.id}">${mosaic(p.covers)}<b class="cut">${p.name}</b><span class="quiet">${plural(p.songs, "song")}${p.seconds ? `, ${length(p.seconds)}` : ""}</span></a>
    ${p.songs > 0 && html`<button class="fab" data-act="play-card" data-id="${p.id}" aria-label="Play ${p.name}">${icon("play", true)}</button>${phone("play-card", `data-id="${p.id}"`)}`}</div>`)}</div>`;
  draw(html`<div class="top"><h1>Playlists</h1><button class="btn main" data-act="new-playlist">${icon("plus")}New playlist</button></div>
    ${block("Fill themselves", all.filter((p) => p.kind === "smart"))}${block("Picked by you", all.filter((p) => p.kind === "manual"))}${block("From YouTube Music", all.filter((p) => p.kind === "youtube"))}`);
  if (!now?.library_song) aura(all.flatMap((p) => p.covers).map(cover)[0]);
}

let list = null;
function describe(r) {
  const parts = [];
  if (r.tags?.length) parts.push(`tagged ${r.tags.map(tagName).filter(Boolean).join(r.tags_all ? " and " : " or ")}`);
  if (r.genres?.length) parts.push(`in ${r.genres.join(" or ")}`);
  if (r.min_rating) parts.push(r.min_rating === 5 ? "rated 5 stars" : `rated ${r.min_rating} stars or more`);
  if (r.favorite) parts.push("marked favorite");
  if (r.liked) parts.push("liked on YouTube Music");
  if (r.min_plays) parts.push(`played at least ${plural(r.min_plays, "time")}`);
  if (r.not_played_days) parts.push(`not played in ${plural(r.not_played_days, "day")}`);
  return `Songs ${parts.join(", ") || "from your whole library"}. Up to ${r.limit || 100}.`;
}
async function playlistPage(id) {
  list = await api(`playlists/${id}`);
  keep(list.songs);
  const target = info.devices.find((d) => d.id === device), sent = list.sent[device];
  const total = list.songs.reduce((sum, s) => sum + (s.duration || 0), 0);
  const some = list.songs.length > 0;
  draw(html`<a class="up" href="#playlists">All playlists</a><header class="hero">${mosaic(list.songs)}<div>
      <h1>${list.name}</h1>
      <p class="quiet">${list.kind === "smart" ? describe(list.rules) : list.kind === "youtube" ? "Kept in step with YouTube Music." : "Picked by you."} ${plural(list.songs.length, "song")}${total ? `, ${length(total)}` : ""}.</p>
      <div class="row">
        ${some && html`<button class="btn main" data-act="play-list">${icon("play", true)}Play</button>${phone("play-list")}`}
        ${list.kind === "smart" && (list.rules.sort || "shuffle") === "shuffle" && html`<button class="btn" data-act="reshuffle">Reshuffle</button>`}
        ${some && target && html`<button class="btn" data-act="send">${sent ? "Update in Metrolist" : "Save to Metrolist"}</button>`}
        <details class="menu"><summary class="btn">More</summary><div>
          ${list.kind === "smart" && html`<button data-act="edit-rules">Edit rules</button>`}
          ${list.kind === "manual" && html`<button data-act="rename-list">Rename</button>`}
          ${list.kind !== "manual" && some && html`<button data-act="copy-list">Make my own copy</button>`}
          ${some && html`<a href="api/playlists/${id}/export.m3u" download>Download M3U</a><a href="api/playlists/${id}/export.csv" download>Download CSV</a>`}
          <button class="danger" data-act="delete-list">Delete playlist</button></div></details>
      </div></div></header>
    ${list.songs.length ? html`<ul class="songs">${list.songs.map((s, i) => songRow(s, { playFrom: true, tools: list.kind === "manual" && html`<button class="icon" data-act="move" data-i="${i}" data-by="-1" aria-label="Move ${s.title} up">${icon("up")}</button><button class="icon" data-act="move" data-i="${i}" data-by="1" aria-label="Move ${s.title} down">${icon("down")}</button><button class="icon" data-act="remove" data-i="${i}" aria-label="Remove ${s.title}">${icon("x")}</button>` }))}</ul>`
      : html`<div class="empty"><p>${list.kind === "smart" ? "No songs fit yet. This playlist fills up as you rate songs and add them to scenarios." : "Add songs from your library."}</p><a class="btn main" href="${list.kind === "smart" ? "#rate" : "#library"}">${list.kind === "smart" ? "Rate songs" : "Go to library"}</a></div>`}`);
  if (some) aura(cover(list.songs[0]));
}

function rulesSheet(existing) {
  const r = existing?.rules || { sort: "shuffle", limit: 100 };
  const checks = (name, items, chosen) => html`<div class="row">${items.map(([value, text]) => html`<label class="check"><input type="checkbox" name="${name}" value="${value}" ${chosen?.includes(value) ? new Safe("checked") : ""}>${text}</label>`)}</div>`;
  const select = (name, items, chosen) => html`<select name="${name}" style="width:100%">${items.map(([v, t]) => html`<option value="${v}" ${String(chosen ?? "") === String(v) ? new Safe("selected") : ""}>${t}</option>`)}</select>`;
  openSheet(html`<form class="sheet" data-form="rules" ${existing ? new Safe(`data-id="${Number(existing.id)}"`) : ""}>
    <div class="head"><h2 class="grow">${existing ? "Edit playlist" : "New playlist"}</h2><button type="button" class="icon" data-act="close" aria-label="Close">${icon("x")}</button></div>
    <label class="field">Name<input type="text" name="name" required maxlength="120" value="${existing?.name || ""}" placeholder="Late night drive"></label>
    ${!existing && html`<label class="check"><input type="checkbox" name="empty" data-change="empty"> Start empty and pick every song myself</label>`}
    <div id="rule-fields" style="display:grid;gap:16px">
      <div><b>Scenarios</b>${checks("tags", info.tags.map((t) => [t.id, t.name]), r.tags)}</div>
      ${info.genres.some((g) => g.name) && html`<div><b>Genres</b>${checks("genres", info.genres.filter((g) => g.name).slice(0, 14).map((g) => [g.name, g.name]), r.genres)}</div>`}
      <label class="field">Rating${select("min_rating", [["", "Any"], [3, "3 stars and up"], [4, "4 stars and up"], [5, "5 stars only"]], r.min_rating)}</label>
      <label class="check"><input type="checkbox" name="favorite" ${r.favorite ? new Safe("checked") : ""}> Favorites only</label>
      <label class="field">Leave out songs played in the last${select("not_played_days", [["", "Don't leave any out"], [7, "7 days"], [30, "30 days"], [90, "3 months"], [365, "Year"]], r.not_played_days)}</label>
      <label class="field">Order${select("sort", [["shuffle", "Shuffled"], ["plays", "Most played first"], ["rating", "Highest rated first"], ["forgotten", "Longest since played first"], ["recent", "Played recently first"]], r.sort)}</label>
      <label class="field">Most songs to include<input type="number" name="limit" min="1" max="1000" value="${r.limit || 100}"></label>
    </div><button class="btn main">${existing ? "Save changes" : "Create playlist"}</button></form>`);
}

// ---------- stats ----------
const time = { pick: saved.get("time", { preset: "all" }), plays: new Map(), first: 0, last: 0, line: null };
const PRESETS = [["all", "All time"], ["7", "7 days"], ["30", "30 days"], ["90", "3 months"], ["180", "6 months"], ["365", "12 months"]];

function presetRange(preset) {
  if (/^y\d{4}$/.test(preset)) return [toNumber(`${preset.slice(1)}-01-01`), toNumber(`${preset.slice(1)}-12-31`)];
  if (/^\d+$/.test(preset)) return [time.last - Number(preset) + 1, time.last];
  return [time.first, time.last];
}
function currentRange() {
  const { preset, from, to } = time.pick;
  const [a, b] = preset === "custom" ? [toNumber(from), toNumber(to)] : presetRange(preset);
  const start = Math.max(time.first, Math.min(a, time.last));
  return [start, Math.max(start, Math.min(b, time.last))];
}

async function statsPage() {
  const data = await api("stats/timeline");
  if (!data.days.length) return draw(html`<div class="top"><h1>Stats</h1></div><div class="empty"><p>No plays yet. Import your listening history to see what you play most.</p><a class="btn main" href="#setup">Go to Setup</a></div>`);
  time.plays = new Map(data.days.map(([d, n]) => [toNumber(d), n]));
  time.first = toNumber(data.days[0][0]);
  time.last = Math.max(toNumber(data.today), toNumber(data.days.at(-1)[0]));
  const years = [];
  for (let y = Number(toIso(time.last).slice(0, 4)); y >= Number(toIso(time.first).slice(0, 4)); y--) years.push([`y${y}`, String(y)]);
  draw(html`<div class="top"><h1>Stats</h1></div>
    <section class="when" aria-label="Time range">
      <div class="presets">${[...PRESETS.filter(([k]) => k === "all" || Number(k) <= time.last - time.first + 1), ...(years.length > 1 ? years : [])].map(([k, t]) => html`<button class="chip" data-act="preset" data-preset="${k}">${t}</button>`)}</div>
      <div class="stepper"><button class="icon" data-act="step" data-by="-1" aria-label="Earlier">${icon("back")}</button><h2 id="range"></h2><button class="icon" data-act="step" data-by="1" aria-label="Later">${icon("forward")}</button></div>
      <div id="timeline"></div>
      <div class="dates"><label>From <input type="date" id="from" min="${toIso(time.first)}" max="${toIso(time.last)}"></label><label>to <input type="date" id="to" min="${toIso(time.first)}" max="${toIso(time.last)}"></label></div>
    </section><div id="results"></div>`);
  const [from, to] = currentRange();
  let waiting;
  time.line = new Timeline($("#timeline"), {
    plays: time.plays, first: time.first, last: time.last, from, to,
    moving(a, b) { showRange(a, b, "custom"); clearTimeout(waiting); waiting = setTimeout(() => guard(() => loadStats(a, b)), 140); },
    settled(a, b) { clearTimeout(waiting); guard(() => pickRange({ preset: "custom", from: toIso(a), to: toIso(b) })); },
  });
  showRange(from, to, time.pick.preset);
  await loadStats(from, to);
}

function showRange(from, to, preset) {
  $("#range").textContent = rangeText(from, to);
  $("#from").value = toIso(from);
  $("#to").value = toIso(to);
  for (const chip of $$("[data-preset]")) chip.setAttribute("aria-pressed", chip.dataset.preset === preset);
  $('[data-act=step][data-by="-1"]').disabled = from <= time.first;
  $('[data-act=step][data-by="1"]').disabled = to >= time.last;
}
async function pickRange(pick) {
  time.pick = pick;
  saved.set("time", pick);
  const [from, to] = currentRange();
  time.line.set(from, to);
  showRange(from, to, pick.preset);
  await loadStats(from, to);
}

let statsTicket = 0;
async function loadStats(from, to) {
  const ticket = ++statsTicket;
  const s = await api(`stats?start=${toIso(from)}&end=${toIso(to)}`);
  if (ticket !== statsTicket || !$("#results")) return; // the slider has already moved on
  const t = s.totals, best = keep(s.songs)[0], days = to - from + 1;
  if (!t.plays) { $("#results").innerHTML = html`<div class="empty"><p>You didn't play anything in this stretch. Drag the slider or pick another range.</p></div>`; return; }
  const change = s.previous ? Math.round((t.plays - s.previous) / s.previous * 100) : null;
  const facts = [
    t.new_songs && t.new_songs < t.songs && `${plural(t.new_songs, "song")} ${t.new_songs === 1 ? "was" : "were"} new to you.`,
    change !== null && (change ? `That's ${Math.abs(change).toLocaleString()}% ${change > 0 ? "more" : "less"} than the ${plural(days, "day")} before.` : `About the same as the ${plural(days, "day")} before.`),
    days > 1 && `About ${plural(Math.max(1, Math.round(t.plays / days)), "play")} a day.`,
  ].filter(Boolean).join(" ");
  const { unit, bars } = group(time.plays, from, to), peak = Math.max(...bars.map((b) => b.plays)), high = bars.find((b) => b.plays === peak);
  const most = Math.max(...s.artists.map((a) => a.plays), 1), topGenre = Math.max(...s.genres.map((g) => g.plays), 1);
  $("#results").innerHTML = html`
    <div class="topsong"><button class="sleeve" data-act="open-song" data-song="${best.id}" aria-label="Open ${best.title}"><img alt="" src="${cover(best)}"><span class="peek">${vinyl(LANES)}</span></button>
      <div><p class="quiet">Your most played song</p><p class="song-title">${best.title}</p><p class="artist">${best.artist}, ${plural(best.period_plays, "play")}</p></div></div>
    <p class="sum">${plural(t.plays, "play")} of ${plural(t.songs, "song")} by ${plural(t.artists, "artist")}</p><p class="quiet facts">${facts}</p>
    ${bars.length > 1 && html`<div class="charthead"><h2>Plays by ${unit}</h2><span class="quiet" id="readout" data-rest="Most: ${high.label}, ${plural(peak, "play")}">Most: ${high.label}, ${plural(peak, "play")}</span></div>
      <div class="months" role="img" aria-label="Plays by ${unit}. The most was ${plural(peak, "play")}, ${high.label}.">${bars.map((b) => html`<div data-read="${b.label}, ${plural(b.plays, "play")}"><i class="${b === high ? "high" : ""}" style="height:${(b.plays / peak * 100).toFixed(1)}%"></i></div>`)}</div>
      <div class="ends quiet"><span>${longDate(from)}</span><span>${longDate(to)}</span></div>`}
    <div class="two"><section><h2>Artists</h2><div class="ranks">${s.artists.map((a) => { const name = a.name || a.fallback; return html`<button data-act="artist" data-name="${name}"><img class="thumb" alt="" loading="lazy" src="${cover(a)}"><span class="grow"><b class="cut">${name}</b><span class="track"><i style="width:${(a.plays / most * 100).toFixed(1)}%"></i></span></span><span class="amount">${a.plays.toLocaleString()}${a.rating ? html`<small aria-label="your average rating ${a.rating}">${a.rating}${icon("star")}</small>` : ""}</span></button>`; })}</div></section>
    <section><h2>Genres</h2><div class="ranks">${s.genres.slice(0, 10).map((g) => html`<div><span class="grow"><b class="cut">${g.name || "No genre yet"}</b><span class="track"><i style="width:${(g.plays / topGenre * 100).toFixed(1)}%"></i></span></span><span class="amount">${Math.round(g.plays / t.plays * 100) || "<1"}%</span></div>`)}</div></section></div>
    <div class="charthead group"><h2>Songs</h2>${t.songs > s.songs.length && html`<button class="btn" data-act="range-library" data-range="${from <= time.first && to >= time.last ? "" : `${toIso(from)}_${toIso(to)}`}">See all ${t.songs.toLocaleString()} in Library</button>`}</div><ul class="songs">${s.songs.map((x) => songRow(x))}</ul>`;
  aura(cover(best));
}
// Reads out a bar under the mouse or finger.
for (const type of ["pointerover", "pointerdown"]) document.addEventListener(type, (e) => {
  const bar = e.target.closest?.("[data-read]"), out = $("#readout");
  if (out) out.textContent = bar ? bar.dataset.read : out.dataset.rest;
});

// ---------- setup ----------
let jobTimer;
async function setupPage() {
  const y = info.youtube, [gone, l] = await Promise.all([api("deleted"), api("listening")]);
  draw(html`<div class="top"><h1>Setup</h1></div><div id="job"></div><div class="setup">
    ${trip.on && html`<section><h2>Look</h2><div class="stack"><p>The liquid light behind everything. It picks up the colors of the cover on screen and moves more while music plays. Melting goes further: the colors pour down the page, titles and covers sag, and each page runs off the screen when you leave it.</p>
      <div class="row" role="group" aria-label="Background">${[["melting", "Melting"], ["trippy", "Trippy"], ["mellow", "Mellow"], ["still", "Still"]].map(([v, t]) => html`<button class="chip" data-act="trip" data-mode="${v}" aria-pressed="${trip.mode === v}">${t}</button>`)}</div>
      ${calm.matches && html`<p class="quiet">This device is set to reduce motion, so the background stays still.</p>`}</div></section>`}
    <section><h2>Listening history</h2><div class="stack">
      <p>Google's own export has everything you've played, with exact dates. Songs are kept and other videos are left out.</p>
      <details class="wide"><summary>How to get the file</summary><ol>
        <li>Open <a href="https://takeout.google.com/settings/takeout/custom/youtube" target="_blank" rel="noopener">Google Takeout</a> and choose only YouTube and YouTube Music.</li>
        <li>Open All YouTube data included. Keep history, playlists and music library songs.</li>
        <li>Open Multiple formats and set history to JSON. HTML works too.</li>
        <li>Create the export. Google emails you a link to a .zip file.</li></ol></details>
      <form class="stack" data-form="takeout"><label class="field">Takeout .zip or watch-history file<input type="file" name="file" accept=".zip,.json,.html,.csv" required></label><button class="btn main">Import history</button></form>
    </div></section>
    <section><h2>YouTube Music</h2><div class="stack">
      ${y.connected ? html`<p>Connected. ${y.last_sync ? `Last synced ${when(y.last_sync)}.` : "Waiting for the first sync."} Likes, playlists and recent plays come in; nothing on your account is changed.</p>
        <label class="check"><input type="checkbox" data-change="auto-sync" ${y.auto ? new Safe("checked") : ""}> Sync every 6 hours</label>
        <div class="row"><button class="btn main" data-act="sync">Sync now</button><button class="btn" data-act="disconnect">Disconnect</button></div>` : html`<p>Keeps your likes, playlists and recent plays current. Groovemelt only reads from your account.</p>
        <details class="wide"><summary>How to connect</summary><ol>
          <li>On your PC, open a private window in Firefox or Edge and sign in at <a href="https://music.youtube.com" target="_blank" rel="noopener">music.youtube.com</a>.</li>
          <li>Press F12, open the Network tab, and type <b>browse</b> in its filter box.</li>
          <li>Click Library in YouTube Music so a request appears.</li>
          <li>Right-click a <b>browse</b> request. In Edge or Chrome choose Copy, then Copy as cURL (bash). In Firefox choose Copy Value, then Copy Request Headers.</li>
          <li>Paste it below, then close the private window without signing out.</li></ol></details>
        <form class="stack" data-form="youtube"><label class="field">Copied request<textarea name="session" rows="4" required autocomplete="off" spellcheck="false"></textarea></label>
          <p class="quiet">This is as sensitive as your Google password. It's stored only on your server, isn't included in backups, and signing out of that Google session cancels it.</p><button class="btn main">Connect</button></form>`}
    </div></section>
    <section id="metrolist"><h2>Metrolist</h2><div class="stack">
      ${android && html`<label class="field">Play songs on this phone with<select data-change="play-on">${[["metrolist", "Metrolist"], ["here", "Groovemelt"]].map(([k, v]) => html`<option value="${k}" ${saved.get("playOn", "metrolist") === k ? new Safe("selected") : ""}>${v}</option>`)}</select></label>
        <p class="quiet">Metrolist keeps playing with the screen off, but Groovemelt can only control it on your home Wi-Fi. Groovemelt plays anywhere, as long as it stays on the screen.</p>`}
      ${info.devices.map((d) => html`<div class="status row"><div class="grow"><b>${d.name}</b><p class="quiet">${d.url}</p><p class="quiet" data-status="${d.id}">Checking</p></div><label class="check"><input type="checkbox" data-change="log" data-id="${d.id}" ${d.log_plays ? new Safe("checked") : ""}> Record plays</label><button class="btn" data-act="remove-device" data-id="${d.id}">Remove</button></div>`)}
      <p>Connect Metrolist on your phone, and you pick and control everything here while it plays in the background, with its own lock screen controls. Your phone needs to be on your home Wi-Fi. Add each copy of Metrolist once; every device you open Groovemelt on shares it.</p>
      <details class="wide"><summary>How to connect a device</summary><ol>
        <li>Install Metrolist 14.2 or later on the device and keep it open.</li>
        <li>In its settings go to Integrations, then Remote API, and turn on Enable remote API and Allow other devices.</li>
        <li>Choose Add client, name it Groovemelt, and copy the token. It's shown once.</li>
        <li>In Android's settings, open Apps, Metrolist, App battery usage, and choose Unrestricted. Without this, Android may stop it from starting songs in the background.</li>
        <li>Find the device's address. On Android it's under the details of your Wi-Fi network, and looks like 192.168.1.50.</li>
        <li>From then on, leave Metrolist in your recent apps. Swiping it away stops it.</li></ol></details>
      <form class="stack" data-form="device"><label class="field">Name<input type="text" name="name" placeholder="Pixel" required maxlength="40"></label><label class="field">Address<input type="text" name="url" placeholder="192.168.1.50" required></label><label class="field">Token<input type="password" name="token" required autocomplete="off"></label><button class="btn main">Add device</button></form>
    </div></section>
    <section><h2>Scenarios</h2><div class="stack">
      ${info.tags.map((t) => html`<div class="row wide"><b class="grow">${t.name}</b><span class="quiet">${plural(t.songs, "song")}</span><button class="btn" data-act="rename-tag" data-id="${t.id}">Rename</button><button class="btn" data-act="delete-tag" data-id="${t.id}">Delete</button></div>`)}
      <form class="row wide" data-form="tag"><input class="grow" type="text" name="name" placeholder="Cooking" aria-label="New scenario" required maxlength="40"><button class="btn main">Add scenario</button></form>
      <p class="quiet">Each new scenario also gets a playlist that fills itself.</p></div></section>
    <section><h2>Similar songs</h2><div class="stack">
      <p>When you play a song, Groovemelt follows it with songs like it. To do that it gets to know each song: a 30-second clip from Deezer for the sound, lyrics from LRCLIB for the subject, and related artists. Only the measurements are kept.</p>
      <p class="status" id="listening">${listeningText(l)}</p>
      <label class="check"><input type="checkbox" data-change="listening" ${l.on ? new Safe("checked") : ""}> Get to know new songs in the background</label></div></section>
    <section><h2>Genres</h2><div class="stack"><p>YouTube doesn't share genres, so Groovemelt looks up each artist on Deezer. Any genre you set yourself always wins.</p><button class="btn" data-act="genres">Look up missing genres</button></div></section>
    <section><h2>Deleted</h2><div class="stack">${!gone.songs.length && !gone.playlists.length ? html`<p>Songs you delete are listed here, so you can put them back.</p>` : html`
      <p>These stay out of your library even if YouTube Music still has them. Your YouTube likes aren't changed.</p>
      <details class="wide" id="deleted"><summary>${gone.songs.length ? plural(gone.songs.length, "deleted song") : "Deleted playlists"}</summary>
      ${gone.playlists.map((p) => html`<div class="row gone"><span class="grow"><b>${p.name}</b> <span class="quiet">playlist</span></span><button class="btn" data-act="restore" data-playlist="${p.yt_id}">Put back</button></div>`)}
      ${gone.songs.map((s) => html`<div class="row gone"><span class="grow"><b>${s.title}</b> <span class="quiet">${s.artist}</span></span><button class="btn" data-act="restore" data-id="${s.id}">Put back</button></div>`)}</details>`}</div></section>
    <section><h2>Backup</h2><div class="stack"><p>Everything you've rated and built, in one file. Passwords and tokens are left out.</p><div class="row"><a class="btn" href="api/backup" download>Download backup</a><button class="btn" data-act="logout">Sign out</button></div></div></section>
  </div>`);
  for (const el of $$("[data-status]")) api(`devices/${el.dataset.status}/now`).then((r) => { el.textContent = r.error || "Connected"; }).catch(() => { el.textContent = ""; });
  watchJob();
}
function listeningText(l) {
  if (l.problem) return `${l.problem} ${l.studied.toLocaleString()} of ${plural(l.songs, "song")} done.`;
  const found = `Found a clip for ${l.heard.toLocaleString()} and lyrics for ${l.read.toLocaleString()}.`;
  const deaf = l.can_hear ? "" : " It can't compare sound yet. Run the install line from the README to add that.";
  if (l.studied >= l.songs) return `Knows all ${plural(l.songs, "song")}. ${found}${deaf}`;
  return `Got to know ${l.studied.toLocaleString()} of ${plural(l.songs, "song")}. ${found}${l.on ? ` About ${Math.max(1, Math.round((l.songs - l.studied) * 2.5 / 60))} min to go.` : ""}${deaf}`;
}
setInterval(async () => { if ($("#listening") && !document.hidden) { const l = await api("listening").catch(() => null); if (l && $("#listening")) $("#listening").textContent = listeningText(l); } }, 5000);
const NAMES = { takeout: "Import", sync: "Sync", genres: "Genre lookup" };
function jobText(job) {
  const r = job.result || {}, out = [];
  if (job.name === "takeout") {
    out.push(`Added ${plural(r.plays_added, "play")} and ${plural(r.songs_added, "new song")}.`);
    if (r.plays_already_there) out.push(`${plural(r.plays_already_there, "play")} were already here.`);
    if (r.skipped_videos) out.push(`Left out ${plural(r.skipped_videos, "video")} that didn't look like music.`);
    if (r.deleted_plays) out.push(`Left out ${plural(r.deleted_plays, "play")} of songs you deleted.`);
    if (r.unnamed_playlist_songs) out.push(`${plural(r.unnamed_playlist_songs, "playlist song")} had no name in the export. Connecting YouTube Music brings those in.`);
  } else if (job.name === "sync") {
    out.push(`Read ${plural(r.liked, "liked song")} and ${plural(r.playlists, "playlist")}. Added ${plural(r.songs_added, "new song")} and ${plural(r.plays_added, "play")}.`);
    if (r.unreadable_playlists?.length) out.push(`Couldn't read: ${r.unreadable_playlists.join(", ")}.`);
  }
  const g = job.name === "genres" ? r : r.genres;
  if (g?.artists_checked) out.push(`Found genres for ${g.artists_found} of ${plural(g.artists_checked, "artist")}.`);
  else if (job.name === "genres") out.push("No artists are missing a genre.");
  if (r.genre_problem) out.push(r.genre_problem);
  return out.join(" ");
}
let jobWasRunning = false;
async function watchJob() {
  clearTimeout(jobTimer);
  if (!$("#job")) return;
  const job = await api("job");
  const box = $("#job");
  if (!box) return;
  if (job.running) {
    jobWasRunning = true;
    box.innerHTML = html`<p class="status">${NAMES[job.name]} is running. ${job.text}.</p>`;
    jobTimer = setTimeout(() => watchJob().catch((e) => toast(e.message)), 900);
  } else {
    if (job.name) box.innerHTML = html`<p class="status ${job.error ? "bad" : ""}">${job.error || `${NAMES[job.name]} finished. ${jobText(job)}`}</p>`;
    if (jobWasRunning) { jobWasRunning = false; rating.song = null; known.clear(); await refresh(); if (location.hash === "#setup") setupPage(); }
  }
}

// ---------- what buttons do ----------
const actions = {
  async star(el) {
    const id = Number(el.closest(".stars").dataset.song), n = Number(el.dataset.n);
    await change([id], { rating: known.get(id)?.rating === n ? 0 : n });
    if (page() === "rate" && rating.song?.id === id) drawRate();
    popStars(id, known.get(id).rating);
  },
  async favorite(el) { const id = Number(el.dataset.song); await change([id], { favorite: !known.get(id)?.favorite }); },
  async tag(el) {
    const id = Number(el.dataset.song), tag = Number(el.dataset.tag), on = known.get(id).tags.includes(tag);
    await change([id], on ? { remove_tags: [tag] } : { add_tags: [tag] });
    for (const chip of $$(`.chip[data-song="${id}"][data-tag="${tag}"]`)) chip.setAttribute("aria-pressed", !on);
  },
  trip(el) {
    trip.setMode(el.dataset.mode);
    saved.set("trip", trip.mode);
    drip.set();
    for (const chip of $$("[data-act=trip]")) chip.setAttribute("aria-pressed", chip === el);
    const spot = el.getBoundingClientRect();
    trip.ripple(spot.x + spot.width / 2, spot.y + spot.height / 2);
  },
  "open-now": openNow,
  async "phone-jump"(el) { // sends the rest of the list again from there, which every version understands
    const rest = onPhone.slice(Number(el.dataset.i));
    await send(rest, { said: `Playing ${rest[0].title}` });
  },
  "close-now"() { if (before) history.back(); else location.replace("#home"); },
  drive() {
    if (driving && page() === "now") { setDriving(false); if (!playing()) actions["close-now"](); return; }
    if (!driving) setDriving(true);
    openNow();
  },
  "play-finds": (el) => play(finds.songs, { to: target(el) }),
  async "find-music"() {
    const button = $("#find-music");
    if (button) { button.disabled = true; button.textContent = "Looking for music"; }
    try {
      const { added } = await api("discovery/find", { method: "POST" });
      toast(added ? `Found ${plural(added, "new song")}` : "Nothing new turned up this time");
    } finally { if (page() === "discover") await discoverPage(); }
  },
  async surprise() {
    shelf ||= await api("home");
    keep(shelf.crates.flatMap((c) => c.songs));
    const all = shelf.crates.flatMap((c) => c.songs);
    return playMix(all[Math.floor(Math.random() * all.length)] || shelf.latest);
  },
  "play-one": (el) => playMix(known.get(Number(el.dataset.song)), target(el)),
  "start-mix": (el) => startMix(target(el)),
  "deck-to-phone": () => send(deck.queue.slice(deck.index), { said: `Moved ${deck.song.title} to ${deviceName()}` }),
  async "to-here"() {
    const video = now.song.video_id, at = now.position_seconds || 0, i = onPhone.findIndex((s) => s.video_id === video);
    const song = now.library_song || { video_id: video, title: now.song.title, artist: now.song.artists, artists: [now.song.artists], duration: now.duration_seconds };
    if (now.is_playing) now = await api(`devices/${device}/control`, { method: "POST", body: { action: "pause" } });
    now.at = performance.now();
    drawPlayer();
    if (i >= 0) return void await deck.load(onPhone, { start: i, at });
    const token = await deck.load([song], { at, mixOf: song.id });
    if (song.id) deck.extend((await buildMix(song.id)).items.map((m) => m.song), token);
  },
  async "new-mix"(el) { el.disabled = true; el.textContent = "Mixing"; await buildMix(mix.seed.id); await mixPage(mix.seed.id); },
  async "save-mix"() {
    const name = await ask("Name this playlist", `Like ${mix.seed.title}`);
    if (!name) return;
    const songs = [{ id: mix.seed.id }, ...mix.items.map((i) => i.new ? i.song : { id: i.song.id })];
    location.hash = `playlist/${(await api("mix/save", { method: "POST", body: { name, songs } })).id}`;
  },
  "play-from": (el) => { const i = list.songs.findIndex((s) => s.id === Number(el.dataset.song)); return play(list.songs, { to: target(el), start: i }); },
  "play-list": (el) => play(list.songs, { to: target(el) }),
  "next-song": () => advance({ skipped: !rating.song.rating }),
  async "delete-rated"() {
    const song = rating.song;
    const undo = await deleteSongs([song.id]);
    await advance();
    rating.history.pop();
    if (rating.history.length === 0) drawRate(); // no Back button to a deleted song
    toast(`Deleted ${song.title}`, async () => { await undo(); goBack(song.id); });
  },
  back() { goBack(rating.history.pop()); },
  "open-song": (el) => songSheet(Number(el.dataset.song)),
  close: () => sheet.close(),
  "see-mix"(el) { if (sheet.open) sheet.close(); location.hash = `mix/${el.dataset.song}`; },

  "cancel-ask": () => $("#ask").close(""),
  preset: (el) => pickRange({ preset: el.dataset.preset }),
  async step(el) { // the same length of time, just before or after
    const [from, to] = currentRange(), span = to - from + 1, by = Number(el.dataset.by), year = /^y(\d{4})$/.exec(time.pick.preset);
    if (year) return pickRange({ preset: `y${Number(year[1]) + by}` });
    const start = Math.max(time.first, Math.min(from + span * by, time.last - span + 1));
    await pickRange({ preset: "custom", from: toIso(start), to: toIso(start + span - 1) });
  },
  async "clear-filters"() { lib.filters = { sort: lib.filters.sort }; await libraryPage(); },
  "range-library"(el) { lib.filters = { sort: "plays", played: el.dataset.range }; location.hash = "library"; },
  artist(el) { lib.filters = { q: el.dataset.name, sort: "plays" }; location.hash = "library"; },
  async "play-card"(el) { const { songs } = await api(`playlists/${el.dataset.id}`); keep(songs); await play(songs, { to: target(el) }); },
  async "delete-song"(el) {
    const id = Number(el.dataset.song), song = known.get(id), undo = await deleteSongs([id]);
    if (sheet.open) sheet.close();
    rating.queue = rating.queue.filter((s) => s.id !== id);
    if (rating.song?.id === id) rating.song = null;
    if (page() === "library") { // take out the one row, so the list keeps its place
      lib.songs = lib.songs.filter((s) => s.id !== id);
      lib.picked.delete(id);
      $(`#songs [data-row="${id}"]`)?.remove();
      lib.total--; info.songs--; showTotal();
    } else await route();
    toast(`Deleted ${song.title}`, async () => { await undo(); await route(); });
  },
  async "bulk-delete"() {
    if (!lib.picked.size) return toast("Select some songs first.");
    const undo = await deleteSongs([...lib.picked]), count = plural(lib.picked.size, "song");
    lib.picked.clear();
    rating.song = null; rating.queue = [];
    await refresh();
    await loadLibrary(true);
    toast(`Deleted ${count}`, async () => { await undo(); await route(); });
  },
  async restore(el) {
    await api("deleted/restore", { method: "POST", body: el.dataset.playlist ? { playlists: [el.dataset.playlist] } : { songs: [Number(el.dataset.id)] } });
    await refresh(); await setupPage();
    toast(el.dataset.playlist ? "It comes back with the next sync" : "Back in your library");
    $("#deleted").open = true;
  },
  async "save-genre"(el) { await change([Number(el.dataset.song)], { genre: $("#genre").value }); toast("Genre saved"); await refresh(); },
  async "save-artist-genre"(el) { const r = await api("artists/genre", { method: "POST", body: { song_id: Number(el.dataset.song), genre: $("#genre").value } }); toast(`Genre saved for ${plural(r.changed, "song")}`); sheet.close(); await refresh(); await route(); },
  async "pick-mode"() { lib.picking = !lib.picking; lib.picked.clear(); await libraryPage(); },
  async "pick-all"() { lib.songs.forEach((s) => lib.picked.add(s.id)); await loadLibraryRows(); },
  more: () => loadLibrary(false),
  async flag(el) { const k = el.dataset.flag; lib.filters[k] = !lib.filters[k]; el.setAttribute("aria-pressed", lib.filters[k]); await loadLibrary(true); },
  async "bulk-genre"() { if (!lib.picked.size) return toast("Select some songs first."); const genre = await ask("Genre for the selected songs"); if (genre) await bulk({ genre }, `set to ${genre}`); },
  "new-playlist": () => rulesSheet(), "edit-rules": () => rulesSheet(list),
  async reshuffle() { await api(`playlists/${list.id}`, { method: "PATCH", body: { reshuffle: true } }); await playlistPage(list.id); },
  async "rename-list"() { const name = await ask("Rename playlist", list.name); if (name) { await api(`playlists/${list.id}`, { method: "PATCH", body: { name } }); await playlistPage(list.id); } },
  async "copy-list"() { const name = await ask("Name for your copy", `${list.name} copy`, "Make copy"); if (name) location.hash = `playlist/${(await api("playlists", { method: "POST", body: { name, copy_of: list.id } })).id}`; },
  async "delete-list"() { if (await sure(`Delete ${list.name}?`, `Your songs and ratings stay.${list.kind === "youtube" ? " It also stays on YouTube Music, but Groovemelt will stop bringing it in." : ""}`, "Delete playlist")) { await api(`playlists/${list.id}`, { method: "DELETE" }); location.hash = "playlists"; } },
  async move(el) {
    const from = Number(el.dataset.i), to = from + Number(el.dataset.by), ids = list.songs.map((s) => s.id);
    if (to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await api(`playlists/${list.id}`, { method: "PATCH", body: { songs: ids } });
    await playlistPage(list.id);
    $(`[data-act=move][data-i="${to}"][data-by="${el.dataset.by}"]`)?.focus();
  },
  async remove(el) {
    const order = list.songs.map((s) => s.id), song = list.songs[Number(el.dataset.i)], id = list.id;
    await api(`playlists/${id}`, { method: "PATCH", body: { remove: [song.id] } });
    await playlistPage(id);
    toast(`Removed ${song.title}`, async () => { await api(`playlists/${id}`, { method: "PATCH", body: { songs: order } }); await route(); });
  },
  async send(el, fresh = false) {
    el.disabled = true; el.textContent = "Saving";
    try {
      const r = await api(`devices/${device}/send/${list.id}`, { method: "POST", body: { fresh } });
      if (r.extra && await sure("Save a fresh copy?", `Metrolist's copy still has ${plural(r.extra, "song")} that this playlist no longer includes, and it doesn't let other apps remove songs. You can delete the old copy in Metrolist afterwards.`, "Save fresh copy", false)) return await actions.send(el, true);
      toast(r.updated ? (r.added ? `Added ${plural(r.added, "song")} in Metrolist` : "Metrolist is already up to date") : `Saved ${plural(r.added, "song")} to Metrolist`);
    } finally { await playlistPage(list.id); }
  },
  async control(el) { now = await api(`devices/${device}/control`, { method: "POST", body: { action: el.dataset.do } }); now.at = performance.now(); drawPlayer(); setTimeout(poll, 1200); },
  async adopt() { const song = await api(`devices/${device}/adopt`, { method: "POST" }); keep([song]); toast("Added to your library"); await poll(); await songSheet(song.id); },
  async sync() { await api("sync", { method: "POST" }); jobWasRunning = true; await watchJob(); scrollTo(0, 0); },
  async genres() { await api("genres", { method: "POST" }); jobWasRunning = true; await watchJob(); scrollTo(0, 0); },
  async disconnect() { if (await sure("Disconnect YouTube Music?", "Everything already imported stays.", "Disconnect")) { await api("youtube", { method: "DELETE" }); await refresh(); await setupPage(); } },
  async "remove-device"(el) { if (await sure("Remove this device?", "You'll need a new token from Metrolist to add it again.", "Remove")) { await api(`devices/${el.dataset.id}`, { method: "DELETE" }); now = null; await refresh(); drawPlayer(); await setupPage(); } },
  async "rename-tag"(el) { const name = await ask("Rename scenario", tagName(Number(el.dataset.id))); if (name) { await api(`tags/${el.dataset.id}`, { method: "PATCH", body: { name } }); await refresh(); await setupPage(); } },
  async "delete-tag"(el) { if (await sure(`Delete ${tagName(Number(el.dataset.id))}?`, "Playlists built only on it go too. Your songs and ratings stay.", "Delete scenario")) { await api(`tags/${el.dataset.id}`, { method: "DELETE" }); await refresh(); await setupPage(); } },
  async logout() { await api("logout", { method: "POST" }); start(); },
};
async function loadLibraryRows() { $("#songs").innerHTML = html`${lib.songs.map((s) => songRow(known.get(s.id), { pick: true }))}`; await drawBulk(); }
const guard = (work) => Promise.resolve().then(work).catch((error) => toast(error.message));

document.addEventListener("click", (e) => { for (const menu of $$("details.menu[open]")) if (!e.target.closest("summary") || !menu.contains(e.target)) menu.open = false; });
document.addEventListener("click", (e) => { const el = e.target.closest("[data-act]"); if (el && !el.disabled) guard(() => actions[el.dataset.act](el)); });

const forms = {
  async takeout(form) {
    const button = $("button", form), data = new FormData(form);
    button.disabled = true; button.textContent = "Uploading";
    try { await api("import/takeout", { method: "POST", form: data }); jobWasRunning = true; await watchJob(); scrollTo(0, 0); }
    finally { button.disabled = false; button.textContent = "Import history"; }
  },
  async youtube(form) { const button = $("button", form); button.disabled = true; try { await api("youtube", { method: "POST", body: { session: form.session.value } }); form.reset(); await refresh(); jobWasRunning = true; await setupPage(); scrollTo(0, 0); } finally { button.disabled = false; } },
  async device(form) { const button = $("button", form); button.disabled = true; try { const { id } = await api("devices", { method: "POST", body: Object.fromEntries(new FormData(form)) }); device = id; saved.set("device", id); toast("Connected to Metrolist"); await refresh(); await setupPage(); await poll(); } finally { button.disabled = false; } },
  async tag(form) { await api("tags", { method: "POST", body: { name: form.elements.name.value } }); await refresh(); await setupPage(); toast("Scenario added"); },
  async details(form) {
    const r = await api(`songs/${form.dataset.song}/details`, { method: "PUT", body: Object.fromEntries(new FormData(form)) });
    keep([r.song]); sheet.close(); toast(r.merged ? "Merged with the song you already had" : "Changes saved");
    if (rating.song?.id === Number(form.dataset.song)) rating.song = r.song;
    await route();
  },
  async rules(form) {
    const data = new FormData(form), number = (k) => Number(data.get(k)) || undefined;
    const made = { tags: data.getAll("tags").map(Number), genres: data.getAll("genres"), min_rating: number("min_rating"), favorite: data.has("favorite") || undefined, not_played_days: number("not_played_days"), sort: data.get("sort"), limit: number("limit") || 100 };
    const id = form.dataset.id;
    if (id) { await api(`playlists/${id}`, { method: "PATCH", body: { name: data.get("name"), rules: { ...list.rules, ...made } } }); sheet.close(); await playlistPage(id); }
    else { const r = await api("playlists", { method: "POST", body: { name: data.get("name"), rules: data.has("empty") ? undefined : made } }); sheet.close(); location.hash = `playlist/${r.id}`; }
  },
  async signin(form) {
    try { await api("login", { method: "POST", body: { password: form.password.value } }); await start(); }
    catch (error) { $("#problem").textContent = error.message; }
  },
};
document.addEventListener("submit", (e) => { if (!e.target.dataset.form) return; e.preventDefault(); guard(() => forms[e.target.dataset.form](e.target)); });

async function addToPlaylist(value, ids) {
  if (value === "new") { const name = await ask("Name the playlist", "", "Create playlist"); if (!name) return; await api("playlists", { method: "POST", body: { name, songs: ids } }); return toast(`Added to ${name}`); }
  const r = await api(`playlists/${value}`, { method: "PATCH", body: { add: ids } });
  toast(r.added ? `Added ${plural(r.added, "song")}` : "Already in that playlist");
}
document.addEventListener("change", (e) => guard(async () => {
  const el = e.target, d = el.dataset;
  if ((el.id === "from" || el.id === "to") && time.line) {
    if (!el.value) return;
    let a = $("#from").value, b = $("#to").value;
    if (a > b) { if (el.id === "from") b = a; else a = b; }
    await pickRange({ preset: "custom", from: a, to: b });
  }
  else if (d.filter) { lib.filters[d.filter] = el.value; await loadLibrary(true); }
  else if (d.pick) { const id = Number(d.pick); lib.picked[el.checked ? "add" : "delete"](id); el.closest("li").classList.toggle("picked", el.checked); $(".bulk b").textContent = `${plural(lib.picked.size, "song")} selected`; }
  else if (d.add && el.value) { const value = el.value; el.value = ""; await addToPlaylist(value, [Number(d.add)]); }
  else if (d.bulk && el.value) {
    const value = el.value; el.value = "";
    if (d.bulk === "add_tag") await bulk({ add_tags: [Number(value)] }, `added to ${tagName(Number(value))}`);
    if (d.bulk === "rating") await bulk({ rating: Number(value) }, `rated ${plural(Number(value), "star")}`);
    if (d.bulk === "playlist") { if (!lib.picked.size) return toast("Select some songs first."); await addToPlaylist(value, [...lib.picked]); await drawBulk(); }
  }
  else if (d.change === "mode") { rating.mode = el.value; saved.set("mode", el.value); rating.song = null; rating.queue = []; rating.history = []; await ratePage(); }
  else if (d.change === "device") { device = Number(el.value); saved.set("device", device); await poll(); if (page() === "playlist") await route(); }
  else if (d.change === "discovery") {
    await api("discovery", { method: "PATCH", body: { on: el.checked } });
    info.discovery = el.checked;
    if (page() === "mix") { await buildMix(mix.seed.id); return void await mixPage(mix.seed.id); }
    await discoverPage();
    if (el.checked && !finds.songs.length) await actions["find-music"]();
  }
  else if (d.change === "play-on") { saved.set("playOn", el.value); hereForNow = false; toast(el.value === "here" ? "Songs play in Groovemelt on this phone" : "Songs play in Metrolist on this phone"); }
  else if (d.change === "listening") await api("listening", { method: "PATCH", body: { on: el.checked } });
  else if (d.change === "auto-sync") await api("youtube", { method: "PATCH", body: { auto: el.checked } });
  else if (d.change === "log") await api(`devices/${d.id}`, { method: "PATCH", body: { log_plays: el.checked } });
  else if (d.change === "empty") $("#rule-fields").style.display = el.checked ? "none" : "grid";
}));
let typing;
document.addEventListener("input", (e) => { if (e.target.id === "q") { clearTimeout(typing); typing = setTimeout(() => guard(() => { lib.filters.q = e.target.value; return loadLibrary(true); }), 220); } });

document.addEventListener("keydown", (e) => {
  if (page() !== "rate" || !rating.song || sheet.open || $("#ask").open || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const id = rating.song.id, key = e.key.toLowerCase();
  if (/^[1-5]$/.test(key)) guard(async () => { await change([id], { rating: Number(key) }); drawRate(); popStars(id, Number(key)); });
  else if (key === "f" && !e.target.closest("#deck")) guard(async () => { await change([id], { favorite: !known.get(id).favorite }); });
  else if (key === "p") guard(() => playMix(known.get(id)));
  else if (key === "d") guard(() => actions["delete-rated"]());
  else if (key === "enter" && !e.target.closest("button, a")) guard(() => actions["next-song"]());
});

// ---------- pages ----------
const PAGES = { home: ["Home", homePage], library: ["Library", libraryPage], playlists: ["Playlists", playlistsPage], rate: ["Rate", ratePage], discover: ["Discover", discoverPage], stats: ["Stats", statsPage], setup: ["Setup", setupPage] };
const page = () => location.hash.slice(1).split("/")[0] || "home";
const draw = (content) => { $("main").innerHTML = content; };
function showMetrolist() { const part = $("#metrolist"); if (!part) return; if (!info.devices.length) $("details", part).open = true; part.scrollIntoView(); }
let lastHash = null;
let shown = null; // the page under the Now Playing screen
async function route() {
  if (!$("main")) return;
  const name = page();
  if (name === "now") {
    if (!shown) { location.replace("#home"); return; } // opened by address with nothing on yet
    document.body.dataset.page = "now";
    return stage.enter();
  }
  stage.leave();
  document.body.dataset.page = name;
  before = location.hash || "#home";
  shown = before;
  for (const a of $$("nav a")) a.toggleAttribute("aria-current", a.hash.slice(1) === (name === "playlist" ? "playlists" : name));
  await refresh();
  const id = Number(location.hash.split("/")[1]);
  if (name === "playlist") await playlistPage(id); else if (name === "mix") await mixPage(id); else await (PAGES[name] || PAGES.home)[1]();
  if (location.hash === "#setup/metrolist") showMetrolist();
  else if (lastHash !== location.hash) scrollTo(0, 0);
  lastHash = location.hash;
}
addEventListener("hashchange", () => guard(() => drip.over(route)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && page() === "now" && !document.fullscreenElement && !document.querySelector("dialog[open]")) actions["close-now"](); });

async function start() {
  const root = $("#app");
  let session;
  try { session = await api("session"); } catch (error) {
    root.innerHTML = html`<div class="signin"><div class="record spin"><div class="disc">${vinyl(LANES)}<img class="art" alt="" src="icon.svg"></div><span class="sheen"></span></div><form><h1>Groovemelt</h1><p>${error.message}</p><button type="button" class="btn main" id="retry">Try again</button></form></div>`;
    $("#retry").onclick = start; return;
  }
  // YouTube refuses most songs when the page's address is a number, so use this computer's name for itself.
  if (!android && session.same_computer && /^[\d.]+$|^\[/.test(location.hostname)) return void location.replace(`${location.protocol}//localhost:${location.port}${location.pathname}${location.hash}`);
  if (!session.signed_in) {
    root.innerHTML = html`<div class="signin"><div class="record spin"><div class="disc">${vinyl(LANES)}<img class="art" alt="" src="icon.svg"></div><span class="sheen"></span></div><form data-form="signin"><h1>Groovemelt</h1><label class="field">${session.has_password ? "Password" : "Create a password"}<input type="password" name="password" required autocomplete="${session.has_password ? "current-password" : "new-password"}" minlength="${session.has_password ? 1 : 8}"></label>${!session.has_password && html`<p class="quiet">You'll use it once on each device. At least 8 characters.</p>`}<p id="problem" role="alert" style="color:#ff9a88"></p><button class="btn main">${session.has_password ? "Sign in" : "Get started"}</button></form></div>`;
    $("input", root).focus(); return;
  }
  root.innerHTML = html`<div class="frame"><nav aria-label="Main"><span class="name">Groovemelt</span>${Object.entries(PAGES).map(([key, [label]]) => html`<a href="#${key}">${icon(key)}${label}</a>${key === "discover" && html`<button data-act="drive">${icon("drive")}Drive</button>`}`)}</nav><main></main></div>
    <section id="stage" aria-label="Now playing" hidden></section><aside id="deck" aria-label="Player" hidden></aside><div id="player" hidden></div>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="wax" viewBox="0 0 400 400">${vinyl(LANES)}</symbol></svg>`;
  shown = null;
  stage = new Stage($("#stage"), { html, icon, cover, stars, heart, saved, toast, trip, calm, playing, later, picks: drivePicks, places: ["home", "library", "playlists", "setup"].map((key) => [key, PAGES[key][0]]), record: (song) => record(song, true, true), feel: (id) => api(`songs/${id}/feel`) });
  deck?.close();
  deck = new Deck($("#deck"), {
    html, icon, cover, stars, heart, phone, toast, saved,
    changed: () => { document.title = deck?.song && deck.playing ? `${deck.song.title}, ${deck.song.artist}` : "Groovemelt"; drawPlayer(); },
    alternates: (song) => api(`alternates?${new URLSearchParams({ video_id: song.video_id, title: song.title, artist: song.artist })}`).then((r) => r.videos).catch(() => []),
    async played(song, at, total) {
      const { song: now } = await api("plays", { method: "POST", body: { video_id: song.video_id, title: song.title, artist: song.artist, album: song.album, duration: total, position: at } }).catch(() => ({}));
      if (!now) return;
      keep([now]);
      deck.queue.forEach((s, i) => { if (s.video_id === song.video_id) deck.queue[i] = now; });
      if (!song.id && deck.song === now) deck.draw();
    },
  });
  await guard(route);
  poll();
}
start();
if ("serviceWorker" in navigator && !window.groovemeltDemo) navigator.serviceWorker.register("sw.js").catch(() => {});
