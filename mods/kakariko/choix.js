// The character picker: everyone who can live here, in one popup. Click someone and they take over the
// session; if they already work in another one, the two sessions trade places, so nobody is doubled.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, openOverlay, props } from "herdr";
import { PEOPLE, chooseCast, clip, guards, heroOf, gradient } from "./kit.js";
import { t } from "./i18n.js";
import { sound } from "./sons.js";
import { P, bar, frame, frameT, portraitCard, title, txt } from "./ui.js";

const COLS = 5, CELL = { w: 96, h: 158 }, GAP = 6, PAD = 8, T = frameT("cadre");
const ROWS = Math.ceil(Object.keys(PEOPLE).length / COLS);
const W = COLS * CELL.w + (COLS - 1) * GAP + 2 * (PAD + T), H = 30 + ROWS * CELL.h + (ROWS - 1) * GAP + 2 * (PAD + T);

/** Opens the picker at the pointer for this session (its terminal's address). */
export const pickCharacter = (address) => openOverlay({ mod: "kakariko", props: { role: "choix", address }, kind: "popup", frame: "none", width: W, height: H });

export class Choix {
  render() {
    const { address, overlay } = props() ?? {};
    const all = [...agents(), ...guards().map((p) => ({ address: p.terminal, program: p.program, tab_name: p.title }))];
    const mine = all.find((a) => a.address === address), now = mine ? heroOf(address, mine.program).race : null;
    const holder = (race) => all.find((a) => a.address !== address && heroOf(a.address, a.program).race === race);
    const cell = ([race, [name]]) => {
      const on = race === now, other = on ? null : holder(race);
      const where = other && (/^\d*$/.test(other.tab_name ?? "") ? other.program?.name ?? "" : other.tab_name);
      return v_flex().id(`choix-${race}`).relative().flex_none().w(CELL.w).h(CELL.h).pt(8).gap(1).items_center().cursor_pointer()
        .bg(on ? P.enamelHi : P.night).hover((s) => s.bg(P.enamelHi))
        .tooltip(on ? t("castNow", name) : other ? t("castSwap", name, where) : t("castPick", name))
        .on_click(() => { if (mine && !on) { chooseCast(address, race); sound(race); } if (overlay) closeOverlay(overlay); })
        .child(portraitCard({ race }))
        .child(txt(name, 14, on ? P.goldHi : P.cream, 800).whitespace_nowrap())
        .child(txt(on ? t("castHere") : other ? clip(where, 13) : "", 12, on ? P.gold : P.muted, 700).whitespace_nowrap())
        .children(frame(on ? "fin-or" : "fin"));
    };
    return div().id("choix").w(W).h(H).relative().bg(P.leather)
      .child(gradient("#20372b", "#101b15", 165))
      .child(v_flex().absolute().left(T).right(T).top(T).bottom(T)
        .child(div().relative().flex_none().h(30).children(bar("bandeau"))
          .child(h_flex().absolute().left(24).right(24).top(0).bottom(0).items_center().child(title(t("castTitle"), 16, P.goldHi))))
        .child(h_flex().flex_wrap().gap(GAP).p(PAD).children(Object.entries(PEOPLE).map(cell))))
      .children(frame("cadre"));
  }
}
