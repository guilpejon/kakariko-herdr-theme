// The rupees in the grass. Click one and it goes into the bag, counted in the header; it grows back later, somewhere else.
import { div, image } from "./zoom.js";
import { shared, setShared, props } from "herdr";
import { frame } from "./betes.js";
import { glint } from "./bestioles.js";
import { RUBIS } from "./bestioles-data.js";
import { stop } from "./kit.js";
import { sound } from "./sons.js";
const DIR = "mods/kakariko/art/bestioles";
const STORE = "kakariko.rubis"; // { n: what the bag holds, at: [patch of each rupee], back: [when each one is there again, ms] }
const MIN = 60_000;
/** One of each at a time: its worth, how long it takes to grow back (from, to), and its first patch. */
const KINDS = [
  { c: "verte", worth: 1, back: [10 * MIN, 25 * MIN], first: 13 },
  { c: "bleue", worth: 5, back: [40 * MIN, 90 * MIN], first: 9 },
  { c: "rouge", worth: 20, back: [180 * MIN, 360 * MIN], first: 55 },
];
/** Open patches of grass: x, foot y (workshop/rubis.py). */
const PATCHES = [[138, 842],[138, 1112],[252, 362],[450, 266],[528, 800],[534, 542],[570, 1292],[618, 1082],[768, 536],[786, 344],[816, 860],[828, 1076],[966, 1298],[1038, 974],[1098, 746],[1140, 1382],[1290, 584],[1368, 1016],[1452, 380],[1500, 878],[1548, 1142],[1578, 566],[1758, 368],[1758, 1304],[1806, 692],[1878, 980],[2058, 1394],[2202, 1118],[2220, 344],[2340, 680],[2358, 482],[2364, 956],[2406, 1256],[2556, 530],[2562, 860],[2574, 1142],[2736, 434],[2808, 722],[2820, 1274],[2868, 1088],[2934, 890],[2940, 530],[3090, 1208],[3150, 980],[3270, 1136],[3336, 932],[3378, 506],[3420, 710],[3510, 1196],[3594, 344],[3612, 818],[3780, 722],[3852, 434],[3858, 1166],[3924, 1358],[3972, 686],[4062, 518],[4206, 794],[4272, 470]];
const RISE = 1100;
export const PURSE = `${DIR}/rubis-verte0.png`;

const bag = () => { const s = shared(STORE); return { n: s?.n ?? 0, at: s?.at ?? KINDS.map((k) => k.first), back: s?.back ?? KINDS.map(() => 0) }; };
export const purse = () => bag().n;

export class Rubis {
  constructor() { this.up = new Map(); } // the ones on their way to the bag: which -> { at, on }

  things(land, look, live) {
    const b = bag(), now = Date.now(), n = look.night ? "-n" : "", [w, h] = RUBIS;
    return KINDS.flatMap((K, i) => {
      const gone = this.up.get(i);
      if (!gone && b.back[i] > now) return [];
      const [x, y] = PATCHES[gone ? gone.at : b.at[i]] ?? PATCHES[K.first], on = Boolean(gone?.on);
      const pic = (f) => image(`${DIR}/rubis-${K.c}${f}${n}.png`).absolute().left(-w / 2).top(-h).w(w).h(h);
      const el = div().id(`rubis-${i}-${x}-${live}${n}`).absolute().left(x).top(y).w(0).h(0)
        .when(!gone, (e) => e.child(div().absolute().left(-6).top(-2).w(12).h(4).rounded_full().bg("#0c1c1040")))
        .child(div().id(`rubis-${i}-vol`).absolute().left(0).top(on ? -34 : 0).w(0).h(0).opacity(on ? 0.01 : 1)
          .transition("top", { duration: RISE, easing: "ease-out" }).transition("opacity", { duration: RISE, easing: "ease-in" })
          .children(live ? [0, 1, 2].map((k) => frame(k, 3, gone ? 90 : 260, pic)) : [pic(0)])
          .when(live && !gone, (e) => e.child(glint(4, -h + 4, 11, 2100 + i * 370)))
          .when(Boolean(gone), (e) => e.child(div().absolute().left(w / 2 + 3).top(-h).whitespace_nowrap().font_family("Alegreya Sans").font_weight(800).text_size(17).text_color("#fff2c0").child(`+${K.worth}`))))
        .when(!gone, (e) => e.child(div().id(`rubis-${i}-clic`).absolute().left(-w / 2 - 4).top(-h - 4).w(w + 8).h(h + 8).cursor_pointer()
          .on_mouse_down("left", stop).on_click((_e, cx) => this.pick(cx, i))));
      return [{ z: y, el }];
    });
  }

  pick(cx, i) {
    const b = bag(), now = Date.now(), [from, to] = KINDS[i].back;
    if (this.up.has(i) || b.back[i] > now) return;
    const fly = { at: b.at[i], on: false };
    this.up.set(i, fly);
    sound(`rubis-${KINDS[i].c}`);
    if (!props()?.demo) {
      const free = PATCHES.map((_, k) => k).filter((k) => !b.at.includes(k)), at = [...b.at], back = [...b.back];
      at[i] = free[Math.floor(Math.random() * free.length)];
      back[i] = now + from + Math.random() * (to - from);
      setShared(STORE, { n: b.n + KINDS[i].worth, at, back });
    }
    cx.timer.after(40, (cx) => { fly.on = true; cx.notify(); }); // drawn first, then it rises
    cx.timer.after(40 + RISE, (cx) => { this.up.delete(i); cx.notify(); });
    cx.notify();
  }
}
