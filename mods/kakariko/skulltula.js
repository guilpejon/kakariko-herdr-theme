// The gold spider: one a night, behind something picked at random, with only its head out. Click it and it comes out whole,
// leaps, curls up and leaves its token; it is then gone until the next night. The tokens are counted in the header.
import { div, image } from "./zoom.js";
import { notify, props, shared, setShared } from "herdr";
import { frame } from "./betes.js";
import { BETES } from "./betes-data.js";
import { stop } from "./kit.js";
import { sound } from "./sons.js";
import { frozen } from "./eau.js";
const DIR = "mods/kakariko/art/betes/skulltula";
const STORE = "kakariko.skulltula"; // { n: tokens, night: the last night one was caught }
export const TOKEN = `${DIR}/jeton0.png`;
const SIZE = 0.8, OUT = 30; // its size next to its pictures', and how far it comes out
/** Its hiding places: x, foot y, the side its head is on (1 right, -1 left), and the foot of what it hides behind.
 *  cache/<n>-<land>.webp is that thing's own picture, drawn over the spider (workshop/cachettes.py). */
const LAIRS = [[687,828,1,838],[3688,1118,1,1136],[124,1082,-1,1084],[738,398,1,416],[1414,1100,1,1112],[242,816,1,818],[1971,284,1,286],[974,852,-1,854],[1067,846,1,854],[3692,888,1,902],[2761,792,1,802],[1862,1088,1,1096],[1019,754,1,756],[1986,1354,1,1360],[2798,1070,1,1084],[3774,678,1,684],[2275,1340,1,1344],[2743,508,1,526],[1618,378,1,384],[3723,1056,1,1058],[2867,334,1,350],[2091,1256,-1,1258],[3689,358,1,376],[556,814,-1,818],[2402,824,-1,828],[3239,876,1,878],[1557,1364,-1,1368],[922,832,-1,834],[189,364,1,372],[1434,734,1,752],[4036,444,1,446],[615,734,-1,740],[1797,1094,-1,1106]];
const SNOWY = [0, 1, 4, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 27, 28, 30]; // the ones that keep their shape under the snow
const COVER = [48, 30]; // the size of those pictures; the spider's feet are 3 above their bottom
const ACTS = [["marche", 480], ["bond", 420], ["meurt", 520], ["jeton", 1900]];

/** Nights run from noon to noon, so midnight changes nothing. */
const tonight = () => { const d = new Date(Date.now() - 12 * 3600_000); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400_000); };
const dice = (n) => { let h = Math.imul(n ^ 0x5bd1e995, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return (h ^ (h >>> 13)) >>> 0; };
/** Tonight's place: random, the same all night, and never the same two nights in a row. */
export function lair(night, snow) {
  const N = snow ? SNOWY.length : LAIRS.length;
  let k = 0;
  for (let n = 20800; n <= night; n++) k = (k + 1 + (dice(n) % (N - 1))) % N;
  return snow ? SNOWY[k] : k;
}
/** For the header: how many tokens, and whether tonight's spider is already caught. */
export const tokens = () => { const s = shared(STORE); return { n: s?.n ?? 0, tonight: s?.night === tonight() }; };

export class Skulltula {
  constructor() { this.act = null; }

  /** `land`: the night on show, or null while one sky turns into another. */
  things(cx, land, live) {
    const n = tonight();
    if (!land || (!this.act && tokens().tonight && !props()?.demo)) return [];
    if (!this.act) this.k = lair(n, frozen(land));
    const [x, y, side, foot] = LAIRS[this.k], now = this.act ? ACTS[this.act.i][0] : "repos", up = this.act?.up;
    const move = { duration: 1700, easing: "ease-in-out" }, w = BETES.skulltula.repos.w * SIZE, h = BETES.skulltula.repos.h * SIZE;
    // every pose is there from the start, unseen, so none comes in cold
    const poses = ["repos", ...ACTS.map(([a]) => a)].map((a) => {
      const P = BETES.skulltula[a], pw = P.w * SIZE, ph = P.h * SIZE, token = a === "jeton";
      const pic = (f) => image(`${DIR}/${a}${f}${side < 0 && !token ? "-l" : ""}-n.png`).absolute().left(0).top(0).w(pw).h(ph);
      const el = div().id(`skulltula-${a}`).absolute().left(-pw / 2).top(-ph + 1 - (token && up ? 46 : 0)).w(pw).h(ph).opacity(a !== now ? 0 : token && up ? 0.01 : 1)
        .children(live ? Array.from({ length: P.n }, (_, i) => frame(i, P.n, a === "marche" ? 80 : 900, pic)) : [pic(0)]);
      return token ? el.transition("top", move).transition("opacity", { duration: up ? 1700 : 16, easing: "ease-in" }) : el;
    });
    const el = div().id(`skulltula-${this.k}`).absolute().left(x).top(y).w(0).h(0)
      .child(div().id("skulltula-pas").absolute().left(this.act ? side * OUT : 0).top(0).w(0).h(0).transition("left", { duration: ACTS[0][1], easing: "linear" }).children(poses))
      .child(image(`${DIR}/cache/${this.k}-${land}.webp`).absolute().left(-COVER[0] / 2).top(3 - COVER[1]).w(COVER[0]).h(COVER[1]))
      // only the part that shows can be clicked, so the pointer does not give the rest away
      .when(!this.act, (e) => e.child(div().id("skulltula-clic").absolute().left(side > 0 ? w * 0.06 : -w / 2).top(-h).w(w * 0.44).h(h + 2).cursor_pointer()
        .on_mouse_down("left", stop).on_click((_e, cx) => this.caught(cx, n))));
    return [{ z: foot, el }];
  }

  caught(cx, night) {
    if (this.act) return;
    sound("araignee");
    this.step(cx, 0);
    if (props()?.demo) return;
    const n = tokens().n + 1;
    cx.timer.after(ACTS[0][1] + ACTS[1][1] + ACTS[2][1], () => notify({ title: "You got a gold spider token!", body: n === 1 ? "Your first one. Another spider hides every night." : `That makes ${n}.`, level: "success" }));
    setShared(STORE, { n, night });
  }

  step(cx, i) {
    this.act = i < ACTS.length ? { i, up: false } : null;
    if (this.act) cx.timer.after(ACTS[i][1], (cx) => this.step(cx, i + 1));
    if (this.act && ACTS[i][0] === "jeton") sound("jeton");
    if (this.act && ACTS[i][0] === "jeton") cx.timer.after(60, (cx) => { if (this.act) this.act.up = true; cx.notify(); }); // drawn first, then it rises
    cx.notify();
  }
}
