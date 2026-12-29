// The slips of paper at the top left of the village: who needs you (until you answer), then who has just finished (a few seconds).
import { run } from "herdr";
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { HOMES, PLACES } from "./lieux.js";
import { clock, personOf, projectName, stop } from "./kit.js";
import { P, mark, txt } from "./ui.js";

const STAY = 8000, FADE = 600, MOST = 2;

export class Cards {
  constructor() { this.news = new Map(); this.watching = false; } // address -> { status, at, over }

  /** The first look only notes who is already done: that is no news. */
  watch(cx, list) {
    const now = Date.now(), next = new Map();
    for (const a of list) {
      const was = this.news.get(a.address), same = was?.status === a.status;
      const n = same ? was : { status: a.status, at: a.status === "blocked" ? a.since ?? now : now, over: a.status === "done" && !(was && this.watching) };
      if (a.focused) n.over = true; // you are there: nothing left to tell
      if (!same && a.status === "done" && !n.over) for (const ms of [STAY, STAY + FADE]) cx.timer.after(ms, (cx) => cx.notify());
      next.set(a.address, n);
    }
    this.news = next;
    this.watching = true;
  }
  /** The village is hidden: no late news when it is shown again. */
  sleep() { this.watching = false; }

  card(a, { at }, live, width) {
    const me = personOf(a.address, a.program), urgent = a.status === "blocked", over = !urgent && Date.now() - at >= STAY, sign = mark(a.status, 18);
    const tab = a.tab_name && !/^\d+$/.test(a.tab_name) ? a.tab_name : a.title, where = [projectName(a.space_name), tab].filter(Boolean).join(" · ");
    return h_flex().id(`card-${a.address}-${a.status}-${at}`).w(Math.min(320, width)).px(8).py(5).gap(9).items_center().rounded(4)
      .bg(P.paper).border_2().border_color(urgent ? P.wax : P.bark).cursor_pointer().hover((s) => s.bg(P.cream))
      .opacity(over ? 0 : 1).transition("opacity", { duration: FADE, easing: "ease-in-out" })
      .tooltip(`${me.full} · ${me.program}\n${me.atHome ? HOMES[me.who].at : PLACES[me.trade]} · ${clock(new Date(at))}\nClick to go there`)
      .on_mouse_down("left", stop).on_click(() => run("agent.focus", { terminal: a.address }))
      .child(div().flex_none().size(26).rounded(4).bg(P.bark).flex().items_center().justify_center().child(urgent && live ? sign.loop("opacity", { from: 0.3, to: 1, period: 520 }) : sign))
      .child(v_flex().flex_1().min_w(0).child(txt(`${me.name} ${urgent ? "needs you" : "has finished"}`, 16, urgent ? P.wax : P.paperInk, 800).line_height(1.15).truncate())
        .child(txt(where, 14, P.paperSoft).line_height(1.15).truncate()));
  }

  view(list, live, width) {
    const now = Date.now(), fresh = (a) => { const n = this.news.get(a.address); return n && !n.over && (a.status === "blocked" || (a.status === "done" && now - n.at < STAY + FADE)) ? n : null; };
    const shown = list.map((a) => [a, fresh(a)]).filter(([, n]) => n).sort(([a, m], [b, n]) => (b.status === "blocked") - (a.status === "blocked") || n.at - m.at);
    return v_flex().absolute().left(10).top(10).gap(6).children(shown.slice(0, MOST).map(([a, n]) => this.card(a, n, live, width)));
  }
}
