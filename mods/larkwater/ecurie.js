// The horse in the stable: five poses already cut to fit behind the fence (tools: ecurie.py).
// One slow back-and-forth: head up, a dip to the hay, head up again. Native loops only, so nothing redraws.
import { div, image } from "./zoom.js";
const DIR = "mods/larkwater/art/monde", AT = { x: 270, y: 690, w: 134, h: 68, z: 700 };
const CUTS = [0, 0.32, 0.36, 0.6, 0.64, 1]; // when each pose starts, as a share of one pass
const PERIOD = 15000, S = 400;
function pose(k, land) {
  let el = image(`${DIR}/ecurie${k}-${land}.png`).absolute().left(0).top(0).w(AT.w).h(AT.h);
  const box = () => div().absolute().left(0).top(0).w(AT.w).h(AT.h);
  if (k < 4) { const b = CUTS[k + 1]; el = box().loop("opacity", { from: 0.5 + S * b, to: 0.5 - S * (1 - b), period: PERIOD, easing: "linear" }).child(el); }
  if (k > 0) { const a = CUTS[k]; el = box().loop("opacity", { from: 0.5 - S * a, to: 0.5 + S * (1 - a), period: PERIOD, easing: "linear" }).child(el); }
  return el;
}
export function stableHorse(land, live) {
  const el = div().id(`ecurie-${land}-${live}`).absolute().left(AT.x).top(AT.y).w(AT.w).h(AT.h)
    .children(live ? [0, 1, 2, 3, 4].map((k) => pose(k, land)) : [image(`${DIR}/ecurie0-${land}.png`).absolute().left(0).top(0).w(AT.w).h(AT.h)]);
  return { z: AT.z, el };
}
