// The bar along the top: the village's name, how many are at work, where you are, who is waiting, how the window is
// arranged, what you picked up, and the sky. The empty parts drag the window.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, layout, nextCommand, run, spaces, window as win } from "herdr";
import { clip, clock, count, personOf, projectName, stop } from "./kit.js";
import { P, button, heart, mark, pic, title, txt } from "./ui.js";
import { LANDS, chooseSky, iconOf, pickedSky, skyReport } from "./ciel.js";
import { pickSky } from "./cieux.js";
import { TOKEN, tokens } from "./skulltula.js";
import { PURSE, purse } from "./rubis.js";

// ------------------------------------------------------------------ the three ways to share the window

/** Which blocks each mode shows, and how tall the terminal is. Layout commands, so Herdr remembers the mode. */
const MODES = {
  workshop: { name: "Workshop", tip: "The terminal fills the window, the village goes below", next: "focus", show: ["place"], hide: ["place-immersion", "commande"], terminal: { weight: 1 } },
  focus: { name: "Focus", tip: "Only the terminal, the village is hidden (ctrl-shift-j)", next: "immersion", show: ["commande"], hide: ["place", "place-immersion"], terminal: { weight: 1 } },
  immersion: { name: "Immersion", tip: "The village fills the window, the terminal goes below (ctrl-shift-i)", next: "workshop", show: ["place-immersion", "commande"], hide: ["place"], terminal: { px: 400 } },
};
/** Is this block of the layout on show? */
export function onShow(id) {
  const look = (n) => (n?.id === id ? [!n.hidden] : (n?.children ?? []).flatMap(look));
  try { return look(layout())[0] ?? false; } catch { return false; }
}
const mode = () => (onShow("place-immersion") ? "immersion" : onShow("place") ? "workshop" : "focus");
function arrange(name) {
  const m = MODES[name];
  for (const id of m.hide) run("layout.hide", { id });
  for (const id of m.show) run("layout.show", { id });
  run("layout.resize", { id: "arene", ...m.terminal });
}

// ------------------------------------------------------------------ the bar

const item = (id, tip) => h_flex().id(id).flex_none().h(40).gap(5).px(6).items_center().tooltip(tip);

export default class Header {
  init(_p, cx) {
    cx.timer.every(20_000, (cx) => cx.notify()); // the clock
    // keys.json: ctrl-shift-i is "kakariko.mode", ctrl-shift-j "kakariko.focus"; again, and it is back to the workshop
    cx.spawn(async (cx) => {
      while (true) {
        const asked = { mode: "immersion", focus: "focus" }[await nextCommand()];
        if (asked) { arrange(mode() === asked ? "workshop" : asked); cx.notify(); }
      }
    });
  }

  atWork(all) {
    const busy = all.filter((a) => a.status === "working").length;
    return h_flex().id("at-work").flex_none().h(36).px(11).gap(9).items_center().rounded(3).bg(P.well).border_1().border_color(P.edge).tooltip(`${busy} of ${count(all.length, "agent")} working`)
      .child(heart(busy ? "working" : "idle", 20))
      .child(v_flex().child(txt(`${busy} / ${all.length}`, 17, P.cream, 800).line_height(1)).child(txt("working", 13, P.muted).line_height(1)));
  }

  /** Project, session and branch. */
  whereabouts(all) {
    const space = spaces().find((s) => s.active), tab = space?.tabs.find((x) => x.active);
    if (!space) return null;
    const project = projectName(space.name), name = !tab ? "" : tab.named ? tab.name : all.find((a) => a.tab === tab.id)?.title || `Session ${tab.index}`;
    return h_flex().id("whereabouts").min_w(0).max_w(760).gap(9).items_center().tooltip([project, name].filter(Boolean).join("\n"))
      .child(txt(project, 18, P.goldHi, 800).flex_none())
      .when(Boolean(name), (el) => el.child(txt("›", 17, P.dim).flex_none()).child(txt(clip(name, 60), 16).min_w(0).truncate()))
      .when(Boolean(space.branch), (el) => el.child(txt(`⎇ ${space.branch}`, 14, P.working).flex_none().px(7).py(2).rounded(3).bg(P.well)));
  }

  /** Whoever needs you, or else whoever has finished: a click goes to the first. */
  waiting(all) {
    const status = ["blocked", "done"].find((s) => all.some((a) => a.status === s));
    if (!status) return null;
    const line = all.filter((a) => a.status === status), urgent = status === "blocked", first = personOf(line[0].address, line[0].program);
    const says = line.length > 1 ? `${line.length} ${urgent ? "are waiting" : "have finished"}` : `${first.name} ${urgent ? "is waiting" : "has finished"}`;
    return button("waiting", [mark(status), txt(says, 16, urgent ? P.goldHi : P.cream, 800)], () => run("agent.focus", { terminal: line[0].address }), { alert: urgent, tip: `Go to ${first.full}` });
  }

  modeButton() {
    const now = MODES[mode()];
    return button("mode", txt(now.name, 16, P.cream, 800), () => arrange(now.next), { tip: `${now.tip}\nClick for ${MODES[now.next].name}` });
  }

  /** The rupees in the bag and the gold spider's tokens, each a secret until the first one. */
  finds() {
    const rupees = purse(), spider = tokens();
    return [
      rupees > 0 && item("purse", `${count(rupees, "rupee")} in your bag\nGreen is worth 1, blue 5, red 20. They grow back in the grass.`)
        .child(image(PURSE).w(13).h(22).flex_none()).child(txt(rupees, 20, P.goldHi, 800)),
      spider.n > 0 && item("tokens", `${count(spider.n, "gold spider token")}\n${spider.tonight ? "You caught tonight's spider" : "One hides somewhere new every night"}`)
        .child(image(TOKEN).w(25).h(22).flex_none()).child(txt(spider.n, 20, P.goldHi, 800)),
    ];
  }

  /** The real sky, always; a picked one is announced beside it, by the button that ends it. */
  sky() {
    const real = skyReport(), village = mode() !== "focus", picked = village ? pickedSky() : null; // without a village there is no sky to pick
    return [
      picked && button("sky-back", [pic(`ic-${iconOf(picked)}`, 18), txt(LANDS[picked].name, 16, P.muted), pic("close", 9)], () => chooseSky(null),
        { tip: `You picked this sky for the village.\nClick to go back to the real one: ${real.text}` }),
      item("sky", village ? `${real.text}\nClick to choose the village's sky` : real.text)
        .when(village, (el) => el.cursor_pointer().on_mouse_down("left", stop).on_click(() => pickSky()))
        .child(pic(`ic-${real.icon}`, 20)).when(Boolean(real.temp), (el) => el.child(txt(real.temp, 20, P.cream, 800))).child(txt(clock(new Date()), 20, P.goldHi, 800)),
    ];
  }

  render() {
    const all = agents(), w = win(), lights = (w?.platform ?? "macos") === "macos" && !w?.fullscreen; // the Mac's window buttons sit on the bar
    return h_flex().id("header").size_full().pl(lights ? 84 : 10).pr(10).gap(8).items_center().overflow_hidden().bg(P.panel).border_b(2).border_color(P.gold)
      .child(pic("emblem", 42)).child(title("Kakariko", 20).flex_none())
      .child(this.atWork(all))
      .child(div().flex_1().min_w(0).flex().justify_center().children([this.whereabouts(all)].filter(Boolean)))
      .children([this.waiting(all), this.modeButton(), ...this.finds(), ...this.sky()].filter(Boolean));
  }
}
