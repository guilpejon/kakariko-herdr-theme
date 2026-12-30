// The animals. Each one wanders inside its own ground (x0, y0, x1, y1), pausing between walks.
// Walks are native transitions; walk cycles are native opacity loops, so nothing redraws while they play.
import { div, image, walk } from "./zoom.js";
import { seed, stop } from "./kit.js";
import { HEAD, P as INK } from "./ui.js";
import { CRIES, sound } from "./sons.js";
import { BETES } from "./betes-data.js";
const DIR = "mods/kakariko/art/betes";
const HERD = [
  { id: "epona", sp: "epona", nom: "Epona", area: [1894, 1112, 1966, 1146], speed: 22, run: 78, rest: [5, 14], alt: ["broute"], night: "dort" },
  { id: "cheval2", sp: "cheval", area: [1980, 1252, 2120, 1304], speed: 22, run: 78, rest: [5, 14] },
  { id: "jument", sp: "jument", area: [2838, 948, 2938, 984], speed: 20, rest: [6, 16] },
  { id: "jument2", sp: "jument", area: [2374, 1188, 2514, 1236], speed: 20, rest: [6, 16] },
  { id: "mouton1", sp: "mouton", area: [2762, 416, 2842, 456], speed: 9, rest: [8, 21], night: "dort" },
  { id: "mouton2", sp: "mouton", area: [2824, 354, 2904, 394], speed: 9, rest: [8, 21], night: "dort" },
  { id: "mouton3", sp: "mouton", area: [2706, 408, 2786, 448], speed: 9, rest: [8, 21], night: "dort" },
  { id: "mouton4", sp: "mouton", area: [1790, 1000, 1838, 1030], speed: 9, rest: [8, 21], night: "dort" },
  { id: "mouton5", sp: "mouton", area: [1348, 1132, 1428, 1172], speed: 9, rest: [8, 21], night: "dort" },
  { id: "poule1", sp: "poule", area: [194, 1198, 262, 1226], speed: 16, rest: [3, 9], alt: ["picore", "ailes"], night: "dort" },
  { id: "poule2", sp: "poule", area: [382, 796, 462, 820], speed: 16, rest: [3, 9], alt: ["picore", "ailes"], night: "dort" },
  { id: "poussin1", sp: "poussin", area: [180, 1166, 240, 1194], speed: 20, rest: [1, 5], night: "dort" },
  { id: "poussin2", sp: "poussin", area: [184, 1166, 244, 1194], speed: 20, rest: [1, 5], night: "dort" },
  { id: "poussin3", sp: "poussin", area: [480, 788, 540, 812], speed: 20, rest: [1, 5], night: "dort" },
  { id: "poule3", sp: "poule", area: [2506, 404, 2586, 432], speed: 16, rest: [3, 9], alt: ["picore", "ailes"], night: "dort" },
  { id: "poule4", sp: "poule", area: [1710, 1128, 1790, 1152], speed: 16, rest: [3, 9], alt: ["picore", "ailes"], night: "dort" },
  { id: "renard", sp: "renard", area: [3122, 960, 3222, 1000], speed: 26, rest: [7, 18], alt: ["couche", "veille"], night: "dort" },
  { id: "chat2", sp: "chat", area: [3698, 718, 3778, 750], speed: 24, rest: [10, 26], night: "dort" },
  { id: "mouton6", sp: "mouton", area: [1950, 360, 2040, 384], speed: 9, rest: [8, 21], night: "dort" },
  { id: "chat", sp: "chat", area: [1920, 936, 2010, 954], speed: 24, rest: [10, 26], night: "dort" },
  { id: "chien", sp: "chien", area: [2380, 866, 2500, 884], speed: 40, rest: [2, 7], night: "dort" },
  // beetles: gone when it snows
  { id: "scarabee1", sp: "scarabee-vert", area: [1286, 640, 1322, 662], speed: 7, rest: [3, 12], summer: true },
  { id: "scarabee2", sp: "scarabee-or", area: [2172, 1098, 2240, 1112], speed: 7, rest: [3, 12], summer: true },
  { id: "scarabee3", sp: "scarabee-bleu", area: [3402, 712, 3426, 744], speed: 7, rest: [3, 12], summer: true },
  { id: "scarabee4", sp: "scarabee-rouge", area: [736, 1258, 790, 1274], speed: 7, rest: [3, 12], summer: true },
];
const SLEEP = [90, 240]; // at night, those with a sleeping pose stay down this long between walks (seconds)
const rnd = (a, b) => a + Math.random() * (b - a);

