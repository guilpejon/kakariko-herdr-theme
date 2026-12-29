// Birds far off, crossing the strip of sky over the mountains, there and back, with a rest out of sight at each end.
// Only in clear weather, from dawn to sunset: at night they sleep, in rain and snow they shelter.
// The peaks and the big trees are drawn again over them, so they pass behind (pictures: workshop/oiseaux.py).
import { div, image, walk } from "./zoom.js";
import { frame } from "./betes.js";
const DIR = "mods/kakariko/art/oiseaux";
const SKIES = ["aube", "jour", "soir"]; // the skies that have birds; each has its own pictures
const WEST = 1590, EAST = 4400; // behind the big tree by the Hall of Echoes, and past the edge of the map
const CREST = { x: 1480, w: 2864, h: 64, n: 3 }; // the skyline, in n pictures side by side
// y: how high they may fly; speed: map px a second; rest: seconds out of sight;
// birds: [behind the leader, to the side, size]
const FLOCKS = [
  { y: [24, 34], speed: 27, rest: [6, 24], birds: [[0, 0, 1], [19, -9, 0.95], [20, 10, 0.95], [39, -16, 0.9], [41, 19, 0.9]] },
  { y: [14, 40], speed: 20, rest: [10, 40], birds: [[0, 0, 0.75], [21, 6, 0.7]] },
  { y: [12, 34], speed: 33, rest: [15, 60], birds: [[0, 0, 0.9], [25, -8, 0.85], [35, 9, 0.9]] },
];
const BIRD = [19, 11];
const rnd = (a, b) => a + Math.random() * (b - a);
let born = 0;

export const hasBirds = (land) => SKIES.includes(land);

export class Oiseaux {
  constructor() { this.m = null; this.timer = null; }

  watch(cx, on) {
    if (on && !this.timer) this.timer = cx.timer.every(1000, (cx) => {
      const now = Date.now();
      let changed = false;
      (this.m ?? []).forEach((m, i) => { if (now >= m.t1) { this.next(FLOCKS[i], m, now); changed = true; } });
      if (changed) cx.notify();
    });
    else if (!on) {
      if (this.timer) { this.timer.cancel(); this.timer = null; }
      this.m = null; // off stage, a glide cannot be taken up half way: they start afresh
    }
  }

  /** A crossing, then a rest out of sight, then back the other way. */
  next(f, m, now) {
    if (m.flying) { // arrived: turn round, at another height
      const p = [m.b[0], rnd(...f.y)];
      Object.assign(m, { flying: false, west: !m.west, a: p, b: p, t0: now, t1: now + rnd(...f.rest) * 1000 });
      return;
    }
    const b = [m.west ? WEST : EAST, rnd(...f.y)];
    Object.assign(m, { flying: true, a: m.b, b, t0: now, t1: now + (Math.abs(b[0] - m.b[0]) / f.speed) * 1000 });
  }

  /** The birds, then the skyline over them. `away`: the sky is changing, so they fade out first. */
  layer(land, away, busy) {
    if (!this.m) { // the first ones are already on their way
      const id = ++born;
      this.m = FLOCKS.map((f, i) => {
        const p = [rnd(WEST + 300, EAST - 300), rnd(...f.y)];
        return { id: `vol-${id}-${i}`, flying: false, west: Math.random() < 0.5, a: p, b: p, t0: 0, t1: 0 };
      });
    }
    const now = Date.now();
    const flocks = FLOCKS.map((f, i) => {
      const m = this.m[i], k = m.t1 > m.t0 ? Math.min(1, Math.max(0, (now - m.t0) / (m.t1 - m.t0))) : 1;
      const at = [0, 1].map((j) => m.a[j] + (m.b[j] - m.a[j]) * k);
      const w = walk(m.id, at, m.b, m.flying ? m.t1 : 0, now, busy), side = m.west ? "-l" : "";
      return div().absolute().left(w.base[0]).top(w.base[1]).w(0).h(0).child(div().id(m.id).absolute().left(w.inner[0]).top(w.inner[1]).w(0).h(0)
        .transition("left", { duration: w.dur, easing: "linear" }).transition("top", { duration: w.dur, easing: "linear" })
        .children(f.birds.map(([back, across, s], j) => {
          const bw = BIRD[0] * s, bh = BIRD[1] * s, x = (m.west ? back : -back) - bw / 2, y = across - bh / 2;
          const pic = (q) => image(`${DIR}/vol${q}${side}-${land}.png`).absolute().left(0).top(0).w(bw).h(bh);
          // each beats its wings and bobs at its own pace
          return div().id(`${m.id}-${j}${side}`).absolute().left(x).top(y).w(bw).h(bh)
            .loop("top", { from: y - 1.5, to: y + 1.5, period: 1900 + i * 310 + j * 230 })
            .children([0, 1, 2].map((q) => frame(q, 3, 105 + i * 14 + j * 9, pic)));
        })));
    });
    const cw = Math.floor(CREST.w * 2 / CREST.n) / 2; // cut on whole picture px
    const crest = Array.from({ length: CREST.n }, (_, k) => image(`${DIR}/crete-${land}-${k}.webp`).absolute()
      .left(CREST.x + k * cw).top(0).w(k === CREST.n - 1 ? CREST.w - k * cw : cw).h(CREST.h));
    return div().id(`oiseaux-${land}`).absolute().left(0).top(0).w(0).h(0)
      .opacity(away ? 0 : 1).transition("opacity", { duration: 700, easing: "ease-in-out" })
      .children(flocks).children(crest);
  }
}
