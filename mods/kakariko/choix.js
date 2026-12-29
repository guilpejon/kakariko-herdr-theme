// The character picker: everyone who can live here, in one popup. Click someone and they take over the
// session; if they already work in another one, the two sessions trade places, so nobody is doubled.
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, openOverlay, props } from "herdr";
import { PEOPLE, chooseCast, clip, guards, personOf } from "./kit.js";
import { sound } from "./sons.js";
import { HEADING, INSET, P, frame, heading, panel, portraitCard, txt } from "./ui.js";

const COLS = 5, CELL = { w: 96, h: 158 }, GAP = 6, PAD = 8, T = INSET;
const ROWS = Math.ceil(Object.keys(PEOPLE).length / COLS);
const W = COLS * CELL.w + (COLS - 1) * GAP + 2 * (PAD + T), H = HEADING + ROWS * CELL.h + (ROWS - 1) * GAP + 2 * (PAD + T);

/** Opens the picker at the pointer for this session (its terminal's address). */
export const pickCharacter = (address) => openOverlay({ mod: "kakariko", props: { role: "choix", address }, kind: "popup", frame: "none", width: W, height: H });

export class Choix {
  render() {
    const { address, overlay } = props() ?? {};
    const all = [...agents(), ...guards()];
    const mine = all.find((a) => a.address === address), now = mine ? personOf(address, mine.program).who : null;
    const holder = (race) => all.find((a) => a.address !== address && personOf(a.address, a.program).who === race);
    const cell = ([race, [name]]) => {
      const on = race === now, other = on ? null : holder(race);
      const where = other && (/^\d*$/.test(other.tab_name ?? "") ? other.program?.name ?? "" : other.tab_name);
      return v_flex().id(`choix-${race}`).relative().flex_none().w(CELL.w).h(CELL.h).pt(8).gap(1).items_center().cursor_pointer()
        .bg(on ? P.cardHi : P.night).hover((s) => s.bg(P.cardHi))
        .tooltip(on ? `${name} works here now` : other ? `Trade places with ${name} (${where})` : `Give this session to ${name}`)
        .on_click(() => { if (mine && !on) { chooseCast(address, race); sound(race); } if (overlay) closeOverlay(overlay); })
        .child(portraitCard(race))
        .child(txt(name, 14, on ? P.goldHi : P.cream, 800).whitespace_nowrap())
        .child(txt(on ? "here now" : other ? clip(where, 13) : "", 12, on ? P.gold : P.muted, 700).whitespace_nowrap())
        .children(frame(on ? "gold" : "plain"));
    };
    return panel("choix", heading("Who works here?"), (column) => column.child(h_flex().flex_wrap().gap(GAP).p(PAD).children(Object.entries(PEOPLE).map(cell)))).w(W).h(H);
  }
}
