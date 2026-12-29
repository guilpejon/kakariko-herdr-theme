// The animals. Each one wanders inside its own ground (x0, y0, x1, y1), pausing between walks.
// Walks are native transitions; walk cycles are native opacity loops, so nothing redraws while they play.
import { div, image, walk } from "./zoom.js";
import { BETES } from "./betes-data.js";
const DIR = "mods/larkwater/art/betes";
const HERD = [
  { id: "epona", sp: "epona", nom: "Epona", area: [1348, 1128, 1440, 1172], speed: 22, run: 78, rest: [5, 14], alt: ["broute"], night: "dort" },
  { id: "cheval2", sp: "cheval", area: [1980, 1252, 2120, 1304], speed: 22, run: 78, rest: [5, 14] },
  { id: "jument", sp: "jument", area: [2838, 948, 2938, 984], speed: 20, rest: [6, 16] },
  { id: "jument2", sp: "jument", area: [2374, 1188, 2514, 1236], speed: 20, rest: [6, 16] },
  { id: "mouton1", sp: "mouton", area: [2762, 416, 2842, 456], speed: 9, rest: [8, 21] },
  { id: "mouton2", sp: "mouton", area: [2824, 354, 2904, 394], speed: 9, rest: [8, 21] },
  { id: "mouton3", sp: "mouton", area: [2706, 408, 2786, 448], speed: 9, rest: [8, 21] },
  { id: "mouton4", sp: "mouton", area: [1798, 996, 1886, 1036], speed: 9, rest: [8, 21] },
  { id: "mouton5", sp: "mouton", area: [1886, 1100, 1966, 1136], speed: 9, rest: [8, 21] },
  { id: "poule1", sp: "poule", area: [194, 1198, 262, 1226], speed: 16, rest: [3, 9], alt: ["picore", "ailes"] },
  { id: "poule2", sp: "poule", area: [382, 796, 462, 820], speed: 16, rest: [3, 9], alt: ["picore", "ailes"] },
  { id: "poussin1", sp: "poussin", area: [180, 1166, 240, 1194], speed: 20, rest: [1, 5] },
  { id: "poussin2", sp: "poussin", area: [184, 1166, 244, 1194], speed: 20, rest: [1, 5] },
  { id: "poussin3", sp: "poussin", area: [480, 788, 540, 812], speed: 20, rest: [1, 5] },
  { id: "poule3", sp: "poule", area: [2506, 404, 2586, 432], speed: 16, rest: [3, 9], alt: ["picore", "ailes"] },
  { id: "poule4", sp: "poule", area: [1710, 1128, 1790, 1152], speed: 16, rest: [3, 9], alt: ["picore", "ailes"] },
  { id: "cerf", sp: "cerf", area: [3122, 960, 3222, 1000], speed: 18, rest: [6, 15] },
  { id: "cerf2", sp: "cerf", area: [3698, 718, 3778, 750], speed: 18, rest: [6, 15] },
  { id: "cerf3", sp: "cerf", area: [1414, 310, 1494, 350], speed: 18, rest: [6, 15] },
  { id: "chat", sp: "chat", area: [1920, 936, 2010, 954], speed: 24, rest: [10, 26], night: "dort" },
  { id: "chien", sp: "chien", area: [2380, 866, 2500, 884], speed: 40, rest: [2, 7] },
];
const rnd = (a, b) => a + Math.random() * (b - a);

/** One frame of a back-and-forth cycle, shown only in its own slice of the loop. */
export function frame(k, n, step, make) {
  if (n === 1) return make(0);
  const seg = 1 / (2 * (n - 1)), period = 2 * (n - 1) * step, S = 60;
  let el = make(k);
  if (k < n - 1) { const b = (2 * k + 1) * seg; el = el.loop("opacity", { from: S * b + 0.5, to: S * (b - 1) + 0.5, period, easing: "linear" }); }
  if (k > 0) { const a = (2 * k - 1) * seg; el = div().absolute().left(0).top(0).loop("opacity", { from: 0.5 - S * a, to: S * (1 - a) + 0.5, period, easing: "linear" }).child(el); }
  return el;
}