/** One frame of a back-and-forth cycle, shown only in its own slice of the loop. It leaves once the next one is solid, so nothing shows through. */
export function frame(k, n, step, make) {
  if (n === 1) return make(0);
  const seg = 1 / (2 * (n - 1)), period = 2 * (n - 1) * step, S = 60;
  let el = make(k);
  if (k < n - 1) { const b = (2 * k + 1) * seg; el = el.loop("opacity", { from: S * b + 1, to: S * (b - 1) + 1, period, easing: "linear" }); }
  if (k > 0) { const a = (2 * k - 1) * seg; el = div().absolute().left(0).top(0).loop("opacity", { from: 1 - S * a, to: S * (1 - a) + 1, period, easing: "linear" }).child(el); }
  return el;
}

/** Zzz over a sleeper's head: the letters come one by one and go again, with its breath. `A`: its sleeping picture. */
function snore(a, A, left, live) {
  const small = A.h < 22 ? 0.75 : 1, way = left ? -1 : 1, period = 4200 + (seed(a.id) % 1400); // each at its own pace
  const letters = [[0, 0, 12, 0.12], [8, -9, 15, 0.36], [18, -21, 19, 0.6]].map(([x, y, size, from]) => { // from: when it comes, as a share of the breath
    const z = div().absolute().left(way * (A.w * 0.32 + x * small) - (size * small) / 3).top(y * small).font_family(HEAD).font_weight(700).text_size(size * small).line_height(1).text_color(INK.paper).child("z");
    return live ? z.loop("opacity", { from: -6 * from, to: 6 * (1 - from), period, easing: "linear" }) : z;
  });
  const top = -A.h - 11, el = div().id(`${a.id}-zzz-${live}`).absolute().left(0).top(top).w(0).h(0).children(letters);
  return live ? el.loop("top", { from: top + 2, to: top - 2, period }) : el;
}

