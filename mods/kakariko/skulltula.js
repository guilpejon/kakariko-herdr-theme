// The gold spider: one a night, in a different place each time. Click it and it leaps, curls up and leaves its token.
// It is then gone until the next night. The number of tokens is kept with the village's other settings.
import { div, image } from "./zoom.js";
import { notify, props, shared, setShared } from "herdr";
import { Betes } from "./betes.js";
import { BETES } from "./betes-data.js";
const DIR = "mods/kakariko/art/betes/skulltula";
const STORE = "kakariko.skulltula"; // { n: tokens, night: the last night one was caught }
// its hiding places: small patches of open grass (x0, y0, x1, y1)
const LAIRS = [[725, 518, 755, 526], [1430, 572, 1455, 582], [2740, 468, 2782, 480], [1332, 1128, 1345, 1140], [2606, 1240, 2622, 1250], [3236, 1052, 3272, 1066]];
const ACTS = [["bond", 420], ["meurt", 520], ["jeton", 1900]];

/** Nights run from noon to noon, so midnight changes nothing. */
const tonight = () => { const d = new Date(Date.now() - 12 * 3600_000); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400_000); };

export class Skulltula {
  constructor() { this.walk = new Betes([]); this.act = null; }

  things(cx, night, busy, live) {
    const n = tonight(), k = n % LAIRS.length, here = night && !this.act && (shared(STORE)?.night !== n || Boolean(props()?.demo));
    this.walk.watch(cx, here && live);
    if (this.act) return night ? [this.scene()] : [];
    if (!here) return [];
    this.walk.herd = [{ id: `skulltula${k}`, sp: "skulltula", area: LAIRS[k], speed: 14, rest: [4, 12], click: (cx) => this.caught(cx, n) }];
    const [it] = this.walk.things(true, busy, false);
    this.at = [it.box.x + it.box.w / 2, it.box.fy];
    this.left = this.walk.m.get(`skulltula${k}`).left;
    return [it];
  }

  caught(cx, night) {
    if (this.act) return;
    this.step(cx, 0);
    if (props()?.demo) return;
    const tokens = (shared(STORE)?.n ?? 0) + 1;
    setShared(STORE, { n: tokens, night });
    cx.timer.after(ACTS[0][1] + ACTS[1][1], () => notify({ title: "You got a gold spider token!", body: tokens === 1 ? "Your first one. Another spider hides every night." : `That makes ${tokens}.`, level: "success" }));
  }

  step(cx, i) {
    this.act = i < ACTS.length ? { i, up: false } : null;
    if (this.act) cx.timer.after(ACTS[i][1], (cx) => this.step(cx, i + 1));
    if (this.act && ACTS[i][0] === "jeton") cx.timer.after(60, (cx) => { if (this.act) this.act.up = true; cx.notify(); }); // drawn first, then it rises
    cx.notify();
  }

  /** The three pictures are there from the first act, so none comes in cold. */
  scene() {
    const [x, y] = this.at, now = ACTS[this.act.i][0], up = this.act.up;
    const move = { duration: 1700, easing: "ease-in-out" };
    return { z: y + 3, el: div().id("skulltula-prise").absolute().left(x).top(y).w(0).h(0).children(ACTS.map(([a]) => {
      const P = BETES.skulltula[a], token = a === "jeton";
      const el = div().id(`skulltula-${a}`).absolute().left(-P.w / 2).top(-P.h + 1 - (token && up ? 46 : 0)).w(P.w).h(P.h).opacity(a !== now ? 0 : token && up ? 0.01 : 1)
        .child(image(`${DIR}/${a}0${this.left && !token ? "-l" : ""}-n.png`).absolute().left(0).top(0).w(P.w).h(P.h));
      return token ? el.transition("top", move).transition("opacity", { duration: up ? 1700 : 16, easing: "ease-in" }) : el;
    })) };
  }
}
