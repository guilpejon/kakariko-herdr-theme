// The fires: two torches at the Hall of Echoes, two at the shrine, and the forge hearth.
// Six flames shown in turn by native loops; each fire has its own rhythm so they never move together.
import { div, image } from "./zoom.js";
import { frame } from "./betes.js";
const DIR = "mods/larkwater/art/monde", RATIO = 76 / 96;
// [centre x, foot y, height]: the bowls are not quite in the same place by day and by night
const DAY = [[1636, 278, 46], [1799.0, 278, 46], [3262, 341.0, 46], [3440, 341.0, 46], [2621.0, 776, 31.0]], NIGHT = [[1634, 264, 42], [1799.0, 264, 42], [3262, 343.0, 41.0], [3423.0, 343.0, 41.0], [2608, 782, 38]];
const STEP = [105, 122, 114, 98, 88];
function fire([x, y, h], i, live) {
  const w = h * RATIO, pic = (f) => image(`${DIR}/feu${f}.png`).absolute().left(0).top(0).w(w).h(h);
  return div().absolute().left(x - w / 2).top(y - h).w(w).h(h).children(live ? [0, 1, 2, 3, 4, 5].map((k) => frame(k, 6, STEP[i], pic)) : [pic(0)]);
}
export function fires(night, live) {
  const nightK = night ? 1 : 0;
  return DAY.map((d, i) => {
    let el = div().absolute().left(0).top(0).w(0).h(0);
    if (nightK < 1) el = el.child(div().id(`feu-${i}-j-${live}`).absolute().left(0).top(0).w(0).h(0).child(fire(d, i, live)));
    if (nightK > 0) el = el.child(div().id(`feu-${i}-n-${live}`).absolute().left(0).top(0).w(0).h(0).opacity(nightK).child(fire(NIGHT[i], i, live)));
    return { z: d[1], el };
  });
}
