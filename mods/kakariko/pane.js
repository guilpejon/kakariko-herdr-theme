// The line above each terminal: who works in it (click to change them), how it goes, where it is, and four buttons.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run } from "herdr";
import { STATUS, personOf, shortPath, stop } from "./kit.js";
import { P, heart, iconButton, portrait, txt } from "./ui.js";
import { pickCharacter } from "./choix.js";

const TOOLS = [
  { icon: ["right", 11, 9], tip: "Split right", go: (pane) => run("pane.split", { pane, direction: "right" }) },
  { icon: ["down", 11, 9], tip: "Split down", go: (pane) => run("pane.split", { pane, direction: "down" }) },
  { icon: ["zoom"], tip: "Zoom", go: (pane) => run("pane.zoom", { pane }) },
  { icon: ["close"], tip: "Close", go: (pane) => run("pane.close", { pane }) },
];

export default class PaneHead {
  /** The person, their agent and their state; for anything else, just its title. */
  who(p, color) {
    if (!p.terminal || !(p.status || p.program?.shell)) return [txt(p.title || "Terminal", 16, color, 800).flex_none()];
    const me = personOf(p.terminal, p.program);
    const name = h_flex().id(`who-${p.pane}`).flex_none().h_full().gap(7).pr(5).items_center().rounded(3).cursor_pointer().hover((s) => s.bg("#ffffff14"))
      .tooltip("Change character").on_mouse_down("left", stop).on_click(() => pickCharacter(p.terminal))
      .child(portrait(me.who, 26)).child(txt(me.full, 16, color, 800));
    const state = p.status && h_flex().flex_none().h(20).px(6).gap(4).items_center().rounded(3).bg(P.ink).child(heart(p.status, 14)).child(txt(STATUS[p.status] ?? p.status, 14, P[p.status] ?? P.idle, 800));
    return [name, txt(me.program, 14, P.muted).flex_none(), state].filter(Boolean);
  }

  render() {
    const id = props()?.pane, p = panes().find((x) => x.pane === id), base = h_flex().size_full().bg(P.night).border_b(2);
    if (!p) return base.border_color(P.edgeLow);
    const where = [p.status && p.title, shortPath(p.cwd), p.branch && `⎇ ${p.branch}`].filter(Boolean).join("  ·  ");
    return base.id(`head-${id}`).px(8).gap(8).items_center().overflow_hidden()
      .bg(p.focused ? P.cardHi : P.night).border_color(p.focused ? P.gold : P.edgeLow)
      .on_click(() => run("pane.focus", { pane: id }))
      .children(this.who(p, p.focused ? P.goldHi : P.cream))
      .child(txt(where, 14, P.dim).flex_1().min_w(0).truncate())
      .child(h_flex().flex_none().gap(3).children(TOOLS.map((t) => iconButton(`${t.icon[0]}-${id}`, t.icon, () => t.go(id), t.tip))));
  }
}