export class Betes {
  constructor() { this.m = new Map(); this.timer = null; }
  watch(cx, on) {
    if (on && !this.timer) this.timer = cx.timer.every(1000, (cx) => {
      const now = Date.now();
      let changed = false;
      for (const a of HERD) { const m = this.m.get(a.id); if (m && now >= m.t1) { this.next(a, m, now); changed = true; } }
      if (changed) cx.notify();
    });
    else if (!on && this.timer) { this.timer.cancel(); this.timer = null; }
  }
  next(a, m, now) {
    const here = m.b;
    if (m.anim === "marche" || m.anim === "galop") {
      m.anim = a.alt && Math.random() < 0.5 ? a.alt[Math.floor(Math.random() * a.alt.length)] : "repos";
      Object.assign(m, { a: here, b: here, t0: now, t1: now + rnd(...a.rest) * 1000 });
      return;
    }
    const [x0, y0, x1, y1] = a.area, b = [rnd(x0, x1), rnd(y0, y1)], d = Math.hypot(b[0] - here[0], b[1] - here[1]);
    const run = a.run && d > 70 && Math.random() < 0.5;
    if (Math.abs(b[0] - here[0]) > 4) m.left = b[0] < here[0];
    Object.assign(m, { a: here, b, t0: now, t1: now + (d / (run ? a.run : a.speed)) * 1000, anim: run ? "galop" : "marche" });
  }
  things(night, busy) {
    const now = Date.now();
    return HERD.map((a) => {
      let m = this.m.get(a.id);
      if (!m) { const p = [rnd(a.area[0], a.area[2]), rnd(a.area[1], a.area[3])]; m = { a: p, b: p, t0: now, t1: now + rnd(500, 6000), anim: "repos", left: Math.random() < 0.5 }; this.m.set(a.id, m); }
      const k = m.t1 > m.t0 ? Math.min(1, Math.max(0, (now - m.t0) / (m.t1 - m.t0))) : 1;
      const at = [m.a[0] + (m.b[0] - m.a[0]) * k, m.a[1] + (m.b[1] - m.a[1]) * k], going = m.a !== m.b && now < m.t1;
      const name = !going && night && a.night ? a.night : m.anim;
      const A = BETES[a.sp][name], w = walk(`bete-${a.id}`, at, m.b, going ? m.t1 : 0, now, busy);
      const sfx = `${m.left ? "-l" : ""}${night ? "-n" : ""}`, step = name === "galop" ? 95 : name === "marche" ? (a.sp === "mouton" ? 420 : 150) : name === "ailes" ? 170 : name === "picore" ? 520 : 640;
      const el = div().absolute().left(w.base[0]).top(w.base[1]).w(0).h(0).child(div().id(`bete-${a.id}`).absolute().left(w.inner[0]).top(w.inner[1]).w(0).h(0)
        .transition("left", { duration: w.dur, easing: "linear" }).transition("top", { duration: w.dur, easing: "linear" })
        .child(div().absolute().left(-A.w * 0.34).top(-3).w(A.w * 0.68).h(6).rounded_full().bg("#0c1c1040"))
        .child(div().id(`${a.id}-${name}${sfx}`).when(Boolean(a.nom), (e) => e.tooltip(a.nom)).absolute().left(-A.w / 2).top(-A.h + 1).w(A.w).h(A.h)
          .children(Array.from({ length: A.n }, (_, i) => frame(i, A.n, step, (f) => image(`${DIR}/${a.sp}/${name}${f}${sfx}.png`).absolute().left(0).top(0).w(A.w).h(A.h))))));
      return { z: at[1] + 3, el, box: { x: at[0] - A.w / 2, y: at[1] - A.h, w: A.w, h: A.h, fy: at[1] } };
    });
  }
}
