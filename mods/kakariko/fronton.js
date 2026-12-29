// The pediment (top bar, window drag): a carved oak beam with iron straps and a gold bead.
// Left, the crest and title in a gold cartouche. Then ornate plaques, strategy-game
// style: Gold = Claude account A, Wood = account B (left this week, the 5-hour window under
// it), Heroes = agents at work / in the village, Fair = the next weekly reset.
// Gold, Wood and Fair are an optional cduo integration: they only appear when the quota
// files exist (see readQuotas in kit.js); without them the header shows Heroes only. In the middle,
// the district's banner and a parchment scroll with the district and quest. On the right,
// the waiting-heroes button (click: go to the next one), then the sky, the
// temperature and the hour (click: the sky picker). Before the sky, the rupees picked up and the gold spider tokens, once there are some.

import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, agents, run, props, layout, nextCommand, window as appWindow } from "herdr";
import { VILLAGE, district, clip, heroOf, heroTitle, hourName, hhmm, readQuotas, left } from "./kit.js";
import { gem, P, DECO, TEXTE, bar, pic, txt, button, mark, banner } from "./ui.js";
import { DEMO_SPACES } from "./demo.js";
import { t, detectLang } from "./i18n.js";
import { LANDS, chooseSky, iconOf, pickedSky, skyReport } from "./ciel.js";
import { pickSky } from "./cieux.js";
import { TOKEN, tokens } from "./skulltula.js";
import { PURSE, purse } from "./rubis.js";

// Immersive mode lives in the one layout: the big village (place-immersion) and the command panel
// (commande) are shown, the bottom village (place) hidden, and the terminal (arene) shrinks to 400 px.
// Focus mode hides both villages but keeps the command panel under the board: the terminal takes the rest.
// These are layout clicks, so the mode survives restarts.
const node = (n, id) => (!n || typeof n !== "object" ? null : n.id === id ? n : (n.children ?? []).map((c) => node(c, id)).find(Boolean) ?? null);
export function immersive() {
  try { const n = node(layout(), "place-immersion"); return Boolean(n && !n.hidden); } catch { return false; }
}
/** "immersion", "focus" (no village at all) or "workshop". */
function currentMode() {
  if (immersive()) return "immersion";
  try { return node(layout(), "place")?.hidden ? "focus" : "workshop"; } catch { return "workshop"; }
}
function setMode(mode) {
  const imm = mode === "immersion";
  run(imm ? "layout.show" : "layout.hide", { id: "place-immersion" });
  run(mode === "workshop" ? "layout.hide" : "layout.show", { id: "commande" }); // the workshop's village strip has its own
  run(mode === "workshop" ? "layout.show" : "layout.hide", { id: "place" });
  run("layout.resize", imm ? { id: "arene", px: 400 } : { id: "arene", weight: 1 });
}
/** Into this mode, or back to the workshop when already in it. */
const toggleMode = (mode) => setMode(currentMode() === mode ? "workshop" : mode);

const PW = 136; // plaque width

