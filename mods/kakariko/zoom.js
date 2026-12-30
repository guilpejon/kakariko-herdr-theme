// The village zoom. Herdr has no scale transform, so while the village is being built every length given
// to its elements (position, size, text) is multiplied by the zoom. Panels are built at 1.
import { div as d0, image as i0, svg as s0 } from "gpui-kit";
import { settings } from "herdr";
/** Herdr's own zoom (cmd +/-). It scales the lengths a mod writes, but not loop values, event positions or on_size_change sizes. */
export const appZoom = () => settings()?.zoom || 1;
let Z = 1, A = 1;
export const setZoom = (z) => { Z = z; A = appZoom(); };
const LENGTHS = ["left", "top", "right", "bottom", "w", "h", "size", "px", "py", "p", "pl", "pr", "pt", "pb", "gap", "text_size", "rounded"];
const MOVES = new Set(["left", "top", "width", "height"]);
/** One shared set of zoomed methods per element type: cheap, since hundreds of elements are built per redraw. */
const KITS = new Map();
function scaled(el) {
  if (Z === 1 && A === 1) return el;
  const proto = Object.getPrototypeOf(el);
  let kit = KITS.get(proto);
  if (!kit) {
    kit = Object.create(proto);
    for (const k of LENGTHS) { const f = proto[k]; if (f) kit[k] = function (n, ...r) { return f.call(this, typeof n === "number" ? n * Z : n, ...r); }; }
    kit.loop = function (prop, o) { return proto.loop.call(this, prop, MOVES.has(prop) ? { ...o, from: o.from * Z * A, to: o.to * Z * A } : o); };
    KITS.set(proto, kit);
  }
  return Object.setPrototypeOf(el, kit);
}
export const div = () => scaled(d0());
/** Enlarged pictures show a hairline at their edge, so when zoomed in each one sits in a box that trims 1 px. */
export const image = (p) => {
  if (Z <= 1) return scaled(i0(p));
  const z = Z, a = A, el = d0().overflow_hidden(), proto = Object.getPrototypeOf(el);
  for (const k of ["left", "top"]) el[k] = function (n) { return proto[k].call(this, n * z); };
  el.loop = function (prop, o) { return proto.loop.call(this, prop, MOVES.has(prop) ? { ...o, from: o.from * z * a, to: o.to * z * a } : o); };
  let w = 0;
  const fill = (h) => el.child(i0(p).absolute().left(-1).top(-1).w(w * z + 2).h(h * z + 2));
  el.w = function (n) { w = n; return proto.w.call(this, n * z); };
  el.h = function (n) { proto.h.call(this, n * z); return fill(n); };
  el.size = function (n) { w = n; proto.size.call(this, n * z); return fill(n); };
  return el;
};
export const svg = (p) => scaled(s0(p));

// Walking under zoom. A walker is a plain box (`base`, follows the zoom at once) holding a box that glides
// natively (`inner`, in screen px). The glide is left alone while the zoom moves, so nothing lags or jumps.
const WALKS = new Map();
/** at: where it is now, to: where it is going, t1: when it gets there. Gives px offsets, unzoomed for the builders. */
export function walk(id, at, to, t1, now, busy) {
  let s = WALKS.get(id);
  if (!s) WALKS.set(id, s = { c0: [0, 0], c1: [0, 0], t0: now, t1: now, leg: "", z: Z, dur: 16 });
  const k = s.t1 > s.t0 ? Math.min(1, Math.max(0, (now - s.t0) / (s.t1 - s.t0))) : 1;
  const cur = [0, 1].map((i) => s.c0[i] + (s.c1[i] - s.c0[i]) * k);
  const going = t1 > now, leg = going ? `${to}|${t1}` : "";
  if (going && (leg !== s.leg || (s.z !== Z && !busy))) {
    Object.assign(s, { c0: cur, c1: [0, 1].map((i) => cur[i] + (to[i] - at[i]) * Z), t0: now, t1, leg, z: Z, dur: Math.max(16, t1 - now) });
  }
  if (!going && s.t1 > now) Object.assign(s, { c0: cur, c1: cur, t0: now, t1: now, leg: "", dur: 16 }); // called off half way: the glide ends here
  return { base: [0, 1].map((i) => (at[i] * Z - cur[i]) / Z), inner: s.c1.map((c) => c / Z), dur: s.dur };
}
