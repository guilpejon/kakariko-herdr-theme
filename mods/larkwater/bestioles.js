// The small life of the village: fairies, fireflies, rupees in the grass, and a few things lying about.
// Everything moves by native loops, so nothing redraws. The beetles walk with the animals (betes.js).
import { div, image } from "./zoom.js";
import { frame } from "./betes.js";
import { frozen } from "./eau.js";
import { FEES, LUCIOLES, RUBIS, ECLAT, DECOR } from "./bestioles-data.js";
const DIR = "mods/larkwater/art/bestioles";

// [colour, x, y, how far it drifts, period, out by day too]
const FAIRIES = [["rose", 900, 236, 34, 6100, true], ["verte", 3500, 640, 38, 5700, true], ["or", 1700, 344, 32, 6400], ["bleue", 3990, 950, 44, 5900], ["rose", 3290, 436, 26, 5200], ["or", 3412, 446, 22, 6700]];
// at dusk and at night, when it is dry
const FLIES = [["jaune", 560, 930, 30, 7300], ["jaune", 900, 1246, 40, 8900], ["verte", 1080, 1240, 34, 7900], ["verte", 1290, 1040, 30, 8300], ["jaune", 2030, 1190, 34, 9100], ["bleue", 2200, 1130, 34, 7700], ["rouge", 2740, 870, 28, 8100], ["jaune", 3560, 700, 36, 8700], ["verte", 3180, 1120, 36, 9400], ["bleue", 3720, 990, 26, 7500]];
// [colour, x, foot y]
const RUPEES = [["verte", 1080, 1292], ["bleue", 762, 332], ["rouge", 3796, 694]];
// [thing, x, foot y]; `summer`: under the snow in winter, `light`: glows, `spark`: a glint at this place
const THINGS = [
  { k: "cairn", at: [3456, 492] },
  { k: "filon", at: [1408, 266], spark: [10, -26] },
  { k: "bocal", at: [3078, 852], light: [2, -10] }, // someone caught a firefly
  { k: "bocal-couche", at: [250, 342] },
  { k: "pot", at: [786, 420] },
  { k: "glands", at: [1030, 776], summer: true },
  { k: "glands", at: [2806, 1092], summer: true },
  { k: "tournesol", at: [524, 1262], summer: true },
  { k: "grain", at: [216, 1190], summer: true },
  { k: "baies", at: [932, 842], summer: true },
];

const spot = (id, x, y) => div().id(id).absolute().left(x).top(y).w(0).h(0);
/** A glint: dark most of the time, then a short flash. */
const glint = (x, y, s, period) => image(`${DIR}/eclat.png`).absolute().left(x - s / 2).top(y - (s * ECLAT[1]) / ECLAT[0] / 2).w(s).h((s * ECLAT[1]) / ECLAT[0]).loop("opacity", { from: -5, to: 1, period, easing: "linear" });
const halo = (c, s) => image(`${DIR}/halo-${c}.png`).absolute().left(-s / 2).top(-s / 2).w(s).h(s);

export function decor(land, look, live) {
  const ice = frozen(land), n = look.night ? "-n" : "";
  const things = THINGS.filter((t) => !(ice && t.summer)).map((t, i) => {
    const [w, h] = DECOR[t.k], [x, y] = t.at;
    let el = spot(`chose-${i}-${t.k}`, x, y)
      .child(div().absolute().left(-w * 0.46).top(-3).w(w * 0.92).h(5).rounded_full().bg("#0c1c1040"))
      .child(image(`${DIR}/${t.k}${ice && !t.summer ? "-neige" : ""}${n}.png`).absolute().left(-w / 2).top(-h).w(w).h(h));
    if (t.light) el = el.child(div().absolute().left(t.light[0]).top(t.light[1]).w(0).h(0).opacity(0.35 + 0.65 * look.glow)
      .child(halo("jaune", 54).when(live, (e) => e.loop("opacity", { from: 0.2, to: 1, period: 1700 }))));
    if (t.spark && live) el = el.child(glint(...t.spark, 14, 2600));
    return { z: y, el };
  });
  const [w, h] = RUBIS;
  const rupees = RUPEES.map(([c, x, y], i) => {
    const pic = (f) => image(`${DIR}/rubis-${c}${f}${n}.png`).absolute().left(-w / 2).top(-h).w(w).h(h);
    return { z: y, el: spot(`rubis-${i}-${live}${n}`, x, y).child(div().absolute().left(-6).top(-2).w(12).h(4).rounded_full().bg("#0c1c1040"))
      .children(live ? [0, 1, 2].map((k) => frame(k, 3, 260, pic)) : [pic(0)])
      .when(live, (e) => e.child(glint(4, -h + 4, 11, 2100 + i * 370))) };
  });
  return [...things, ...rupees];
}

/** What flies: only while the village moves. */
export function bestioles(land, look) {
  const dark = look.glow >= 0.5, out = [];
  FAIRIES.forEach(([c, x, y, far, per, always], i) => {
    if (!dark && !always) return;
    const [w, h, cx, cy] = FEES[c], pic = (f) => image(`${DIR}/fee-${c}${f}.png`).absolute().left(-cx).top(-cy).w(w).h(h);
    out.push({ z: y + 40, el: spot(`fee-${i}`, x, y).loop("left", { from: x - far, to: x + far, period: per }).loop("top", { from: y - 11, to: y + 11, period: per / 2.6 })
      .child(halo(c, 64).opacity(look.night ? 0.9 : 0.4))
      .children([0, 1, 2].map((k) => frame(k, 3, 80, pic)))
      .child(pic("-eclat").loop("opacity", { from: -0.6, to: 1.2, period: 700 + i * 90 })) });
  });
  if (dark && !look.fx && land !== "aube") FLIES.forEach(([c, x, y, far, per], i) => {
    const [w, h, cx, cy] = LUCIOLES[c], side = i % 2 ? "-l" : "", px = side ? w - cx : cx;
    const pic = (f) => image(`${DIR}/luciole-${c}${f}${side}.png`).absolute().left(-px).top(-cy).w(w).h(h);
    out.push({ z: y + 30, el: spot(`luciole-${i}`, x, y).loop("left", { from: x - far, to: x + far, period: per }).loop("top", { from: y - 14, to: y + 14, period: per / 3.3 })
      .child(halo(c, 60).loop("opacity", { from: 0.25, to: 1, period: 1100 + i * 130 }))
      .children([0, 1, 2].map((k) => frame(k, 3, 55, pic))) });
  });
  return out;
}
