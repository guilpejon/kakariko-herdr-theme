// The look of everything around the village: colours, type, frames, buttons, status hearts.
// Lines and surfaces are drawn by Herdr itself; only the small pictures in art/ui/ are images (workshop/interface.py).
import { Background, PathBuilder, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";

export const P = {
  // surfaces, dark to light
  back: "#0c120f", ink: "#0b1410", well: "#101b15", night: "#14221a", panel: "#16271e", card: "#1a2c22", cardHi: "#234031",
  button: "#28493a", buttonHi: "#356350", edge: "#527a5e", edgeLow: "#33513f",
  // text
  cream: "#f4f1dc", muted: "#b3c4a4", dim: "#8fa386", faint: "#62765f",
  gold: "#f0be4c", goldHi: "#ffe28e", goldLow: "#9a6d22",
  // paper, for what the villagers say
  paper: "#f0e6c6", paperInk: "#2a2418", paperSoft: "#65583c", bark: "#2c3b2b", wax: "#b02c33",
  // states
  working: "#7be08a", blocked: "#ff7a62", done: "#ffd257", idle: "#cfd6c4", guard: "#a8b4c4",
};
export const BODY = "Alegreya Sans", HEAD = "Cinzel"; // both in fonts/, SIL Open Font License

/** Text to read, and headings. */
export const txt = (s, size = 16, color = P.cream, weight = 700) => div().font_family(BODY).font_weight(weight).text_size(size).text_color(color).child(`${s ?? ""}`);
export const title = (s, size = 18, color = P.goldHi) => txt(s, size, color, 700).font_family(HEAD);

/** A picture from art/ui/, at the size given. */
export const pic = (name, w, h = w) => image(`mods/kakariko/art/ui/${name}.png`).w(w).h(h).flex_none();

const cover = (el) => el.absolute().left(0).top(0).size_full();
/** A slow fall of light from the top left, behind a panel's content. */
export function dusk() {
  const box = PathBuilder.fill();
  box.move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close();
  return cover(globalThis.window.paint_path(box.build(), Background.linear_gradient(160, P.cardHi, P.well)));
}

// ------------------------------------------------------------------ frames

const ring = (inset, color, w = 1) => div().absolute().left(inset).right(inset).top(inset).bottom(inset).border(w).border_color(color);
/** plain: a thin green line. gold and red: a gold line with a stone in each corner. */
const FRAMES = {
  plain: { lines: [[0, P.ink], [1, P.edge]] },
  gold: { lines: [[2, P.ink], [3, P.gold], [4, P.goldLow], [5, P.ink]], stone: "corner-green-s", size: 14 },
  red: { lines: [[2, P.ink], [3, P.blocked], [4, P.goldLow], [5, P.ink]], stone: "corner-red-s", size: 14 },
  big: { lines: [[4, P.ink], [5, P.goldHi], [6, P.gold], [7, P.goldLow], [8, P.ink]], stone: "corner-green", size: 22 },
};
/** The layers of a frame, to put last in a `.relative()` box. */
export function frame(kind = "plain") {
  const { lines, stone, size } = FRAMES[kind], at = (x, y) => pic(stone, size).absolute()[x](0)[y](0);
  return [...lines.map(([inset, color]) => ring(inset, color)), ...(stone ? [at("left", "top"), at("right", "top"), at("left", "bottom"), at("right", "bottom")] : [])];
}
/** How far a panel's content stays from its edge. */
export const INSET = 14;
export const HEADING = 30;

/** A panel's title line, with a note on its right. */
export const heading = (text, note) => h_flex().flex_none().h(HEADING).px(12).gap(8).items_center().border_b(1).border_color(P.goldLow)
  .child(title(text, 17).flex_1().min_w(0).truncate()).when(Boolean(note), (el) => el.child(txt(note, 14, P.muted)));

/** A framed panel: its title line, then whatever `fill` adds to the column. */
export const panel = (id, head, fill) => div().id(id).relative().bg(P.panel).child(dusk())
  .child(fill(v_flex().absolute().left(INSET).right(INSET).top(INSET).bottom(INSET).child(head))).children(frame("big"));

// ------------------------------------------------------------------ buttons

const press = (_e, cx) => cx.stop_propagation(); // so a press never drags the window or the village
const face = (el, base, light, edge) => el.cursor_pointer().rounded(3).border_1().border_color(edge).bg(base)
  .hover((s) => s.bg(light).border_color(P.goldHi)).active((s) => s.bg(P.night)).on_mouse_down("left", press);

/** content: one element or several. alert: red and gold, for someone who is waiting. */
export function button(id, content, onClick, { tip = null, alert = false } = {}) {
  const el = face(h_flex().id(id), alert ? "#7d1f28" : P.button, alert ? "#a52c33" : P.buttonHi, alert ? P.gold : P.edge)
    .flex_none().h(28).px(11).gap(6).items_center().justify_center().children([content].flat()).on_click(onClick);
  return tip ? el.tooltip(tip) : el;
}

/** The small square ones in a pane's header. */
export const iconButton = (id, [name, w = 9, h = 9], onClick, tip) => face(div().id(id), P.button, P.buttonHi, P.edge)
  .flex_none().w(24).h(22).flex().items_center().justify_center().tooltip(tip).child(pic(name, w, h)).on_click(onClick);

// ------------------------------------------------------------------ states

/** The heart of a session: green at work, red when it needs you, gold when finished, pale at rest. Red and gold beat. */
export function heart(status, size = 18) {
  if (!P[status] || status === "guard") return div().size(size).flex_none();
  const beat = { blocked: [0.35, 540], done: [0.7, 1500] }[status], el = pic(`heart-${status}`, size);
  return beat ? el.loop("opacity", { from: beat[0], to: 1, period: beat[1] }) : el;
}

const MARKS = { blocked: ["mark-need", 10 / 18], done: ["mark-done", 12 / 11] };
/** The gold "!" or tick, `h` high, or null for the other states. */
export const mark = (status, h = 16) => (MARKS[status] ? pic(MARKS[status][0], Math.round(h * MARKS[status][1]), h) : null);

// ------------------------------------------------------------------ faces

/** Someone's face in a small frame (22 in lists, 26 in headers), and the whole person in a tall one. */
export const portrait = (who, size = 22) => pic(`heros/${who}-p${size}`, size);
export const portraitCard = (who) => pic(`heros/${who}-carte`, 66, 98);
