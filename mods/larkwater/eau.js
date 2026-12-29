// Moving water on the river and the lake, over the painted one: one animated picture per stretch (workshop/eau.py).
// With animations off, the painted water shows.
import { image } from "gpui-kit";
import { div } from "./zoom.js";
const DIR = "mods/larkwater/art/monde";
const AREAS = {"lac": [3748, 804, 596, 564], "haut": [692, 300, 464, 336], "milieu": [1152, 664, 248, 256], "bas": [972, 980, 712, 468]};
export const water = (land, live) => (live ? Object.entries(AREAS).map(([k, [x, y, w, h]]) => div().absolute().left(x).top(y).w(w).h(h)
  .child(image(`${DIR}/eau-${k}-${land}.webp`).id(`eau-${k}-${land}`).size_full())) : []);
