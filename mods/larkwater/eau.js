// Moving water on the river and the lake, over the painted one: one animated picture per stretch (workshop/eau.py).
// With animations off, the painted water shows. In the snow it is all frozen: still pictures, always there (workshop/glace.py).
import { image } from "gpui-kit";
import { div } from "./zoom.js";
const DIR = "mods/larkwater/art/monde";
const AREAS = {"lac": [3748, 804, 596, 564], "haut": [692, 300, 464, 336], "milieu": [1152, 664, 248, 256], "bas": [972, 980, 712, 468]};
const SOURCE = [664, 68, 284, 252]; // around the waterfall, only covered when it freezes
export const frozen = (land) => land.startsWith("neige");
export const water = (land, live) => (live || frozen(land) ? Object.entries(frozen(land) ? { ...AREAS, source: SOURCE } : AREAS).map(([k, [x, y, w, h]]) => div().absolute().left(x).top(y).w(w).h(h)
  .child(image(`${DIR}/eau-${k}-${land}.webp`).id(`eau-${k}-${land}`).size_full())) : []);
