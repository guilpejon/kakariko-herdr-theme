// One villager: the ring under their feet, their moving picture, and what floats over their head.
import { props, run } from "herdr";
import { div, image, walk } from "./zoom.js";
import { HEROES } from "./heros-data.js";
import { frame } from "./betes.js";
import { HEAD, P } from "./ui.js";
import { STATUS, seed, stop, visit } from "./kit.js";
import { pickCharacter } from "./choix.js";
import { sound } from "./sons.js";
import { speech } from "./deeds.js";

const ART = "mods/kakariko/art";
const AT_REST = { idle: ["rest"], blocked: ["wave"], done: ["cheer"], guard: ["look"] };
const CALLS = ["Help!", "Over here!", "Your turn!"];
const offset = (address) => seed(address) % 1000; // so two of the same pose never move together, in ms

function heading({ from, to }) {
  const x = to[0] - from[0], y = to[1] - from[1];
  return Math.abs(y) > Math.abs(x) ? (y < 0 ? "walk_up" : "walk_down") : x > 0 ? "walk_dr" : "walk_dl";
}

/** What someone looks like now: { name, n, fps, w, h, ax, ay }. n = 0 when it is one still picture. */
export function pose(u, deeds) {
  const mine = HEROES[u.me.who], wanted = u.leg ? [heading(u.leg)] : AT_REST[u.a.status] ?? deeds.poses(u.a.address), name = wanted.find((p) => mine.anims[p]);
  return name ? { name, ...mine.anims[name] } : { name: "stand", n: 0, fps: 0, ...mine.stand };
}
export const step = (u, p, now) => (p.n ? Math.floor(((now + offset(u.a.address)) * p.fps) / 1000) % p.n : 0);

/** The ground a villager's picture covers: what may stand in front of it is drawn again (place.js). */
export const room = (u, p) => ({ x: u.x - p.ax, y: u.y - p.ay, w: p.w, h: p.h, fy: u.y });

const picture = (who, file, night, p) => image(`${ART}/heros/${who}/${file}${night ? "-n" : ""}.png`).absolute().left(0).top(0).w(p.w).h(p.h);
function body(u, p, { night, live, moving, now }) {
  const box = div().absolute().left(-p.ax).top(-p.ay).w(p.w).h(p.h);
  if (!p.n) {
    const still = picture(u.me.who, "stand", night, p);
    return box.child(live ? still.loop("top", { from: 0, to: -1, period: 2400 + offset(u.a.address) }) : still); // breathing
  }
  // every step is on stage, so none comes in cold; only one can be seen
  const on = moving ? step(u, p, now) : 0;
  return box.children(Array.from({ length: p.n }, (_, i) => picture(u.me.who, `${p.name}/${`${i}`.padStart(2, "0")}`, night, p).opacity(i === on ? 1 : 0)));
}

/** Navi never leaves Link. */
const navi = (head) => div().id("navi").absolute().left(-30).top(head).w(0).h(0).loop("left", { from: -36, to: -24, period: 2300 }).loop("top", { from: head - 4, to: head + 10, period: 1500 })
  .children([0, 1, 2].map((k) => frame(k, 3, 90, (f) => image(`${ART}/fee/${f}.png`).absolute().left(-15).top(-11).w(30).h(23))));

/** Over the head: a mark and a call for help, a tick, or a snore. */
function overhead(status, head, live) {
  const move = (el, ...loops) => (live ? loops.reduce((e, [what, from, to, period]) => e.loop(what, { from, to, period }), el) : el);
  if (status === "blocked") return [
    move(image(`${ART}/ui/mark-need.png`).absolute().left(-11).top(head - 44).w(22).h(40), ["top", head - 48, head - 40, 460]),
    live ? speech(head - 6, P.wax).frames(CALLS, 1100) : speech(head - 6, P.wax).child(CALLS[0]),
  ];
  if (status === "done") return [move(image(`${ART}/ui/mark-done.png`).absolute().left(-15).top(head - 36).w(30).h(28), ["top", head - 40, head - 33, 820]),
    ...(live ? [-20, 18].map((x, i) => move(image(`${ART}/ui/twinkle.png`).absolute().left(x).top(head).w(8).h(8), ["top", head + 26, head - 8, 1150 + 300 * i], ["opacity", 1, 0, 1150 + 300 * i])) : [])];
  if (status === "idle") return [move(div().absolute().left(13).top(head - 6).font_family(HEAD).font_weight(700).text_size(13).text_color(P.paper).child("z"), ["top", head + 4, head - 16, 2500], ["opacity", 1, 0, 2500])];
  return [];
}

/** look: { p: the pose, selected, night, live, moving, now, busy }. */
export function villager(u, deeds, look) {
  const { a, me } = u, { p, live, now } = look, head = -p.ay, id = `villager-${a.address}`, still = !u.leg;
  const w = walk(id, [u.x, u.y], u.leg?.to ?? [u.x, u.y], u.leg?.end ?? 0, now, look.busy), glide = { duration: w.dur, easing: "linear" };
  const ring = look.selected ? "selected" : still && (a.status === "blocked" || a.status === "done") ? a.status : null;
  const place = [a.space_name, a.tab_name].filter(Boolean).join(" › ");
  const hand = div().id(`${id}-hand`).absolute().left(-p.ax).top(head).w(p.w).h(p.h).cursor_pointer()
    .tooltip([`${me.full} · ${me.program}`, place, `${STATUS[a.status] ?? ""}. Click to go there, right-click to change character`].filter(Boolean).join("\n"))
    .on_mouse_down("left", stop).on_click(() => { sound(me.who); visit(a, run); })
    .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); pickCharacter(a.address); });
  const ringed = ring && image(`${ART}/monde/ring-${ring}.png`).absolute().left(-30).top(-17).w(60).h(33);
  // the feet are the origin; Herdr glides them along the path
  return div().absolute().left(w.base[0]).top(w.base[1]).w(0).h(0).child(div().id(id).absolute().left(w.inner[0]).top(w.inner[1]).w(0).h(0)
    .transition("left", glide).transition("top", glide)
    .children([
      ringed && (live && ring !== "selected" ? ringed.loop("opacity", { from: 0.3, to: 1, period: ring === "blocked" ? 500 : 1200 }) : ringed),
      body(u, p, look), me.who === "link" && live && navi(head), hand,
      ...(still ? [...overhead(a.status, head, live), ...deeds.layers(a.address, head)] : []),
    ].filter(Boolean)));
}
