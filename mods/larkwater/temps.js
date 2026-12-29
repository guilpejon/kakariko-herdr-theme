// What falls from the sky: one endless square tile of drops or flakes, repeated three times across the land.
import { image } from "gpui-kit";
import { div } from "./zoom.js";
const DIR = "mods/larkwater/art/monde", SIDE = 1448;
export function falling(kind, live) {
  if (!kind) return [];
  return [0, 1, 2].map((i) => div().absolute().left(i * SIDE).top(0).w(SIDE).h(SIDE)
    .child(image(`${DIR}/${kind}-fx.${live ? "webp" : "png"}`).id(`${kind}-fx-${i}-${live}`).size_full()));
}
