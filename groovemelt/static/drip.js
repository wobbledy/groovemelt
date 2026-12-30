// Melting, for the "Melting" look. Titles, covers and records sag and run, and each page slides off the screen like
// warm wax when you leave it. Small text is never touched, so everything can still be read.

const SVG = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="sag" x="-5%" y="-10%" width="110%" height="150%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".028 .004" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="A" yChannelSelector="R"/></filter>
  <filter id="sag-art" x="-5%" y="-5%" width="110%" height="130%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".022 .006" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="26" xChannelSelector="A" yChannelSelector="G"/></filter>
  <filter id="run" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".016 .0012" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="A" yChannelSelector="R"/></filter></svg>`;

export class Drip {
  constructor(calm) { this.calm = calm; }
  get on() { return !this.halted && document.documentElement.dataset.trip === "melting" && !this.calm.matches; }
  halt(on) { this.halted = on; this.set(); }
  set() {
    clearInterval(this.timer);
    document.documentElement.classList.toggle("melting", this.on);
    if (!this.on) return;
    if (!document.getElementById("sag")) document.body.insertAdjacentHTML("beforeend", SVG);
    const map = document.querySelector("#sag feDisplacementMap"), noise = document.querySelector("#sag feTurbulence");
    this.timer = setInterval(() => { // slow enough for a phone, and smooth enough for wax
      if (document.hidden) return;
      const t = performance.now() / 1000;
      map.setAttribute("scale", (30 + 15 * Math.sin(t * 0.7)).toFixed(1));
      noise.setAttribute("baseFrequency", `${(0.028 + 0.004 * Math.sin(t * 0.23)).toFixed(4)} ${(0.004 + 0.0015 * Math.sin(t * 0.31)).toFixed(5)}`);
    }, 70);
  }
  // Runs a change of page, melting the old one away over the new.
  async over(change) {
    if (!this.on || !document.startViewTransition || document.hidden) return change();
    let failed;
    const map = document.querySelector("#run feDisplacementMap"), view = document.startViewTransition(() => Promise.resolve(change()).catch((error) => { failed = error; }));
    view.ready.then(() => {
      const start = performance.now(), step = (now) => { const part = Math.min(1, (now - start) / 950); map.setAttribute("scale", (part * part * innerHeight * 1.5).toFixed(0)); if (part < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }).catch(() => {});
    view.finished.catch(() => {});
    await view.updateCallbackDone;
    if (failed) throw failed;
  }
}
