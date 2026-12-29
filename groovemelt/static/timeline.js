// A timeline of plays with a draggable window. Days are whole numbers counted from 1970, so date math stays simple.
export const toNumber = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 864e5);
export const toIso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const format = (n, options) => new Date(n * 864e5).toLocaleDateString(undefined, { timeZone: "UTC", ...options });
export const longDate = (n) => format(n, { month: "short", day: "numeric", year: "numeric" });

export function rangeText(from, to) {
  if (from === to) return longDate(from);
  const sameYear = toIso(from).slice(0, 4) === toIso(to).slice(0, 4);
  return `${sameYear ? format(from, { month: "short", day: "numeric" }) : longDate(from)} to ${longDate(to)}`;
}

// Groups days into bars: by day for short stretches, then by week, then by month.
export function group(plays, from, to) {
  const span = to - from + 1, unit = span <= 62 ? "day" : span <= 430 ? "week" : "month", bars = [];
  let key = null;
  for (let n = from; n <= to; n++) {
    const next = unit === "day" ? n : unit === "week" ? Math.floor((n + 3) / 7) : toIso(n).slice(0, 7);
    if (next !== key) { bars.push({ from: n, to: n, plays: 0 }); key = next; }
    const bar = bars[bars.length - 1];
    bar.to = n;
    bar.plays += plays.get(n) || 0;
  }
  for (const bar of bars) bar.label = unit === "month" ? format(bar.from, { month: "long", year: "numeric" }) : rangeText(bar.from, bar.to);
  return { unit, bars };
}

export class Timeline {
  /** options: plays (Map of day to count), first, last, from, to, moving(from, to), settled(from, to) */
  constructor(root, options) {
    Object.assign(this, options, { root });
    this.total = this.last - this.first + 1;
    const count = Math.min(this.total, Math.max(24, Math.floor(root.clientWidth / 7)));
    const heights = Array(count).fill(0);
    for (const [n, plays] of this.plays) if (n >= this.first && n <= this.last) heights[Math.floor((n - this.first) * count / this.total)] += plays;
    const peak = Math.max(1, ...heights);
    // Square root keeps quiet months visible beside very busy ones.
    const bars = heights.map((h) => `<i style="height:${h ? Math.max(4, Math.sqrt(h / peak) * 100).toFixed(1) : 1}%"></i>`).join("");
    root.innerHTML = `<div class="tl-area"><div class="tl-bars">${bars}</div><div class="tl-bars tl-lit">${bars}</div>
      <div class="tl-window"></div>
      <div class="tl-handle" role="slider" tabindex="0" data-end="from" aria-label="Start date"></div>
      <div class="tl-handle" role="slider" tabindex="0" data-end="to" aria-label="End date"></div></div>
      <div class="tl-ticks" aria-hidden="true">${this.ticks()}</div>`;
    this.area = root.querySelector(".tl-area");
    this.lit = root.querySelector(".tl-lit");
    this.window = root.querySelector(".tl-window");
    [this.start, this.end] = root.querySelectorAll(".tl-handle");
    this.area.addEventListener("pointerdown", (e) => this.grab(e));
    this.area.addEventListener("keydown", (e) => this.key(e));
    this.paint();
  }

  ticks() {
    const marks = [], years = this.total > 550;
    for (let n = this.first; n <= this.last; n++) {
      const iso = toIso(n);
      if (years ? iso.endsWith("-01-01") : this.total > 45 ? iso.endsWith("-01") : (n - this.first) % 7 === 0) marks.push([n, years ? iso.slice(0, 4) : this.total > 45 ? format(n, { month: "short" }) : format(n, { month: "short", day: "numeric" })]);
    }
    const step = Math.ceil(marks.length / Math.max(2, Math.floor(this.root.clientWidth / 58)));
    return marks.filter((_, i) => i % step === 0).filter(([n]) => (n - this.first) / this.total < 0.95)
      .map(([n, text]) => `<span style="left:${((n - this.first) / this.total * 100).toFixed(2)}%">${text}</span>`).join("");
  }