export default class Fronton {
  init(_p, cx) {
    detectLang(cx); // the system language, shared with every copy of the mod
    this.now = new Date();
    this.q = [];
    const tick = (cx) => {
      this.now = new Date();
      cx.spawn(async (cx) => { this.q = await readQuotas(); cx.notify(); });
    };
    tick(cx);
    cx.timer.every(60_000, tick);
    // KEYS.json: ctrl-shift-i "kakariko.mode", ctrl-shift-j "kakariko.focus"
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "mode") toggleMode("immersion");
        else if (c === "focus") toggleMode("focus");
        else continue;
        cx.notify();
      }
    });
  }

  /** An ornate plaque: icon in its gold socket, the value, a caption. */
  plaque(id, icon, main, sub, tip, warn) {
    return div().id(id).relative().flex_none().w(PW).h(40).tooltip(tip)
      .child(pic("plaque", PW, 40).absolute().left(0).top(0))
      .child(div().absolute().left(4).top(4).w(32).h(32).flex().items_center().justify_center().child(icon))
      .child(v_flex().absolute().left(42).top(4).bottom(4).right(8).justify_center().gap(0)
        .child(txt(main, 18, warn ? P.blocked : P.cream, 800).line_height(1.05))
        .when(Boolean(sub), (el) => el.child(txt(sub, 13, P.muted, 700).line_height(1.05).truncate())));
  }

  quota(acc, label, icon) {
    const q = this.q.find((x) => x.acc === acc) ?? { missing: true };
    if (q.missing || !q.week) return null; // no quota file: no plaque at all
    const rem = Math.max(0, 100 - q.week.used);
    const five = q.five ? t("five", 100 - q.five.used) : t("account", acc);
    const tip = t("quotaTip", label, acc, rem, left(q.week.resets) || "?", q.five ? 100 - q.five.used : null, q.five?.resets ? left(q.five.resets) : "", q.stale);
    return this.plaque(`res-${acc}`, icon, `${t("pct", rem)}${q.stale ? " ?" : ""}`, five, tip, rem <= 20);
  }

  /** The mode switch: one button, labelled with the mode shown now; a click goes to the next. */
  mode() {
    const now = currentMode();
    const next = { workshop: "focus", focus: "immersion", immersion: "workshop" }[now];
    return button("mode", txt(t(now), 16, P.cream, 800), () => setMode(next), { h: 28, tip: `${t(`${now}Tip`)}\n→ ${t(next)}` });
  }

  render(_cx) {
    const sp = (props()?.demo ? DEMO_SPACES : spaces()).find((s) => s.active);
    const tab = sp?.tabs.find((t) => t.active);
    const d = sp ? district(sp) : null;
    const all = agents();
    const blocked = all.filter((a) => a.status === "blocked");
    const done = all.filter((a) => a.status === "done");
    const busy = all.filter((a) => a.status === "working").length;
    const win = appWindow();
    const mac = (win?.platform ?? "macos") === "macos" && !win?.fullscreen;
    const resets = this.q.map((q) => q.week?.resets).filter(Boolean);
    const fair = resets.length ? left(Math.min(...resets)) : "";
    const gold = this.quota("A", t("gold"), pic("ic-or", 32, 24));
    const wood = this.quota("B", t("wood"), pic("ic-bois", 36, 28));

    const waiting = blocked.length ? blocked : done;
    let alert = null;
    if (waiting.length) {
      const isB = blocked.length > 0;
      const h = heroOf(waiting[0].address, waiting[0].program);
      alert = button("alerte", [
        mark(isB ? "blocked" : "done"),
        txt(waiting.length > 1 ? t("waitingMany", waiting.length, isB) : t("waitingOne", h.name, isB), 16, isB ? P.goldHi : P.cream, 800),
      ], () => run("agent.focus", { terminal: waiting[0].address }), {
        face: isB ? "or" : "", h: 28,
        tip: t("waitingTip", heroTitle(h), isB),
      });
    }

    // where you are: project, session, branch
    const name = tab ? (tab.named ? tab.name : all.find((a) => a.tab === tab.id)?.title || `Session ${tab.index}`) : "";
    const scroll = d && h_flex().id("lieu").flex_shrink(1).min_w(0).max_w(760).h(44).gap(9).items_center().tooltip(`${d.nom}${name ? `\n${name}` : ""}`)
      .child(txt(d.nom, 18, P.goldHi, 800).flex_none())
      .when(Boolean(name), (el) => el.child(txt("›", 17, P.dim, 800).flex_none()).child(txt(clip(name, 60), 16, P.cream, 700).min_w(0).truncate()))
      .when(Boolean(sp.branch), (el) => el.child(h_flex().flex_none().h(22).px(7).items_center().rounded(3).bg(P.well).child(txt(`⎇ ${sp.branch}`, 14, P.working, 700))));
    // the real sky, always; a picked one is announced beside it, by the button that ends it
    const sky = skyReport(), village = currentMode() !== "focus"; // without a village there is no sky to pick
    const picked = village ? pickedSky() : null;
    const hour = h_flex().id("heure").flex_none().h(40).gap(6).px(6).items_center()
      .tooltip(village ? `${sky.text}\nClick to choose the village's sky` : sky.text)
      .when(village, (el) => el.cursor_pointer().on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => pickSky()))
      .child(pic(`ic-${sky.icon}`, 20, 20))
      .when(Boolean(sky.temp), (el) => el.child(txt(sky.temp, 20, P.cream, 800)))
      .child(txt(hhmm(this.now), 20, P.goldHi, 800));
    const gs = tokens(); // a secret until the first one is found
    const spiders = gs.n > 0 && h_flex().id("jetons").flex_none().h(40).gap(5).px(6).items_center()
      .tooltip(`${gs.n} gold spider token${gs.n > 1 ? "s" : ""}\n${gs.tonight ? "You caught tonight's spider" : "One hides somewhere new every night"}`)
      .child(image(TOKEN).w(25).h(22).flex_none()).child(txt(gs.n, 20, P.goldHi, 800));
    const rupees = purse();
    const pouch = rupees > 0 && h_flex().id("bourse").flex_none().h(40).gap(5).px(6).items_center()
      .tooltip(`${rupees} rupee${rupees > 1 ? "s" : ""} in your bag\nGreen is worth 1, blue 5, red 20. They grow back in the grass.`)
      .child(image(PURSE).w(13).h(22).flex_none()).child(txt(rupees, 20, P.goldHi, 800));
    const back = picked && button("ciel-auto", [pic(`ic-${iconOf(picked)}`, 18, 18), txt(LANDS[picked].name, 16, P.muted, 700), pic("ic-close", 13, 11)],
      () => chooseSky(null), { h: 28, tip: `You picked this sky for the village.\nClick to go back to the real one: ${sky.text}` });

    return div().id("fronton").size_full().relative().overflow_hidden().bg(P.well)
      .children(bar("poutre"))
      .child(h_flex().absolute().left(mac ? 84 : 10).right(10).top(0).h(44).gap(8).items_center()
        .child(h_flex().flex_none().gap(8).items_center().child(pic("blason", 42, 42))
          .child(div().font_family("Cinzel").font_weight(700).text_size(20).text_color(P.goldHi).child("Kakariko")))
        .when(Boolean(gold), (el) => el.child(gold))
        .when(Boolean(wood), (el) => el.child(wood))
        .child(this.plaque("res-heros", gem(busy ? "working" : "idle"), `${busy} / ${all.length}`, t("heroesAtWork"), t("heroesTip", busy, all.length)))
        .when(resets.length > 0, (el) => el.child(this.plaque("res-foire", pic("ic-sablier", 22, 28), fair || "—", t("untilFair"), t("fairTip"))))
        .child(div().flex_1().min_w(0).flex().justify_center().when(Boolean(scroll), (el) => el.child(scroll)))
        .when(Boolean(alert), (el) => el.child(alert))
        .child(this.mode())
        .when(Boolean(pouch), (el) => el.child(pouch))
        .when(Boolean(spiders), (el) => el.child(spiders))
        .when(Boolean(back), (el) => el.child(back))
        .child(hour));
  }
}
