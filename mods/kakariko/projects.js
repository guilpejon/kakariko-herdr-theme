// The left column: every project with its sessions, and the buttons that start new ones.
// A project's frame is gold when it is the one shown, and red when someone in it needs you.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, spaces } from "herdr";
import { clip, count, personOf, projectName } from "./kit.js";
import { P, button, frame, heading, heart, panel, pic, portrait, txt } from "./ui.js";
import { startAgent } from "./portes.js";

const TALLY = [["blocked", "need you"], ["done", "finished"], ["working", "working"], ["idle", "idle"]];
const FACES = 3; // portraits shown on a session's line
const START = [
  [["Claude", "New Claude session in this project", () => run("tab.new", { argv: ["claude"] })], ["Codex", "New Codex session in this project", (_e, cx) => cx.spawn(() => startAgent("codex"))]],
  [["Terminal", "New terminal in this project (cmd-t)", () => run("tab.new", {})], ["Project", "New project (cmd-n)", () => run("space.new", {})]],
];
const terminals = (space) => space.tabs.reduce((n, tab) => n + (tab.panes ?? 0), 0);

export default class Projects {
  /** "2 working", with its heart. */
  tally(status, word, n) {
    const urgent = status === "blocked";
    return h_flex().flex_none().h(22).px(6).gap(4).items_center().rounded(3).bg(urgent ? "#4a1418" : P.night).border_1().border_color(urgent ? P.wax : P.edgeLow)
      .child(heart(status, 14)).child(txt(`${n} ${word}`, 14, urgent ? "#ffd8cc" : P.cream));
  }

  /** A session: its state, its name, and who is in it. */
  session(space, tab, crew) {
    const here = space.active && tab.active, urgent = tab.status === "blocked", [ink, soft] = here ? [P.paperInk, P.paperSoft] : [urgent ? "#ffd8cc" : P.cream, P.dim];
    const told = crew[0]?.title, name = tab.named ? tab.name : told && told !== crew[0].program?.name ? told : `Session ${tab.index}`;
    const spare = crew.length - FACES;
    return h_flex().id(`session-${tab.id}`).h(28).px(5).gap(6).items_center().rounded(3).cursor_pointer()
      .bg(here ? P.paper : urgent ? "#4a1a1a" : "#00000000").when(!here, (el) => el.hover((s) => s.bg("#ffffff12")))
      .tooltip(`${name}${tab.panes > 1 ? `\n${count(tab.panes, "terminal")}` : ""}`)
      .on_click(() => { if (!space.active) run("space.select", { id: space.id }); run("tab.select", { id: tab.id }); })
      .child(tab.status ? heart(tab.status, 14) : div().flex_none().w(14).flex().justify_center().child(div().size(5).rounded_full().bg(soft)))
      .child(txt(clip(name, 40), 15, ink, here ? 800 : 700).flex_1().min_w(0).truncate())
      .when(tab.panes > 1, (el) => el.child(txt(`×${tab.panes}`, 14, soft).flex_none()))
      .children(crew.slice(0, FACES).map((a) => portrait(personOf(a.address, a.program).who)))
      .when(spare > 0, (el) => el.child(txt(`+${spare}`, 14, soft).flex_none()));
  }

  project(space, everyone) {
    const crew = everyone.filter((a) => a.space === space.id), name = projectName(space.name), urgent = crew.some((a) => a.status === "blocked");
    const tallies = TALLY.map(([status, word]) => [status, word, crew.filter((a) => a.status === status).length]).filter(([, , n]) => n);
    const number = div().flex_none().size(32).rounded_full().border_2().border_color(urgent ? P.blocked : space.active ? P.gold : P.edge).bg(P.well)
      .flex().items_center().justify_center().child(txt(space.index ?? "", 16, P.goldHi, 800));
    const head = h_flex().id(`project-head-${space.id}`).h(44).px(4).gap(9).items_center().rounded(3).cursor_pointer().hover((s) => s.bg("#ffffff0c"))
      .tooltip(`${name}${space.machine ? ` on ${space.machine}` : ""}${space.index <= 9 ? ` (ctrl-${space.index})` : ""}`)
      .on_click(() => run("space.select", { id: space.id })).child(number)
      .child(v_flex().flex_1().min_w(0)
        .child(txt(name, 18, space.active ? P.goldHi : P.cream, 800).line_height(1.15).truncate())
        .child(txt(`${count(crew.length, "agent")} · ${count(terminals(space), "session")}`, 14, P.muted).line_height(1.15).truncate()));
    return div().id(`project-${space.id}`).relative().flex_none().bg(space.active ? P.cardHi : P.card)
      .child(v_flex().p(11).gap(3).child(head)
        .when(tallies.length > 0, (el) => el.child(h_flex().flex_wrap().gap(4).pb(3).children(tallies.map((x) => this.tally(...x)))))
        .children(space.tabs.filter((tab) => tab.active || !tab.settled).map((tab) => this.session(space, tab, crew.filter((a) => a.tab === tab.id)))))
      .children(frame(urgent ? "red" : space.active ? "gold" : "plain"));
  }

  render() {
    const all = spaces(), everyone = agents(), total = all.reduce((n, s) => n + terminals(s), 0);
    const start = ([label, tip, go]) => button(`new-${label}`, [pic("plus", 11), txt(label, 15, P.cream, 800)], go, { tip }).flex_1();
    return panel("projects", heading("Projects", count(total, "session")), (column) => column
      .child(v_flex().id("project-list").flex_1().min_h(0).overflow_y_scrollbar().pt(8).pb(8).gap(8)
        .children(all.map((s) => this.project(s, everyone)))
        .child(v_flex().flex_none().gap(6).children(START.map((row) => h_flex().gap(6).children(row.map(start))))))).size_full();
  }
}