export class Betes {
  constructor(herd = HERD) { this.herd = herd; this.m = new Map(); this.timer = null; this.night = false; }
  watch(cx, on) {
    if (on && !this.timer) this.timer = cx.timer.every(1000, (cx) => {
      const now = Date.now();
      let changed = false;
      for (const a of this.herd) { const m = this.m.get(a.id); if (m && now >= m.t1) { this.next(a, m, now); changed = true; } }
      if (changed) cx.notify();
    });
    else if (!on && this.timer) { this.timer.cancel(); this.timer = null; }
  }
  /** What it will do after this: chosen ahead, so the pictures of that pose can be on stage before it starts. */
  plan(a, m) {
    if (m.anim === "marche" || m.anim === "galop") return { anim: a.alt && Math.random() < 0.5 ? a.alt[Math.floor(Math.random() * a.alt.length)] : "repos", left: m.left, b: m.b };
    const [x0, y0, x1, y1] = a.area, b = [rnd(x0, x1), rnd(y0, y1)], dx = b[0] - m.b[0], d = Math.hypot(dx, b[1] - m.b[1]);
    return { anim: a.run && d > 70 && Math.random() < 0.5 ? "galop" : "marche", left: Math.abs(dx) > 4 ? dx < 0 : m.left, b, d };
  }
  next(a, m, now) {
    const p = m.then, ms = p.d === undefined ? rnd(...(this.night && a.night ? SLEEP : a.rest)) * 1000 : (p.d / (p.anim === "galop" ? a.run : a.speed)) * 1000;
    Object.assign(m, { a: p.d === undefined ? p.b : m.b, b: p.b, anim: p.anim, left: p.left, t0: now, t1: now + ms });
    m.then = this.plan(a, m);
  }
  /** Stops a walk half way. */
  halt(m, now) {
    const k = Math.max(0, (now - m.t0) / (m.t1 - m.t0)), at = m.a.map((v, i) => v + (m.b[i] - v) * k);
    Object.assign(m, { a: at, b: at, anim: "repos", t0: now, t1: now });
    m.then = { anim: "repos", left: m.left, b: at }; // a short rest first, then a new walk
  }
  /** live: false while animations are off, and then every animal is one still picture. */
  things(night, busy, ice, live) {
    const now = Date.now();
    if (this.night && !night) // morning: the sleepers do not lie in
      for (const a of this.herd) { const m = this.m.get(a.id); if (m && a.night && m.a === m.b) m.t1 = Math.min(m.t1, now + rnd(...a.rest) * 1000); }
    this.night = Boolean(night);
    for (const m of this.m.values()) {
      if (!live && m.a !== m.b && now < m.t1) this.halt(m, now); // animations off: it stops where it is
      if (live && this.still && m.t1 < now) m.t1 = now + rnd(500, 6000); // on again: they do not all set out together
    }
    this.still = !live;
    return this.herd.filter((a) => !(ice && a.summer)).map((a) => {
      let m = this.m.get(a.id);
      if (!m) { const p = [rnd(a.area[0], a.area[2]), rnd(a.area[1], a.area[3])]; m = { a: p, b: p, t0: now, t1: now + rnd(500, 6000), anim: "repos", left: Math.random() < 0.5 }; m.then = this.plan(a, m); this.m.set(a.id, m); }
      const k = m.t1 > m.t0 ? Math.min(1, Math.max(0, (now - m.t0) / (m.t1 - m.t0))) : 1;
      const at = [m.a[0] + (m.b[0] - m.a[0]) * k, m.a[1] + (m.b[1] - m.a[1]) * k], going = m.a !== m.b && now < m.t1;
      const name = !going && night && a.night ? a.night : m.anim;
      const A = BETES[a.sp][name], w = walk(`bete-${a.id}`, at, m.b, going ? m.t1 : 0, now, busy);
      const asleep = (n) => (night && a.night && n !== "marche" && n !== "galop" ? a.night : n), poses = [[name, m.left], [asleep(m.then.anim), m.then.left]].filter(([n, l], q, all) => !q || n !== all[0][0] || l !== all[0][1]);
      const step = name === "galop" ? 95 : name === "marche" ? (a.sp === "mouton" ? 420 : 150) : name === "ailes" ? 170 : name === "picore" ? 520 : 640;
      const el = div().absolute().left(w.base[0]).top(w.base[1]).w(0).h(0).child(div().id(`bete-${a.id}`).absolute().left(w.inner[0]).top(w.inner[1]).w(0).h(0)
        .transition("left", { duration: w.dur, easing: "linear" }).transition("top", { duration: w.dur, easing: "linear" })
        .child(div().absolute().left(-A.w * 0.34).top(a.summer ? -2 : -3).w(A.w * 0.68).h(a.summer ? 3 : 6).rounded_full().bg("#0c1c1040"))
        .child(div().when(Boolean(a.nom), (e) => e.id(`${a.id}-nom`).tooltip(a.nom)).when(Boolean(CRIES[a.sp]), (e) => e.id(`${a.id}-clic`).cursor_pointer().on_mouse_down("left", stop).on_click(() => sound(CRIES[a.sp]))).absolute().left(-A.w / 2).top(-A.h + 1).w(A.w).h(A.h))
        // this pose and the next one, unseen until its turn: a pose whose pictures come in cold leaves a gap of a few frames
        .children((live ? poses : poses.slice(0, 1)).map(([n, left], q) => {
          const P = BETES[a.sp][n], side = left ? "-l" : "", pic = (f) => image(`${DIR}/${a.sp}/${n}${f}${side}${night ? "-n" : ""}.png`).absolute().left(0).top(0).w(P.w).h(P.h);
          return div().id(`${a.id}-${n}${side}-${live}`).absolute().left(-P.w / 2).top(-P.h + 1).w(P.w).h(P.h).opacity(q ? 0 : 1)
            .children(!live ? [pic(0)] : Array.from({ length: P.n }, (_, i) => (q ? pic(i) : frame(i, P.n, step, pic))));
        })).children(name === "dort" ? [snore(a, A, m.left, live)] : []));
      return { z: at[1] + 3, el, box: { x: at[0] - A.w / 2, y: at[1] - A.h, w: A.w, h: A.h, fy: at[1] } };
    });
  }
}
