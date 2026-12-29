// Small life on the water: glints on the river and the lake, and two fish that leap. Native loops only, so nothing redraws.
import { div, image } from "./zoom.js";
const GLINTS = [[790, 124, 10], [810, 180, 12], [796, 224, 10], [820, 150, 8], [1080, 380, 18], [1020, 524, 18], [1280, 730, 18], [1344, 816, 16], [1080, 1120, 18], [1320, 1280, 20], [1520, 1380, 20], [3920, 940, 24], [4060, 1000, 30], [4180, 900, 26], [4120, 1080, 28], [4280, 960, 24], [4000, 1040, 22]];
const LEAPS = [{ x: 4080, y: 1010, every: 4600 }, { x: 4220, y: 900, every: 5900 }];

const glint = ([x, y, w], i, bright) => div().absolute().left(x).top(y).w(w).h(2).rounded_full().bg("#e6f8ff")
  .loop("opacity", { from: 0, to: bright, period: 1500 + (i * 353) % 2900 }).loop("left", { from: x - 4, to: x + 6, period: 3100 + (i * 577) % 4300 });
/** Out of sight for most of the loop (an opacity far below 0), so it only shows at the top of its leap. */
const leap = ({ x, y, every }, night) => div().absolute().left(x).top(y).w(0).h(0)
  .child(div().absolute().left(-12).top(-3).w(24).h(7).rounded_full().border_1().border_color("#e6f8ffb0").loop("opacity", { from: 1, to: -4, period: every, easing: "linear" }))
  .child(image(`mods/kakariko/art/fish/fish${night ? "-n" : ""}.png`).absolute().left(-9).top(-8).w(18).h(14)
    .loop("top", { from: -2, to: -28, period: every, easing: "ease-out" }).loop("opacity", { from: -4, to: 1.5, period: every, easing: "linear" }));

/** Nothing moves on a frozen lake. */
export const lake = (night, ice) => (ice ? [] : [...GLINTS.map((g, i) => ({ z: 0, el: glint(g, i, night ? 0.4 : 0.8) })), ...LEAPS.map((l) => ({ z: l.y, el: leap(l, night) }))]);
