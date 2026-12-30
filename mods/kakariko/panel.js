// The panel beside the village: the map, the two switches, and the villager you are with.
// Under the terminal it is part of the village's own strip; in the other modes it is a block of its own ("commande"),
// which follows the village through the shared store and asks it to move the same way.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, focused, run, setShared, shared } from "herdr";
import { STATUS, guards, personOf, visit } from "./kit.js";
import { INSET, P, button, frame, heading, heart, panel, pic, portraitCard, title, txt } from "./ui.js";
import { WORLD } from "./monde-data.js";
import { landShown } from "./ciel.js";
import { pickCharacter } from "./choix.js";
import { soundOn, toggleSound } from "./sons.js";
import { appZoom } from "./zoom.js";

export const WIDTH = 262; // the same as the project list, so both columns line up
export const VIEW = "kakariko.view", GOTO = "kakariko.goto", MOVING = "kakariko.anim"; // what the blocks tell each other

/** The whole land, a dot per villager, and the part on screen. view: { cam, top, vw, vh, dots }, in village units. */
function map(view, width, go) {
  const w = width - 2 * INSET - 10, k = w / WORLD.w, h = WORLD.h * k;
  const box = { left: view.cam * k, top: view.top * k, w: view.vw * k, h: Math.min(h, view.vh * k) };
  return div().relative().flex_none().p(5).bg(P.ink)
    .child(div().id("map").relative().w(w).h(h).overflow_hidden().cursor_pointer().tooltip("Click to look there")
      .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); const p = e.local_position, A = appZoom(); if (p) go({ x: p.x / (k * A), y: p.y / (k * A) }, cx); })
      .child(image(`mods/kakariko/art/monde/minicarte-${landShown()}.png`).w(w).h(h))
      .children(view.dots.map(([x, y, status]) => div().absolute().left(x * k - 4).top(y * k - 7).size(8).rounded_full().border_1().border_color(P.ink).bg(P[status] ?? P.cream)))
      .child(div().absolute().left(box.left).top(box.top).w(box.w).h(box.h).rounded(2).border_2().border_color(P.paper)))
    .children(frame());
}

const onOff = (id, label, on, flip, tip) => button(id, [...label.map((s) => txt(s, 15, P.cream, 800)), txt(on ? "on" : "off", 15, on ? P.working : P.muted, 800)], flip, { tip }).flex_1().min_w(0).px(6);
const switches = () => {
  const moving = shared(MOVING) !== false, loud = soundOn();
  return h_flex().flex_none().w_full().gap(4)
    .child(onOff("animations", ["Animations"], moving, () => setShared(MOVING, !moving), moving ? "Click for still pictures, which use less power" : "Click to bring the village to life"))
    .child(onOff("sounds", ["♪", "Sounds"], loud, toggleSound, loud ? "Click for silence" : "Click to turn the village's sounds on"));
};

function person(a) {
  if (!a) return v_flex().flex_1().gap(4).items_center().justify_center().child(txt("Nobody selected", 16, P.muted)).child(txt("Click a villager", 14, P.dim));
  const me = personOf(a.address, a.program), line = (s, size, color) => txt(s, size, color).line_height(1.25).truncate();
  return h_flex().flex_1().min_h(0).pt(6).gap(10).items_start()
    .child(div().id("change").flex_none().cursor_pointer().hover((s) => s.opacity(0.85)).tooltip("Change character").on_click(() => pickCharacter(a.address)).child(portraitCard(me.who)))
    .child(v_flex().flex_1().min_w(0).gap(4).child(title(me.name, 19).truncate()).child(line(me.about, 15, P.cream)).child(line(me.program, 14, P.muted))
      .child(h_flex().gap(5).items_center().when(a.status !== "guard", (el) => el.child(heart(a.status, 14))).child(txt(STATUS[a.status] ?? "", 15, P[a.status] ?? P.idle, 800)))
      .child(h_flex().pt(4).gap(6)
        .child(button("go", txt("Go", 15, P.cream, 800), () => visit(a, run), { tip: "Go to this session" }))
        .child(button("next", [txt("Next", 15, P.cream, 800), pic("next", 9)], () => run("agent.next", {}), { tip: "Go to the next session" }))));
}

export const villagePanel = (width, view, who, go) => panel("commande", heading("Map"), (column) => column.gap(6).child(map(view, width, go)).child(switches()).child(person(who)));

export class Panel {
  init() { this.w = WIDTH; this.win = null; } // win: the width in window px

  render() {
    if (this.win) this.w = this.win / appZoom();
    const f = focused(), here = f?.agent ?? f?.terminal, who = [...agents(), ...guards()].find((a) => a.address === here);
    const view = { cam: 0, top: 0, vw: WORLD.w, vh: WORLD.h, dots: [], ...shared(VIEW) };
    return div().id("panel").size_full()
      .on_size_change((s, cx) => { if (Math.abs(s.width - (this.win ?? 0)) > 1) { this.win = s.width; cx.notify(); } })
      .child(villagePanel(this.w, view, who, (p) => setShared(GOTO, { ...p, at: Date.now() })).size_full());
  }
}
