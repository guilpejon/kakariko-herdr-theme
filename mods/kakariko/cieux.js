// The sky picker: automatic (the real time and weather) or any one sky, in one popup. A picked sky stays until
// automatic is chosen again, here or with the button in the header.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, openOverlay, props } from "herdr";
import { LANDS, chooseSky, iconOf, pickedSky, skyReport } from "./ciel.js";
import { gradient } from "./kit.js";
import { P, bar, frame, frameT, pic, title, txt } from "./ui.js";

const COLS = 4, CELL = { w: 150, h: 84 }, AUTO = 62, GAP = 6, PAD = 8, T = frameT("cadre");
const ROWS = Math.ceil(Object.keys(LANDS).length / COLS);
const W = COLS * CELL.w + (COLS - 1) * GAP + 2 * (PAD + T), H = 30 + AUTO + ROWS * (CELL.h + GAP) + 2 * (PAD + T);

/** Opens the picker at the pointer. */
export const pickSky = () => openOverlay({ mod: "kakariko", props: { role: "cieux" }, kind: "popup", frame: "none", width: W, height: H });

export class Cieux {
  render() {
    const { overlay } = props() ?? {}, picked = pickedSky(), real = skyReport();
    const tile = (id, sky, el) => {
      const on = sky === picked;
      return el.id(id).relative().flex_none().cursor_pointer().bg(on ? P.enamelHi : P.night).hover((s) => s.bg(P.enamelHi))
        .on_click(() => { chooseSky(sky); if (overlay) closeOverlay(overlay); });
    };
    const edge = (sky) => frame(sky === picked ? "fin-or" : "fin");
    const auto = tile("ciel-auto", null, h_flex()).w(COLS * CELL.w + (COLS - 1) * GAP).h(AUTO).px(14).gap(12).items_center()
      .child(pic(`ic-${real.icon}`, 28, 28))
      .child(v_flex().flex_1().min_w(0)
        .child(txt("Automatic", 16, picked ? P.cream : P.goldHi, 800).line_height(1.2))
        .child(txt(`Follows the time and weather where you are. Now: ${real.text}`, 13, P.muted, 700).line_height(1.2).truncate()))
      .when(!picked, (el) => el.child(txt("in use", 13, P.gold, 700).flex_none()))
      .children(edge(null));
    const cell = ([sky, look]) => tile(`ciel-${sky}`, sky, v_flex()).w(CELL.w).h(CELL.h).pt(7).gap(3).items_center()
      .child(image(`mods/kakariko/art/monde/minicarte-${sky}.png`).w(CELL.w - 14).h((CELL.w - 14) / 3).flex_none())
      .child(h_flex().gap(5).items_center().child(pic(`ic-${iconOf(sky)}`, 16, 16))
        .child(txt(look.name, 14, sky === picked ? P.goldHi : P.cream, 800).whitespace_nowrap()))
      .children(edge(sky));
    return div().id("cieux").w(W).h(H).relative().bg(P.leather)
      .child(gradient("#20372b", "#101b15", 165))
      .child(v_flex().absolute().left(T).right(T).top(T).bottom(T)
        .child(div().relative().flex_none().h(30).children(bar("bandeau"))
          .child(h_flex().absolute().left(24).right(24).top(0).bottom(0).items_center().child(title("The sky over the village", 16, P.goldHi))))
        .child(h_flex().flex_wrap().gap(GAP).p(PAD).child(auto).children(Object.entries(LANDS).map(cell))))
      .children(frame("cadre"));
  }
}