  set(from, to) {
    this.from = Math.max(this.first, Math.min(from, this.last));
    this.to = Math.max(this.from, Math.min(to, this.last));
    this.paint();
  }

  paint() {
    const left = (this.from - this.first) / this.total * 100, right = (this.to - this.first + 1) / this.total * 100;
    this.lit.style.clipPath = `inset(0 ${100 - right}% 0 ${left}%)`;
    Object.assign(this.window.style, { left: `${left}%`, width: `${right - left}%` });
    this.start.style.left = `${left}%`;
    this.end.style.left = `${right}%`;
    for (const [handle, value, min, max] of [[this.start, this.from, this.first, this.to], [this.end, this.to, this.from, this.last]]) {
      handle.setAttribute("aria-valuemin", min);
      handle.setAttribute("aria-valuemax", max);
      handle.setAttribute("aria-valuenow", value);
      handle.setAttribute("aria-valuetext", longDate(value));
    }
  }

  dayAt(x) {
    const box = this.area.getBoundingClientRect();
    return this.first + Math.max(0, Math.min(this.total - 1, Math.floor((x - box.left) / box.width * this.total)));
  }

  grab(e) {
    if (e.button) return;
    const box = this.area.getBoundingClientRect(), x = e.clientX - box.left;
    const at = (n) => (n - this.first) / this.total * box.width;
    const toStart = Math.abs(x - at(this.from)), toEnd = Math.abs(x - at(this.to + 1)), reach = e.pointerType === "touch" ? 26 : 12;
    const held = this.dayAt(e.clientX), was = [this.from, this.to];
    let mode;
    if (Math.min(toStart, toEnd) <= reach) mode = toStart < toEnd || (toStart === toEnd && x < at(this.from)) ? "from" : "to";
    else if (held >= this.from && held <= this.to && this.to - this.from + 1 < this.total) mode = "move";
    else mode = "new";
    e.preventDefault();
    this.area.setPointerCapture(e.pointerId);
    this.area.classList.add("dragging");
    (mode === "from" ? this.start : mode === "to" ? this.end : this.area).focus?.({ preventScroll: true });
    const move = (event) => {
      const n = this.dayAt(event.clientX);
      if (mode === "from") this.set(Math.min(n, this.to), this.to);
      else if (mode === "to") this.set(this.from, Math.max(n, this.from));
      else if (mode === "new") this.set(Math.min(held, n), Math.max(held, n));
      else {
        const shift = Math.max(this.first - was[0], Math.min(this.last - was[1], n - held));
        this.set(was[0] + shift, was[1] + shift);
      }
      this.moving(this.from, this.to);
    };
    const done = (event) => {
      this.area.classList.remove("dragging");
      this.area.removeEventListener("pointermove", move);
      this.area.removeEventListener("pointerup", done);
      this.area.removeEventListener("pointercancel", done);
      // A plain tap away from the window moves it there instead of shrinking it to one day.
      if (mode === "new" && this.from === this.to && event.type === "pointerup") {
        const span = Math.min(was[1] - was[0], this.total - 1), from = Math.max(this.first, Math.min(held - Math.floor(span / 2), this.last - span));
        if (span < this.total - 1) this.set(from, from + span); else this.set(...was);
      }
      if (event.type === "pointercancel") this.set(...was);
      this.settled(this.from, this.to);
    };
    this.area.addEventListener("pointermove", move);
    this.area.addEventListener("pointerup", done);
    this.area.addEventListener("pointercancel", done);
  }

  key(e) {
    const end = e.target.dataset.end;
    if (!end) return;
    const size = e.shiftKey ? 7 : 1;
    const step = { ArrowLeft: -size, ArrowDown: -size, ArrowRight: size, ArrowUp: size, PageDown: -30, PageUp: 30, Home: -1e6, End: 1e6 }[e.key];
    if (!step) return;
    e.preventDefault();
    if (end === "from") this.set(Math.min(this.from + step, this.to), this.to); else this.set(this.from, Math.max(this.to + step, this.from));
    this.settled(this.from, this.to);
  }
}
