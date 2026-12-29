// Chimney smoke and the waterfall. Both only ever go one way, which native loops cannot do (they swing
// back and forth), so each is one animated picture; with animations off, its first frame.
import { image } from "gpui-kit";
import { div } from "./zoom.js";
const DIR = "mods/larkwater/art/monde";
const pic = (name, land, live) => `${DIR}/${name}-${land}.${live ? "webp" : "png"}`;
// chimney mouths, day and night, and the height of the smoke
const CHIMNEYS = [{ day: [2606, 576], night: [2590, 552], h: 80 }, { day: [2124, 438], night: [2122, 438], h: 52 }, { day: [872, 549], night: [872, 549], h: 48 }];
/** The picture needs its own id: that is where Herdr keeps which frame it is on. */
const show = (id, name, land, live, x, y, w, h) => div().absolute().left(x).top(y).w(w).h(h)
  .child(image(pic(name, land, live)).id(`${id}-${land}-${live}`).size_full());
export function smokes(land, night, live) {
  const list = land.startsWith("neige") ? CHIMNEYS.filter((_, i) => i !== 1) : CHIMNEYS; // the snowy town hall has no chimney
  return list.map((c, i) => {
    const [x, y] = night ? c.night : c.day, w = (c.h * 125) / 160;
    return show(`fumee-${i}`, "fumee", land, live, x - (w * 72) / 352, y - c.h, w, c.h);
  });
}
export const waterfall = (land, live) => ({ z: 280, el: show("cascade", "cascade", land, live, 752, 108, 112, 184) });
