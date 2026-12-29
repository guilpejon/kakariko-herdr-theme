// Kakariko: one mod, drawn in several places. Each block of the layout, and each popup, says which part it is (props.role).
import { View, div } from "gpui-kit";
import { props } from "herdr";
import Header from "./header.js";
import Projects from "./projects.js";
import Place from "./place.js";
import PaneHead from "./pane.js";
import { Panel } from "./panel.js";
import { Choix } from "./choix.js";
import { Cieux } from "./cieux.js";

const PARTS = { fronton: Header, tableau: Projects, place: Place, pane: PaneHead, commande: Panel, choix: Choix, cieux: Cieux };

export default class Kakariko extends View {
  init(_p, cx) {
    // `herdr-app check` names no part: it gets all of them, so it looks at everything
    const Part = PARTS[props()?.role];
    this.parts = (Part ? [Part] : Object.values(PARTS)).map((Each) => new Each());
    for (const part of this.parts) part.init?.(props() ?? {}, cx);
  }

  render(cx) {
    const [first, ...rest] = this.parts;
    return rest.length ? div().size_full().children(this.parts.map((part) => div().h(240).child(part.render(cx)))) : first.render(cx);
  }
}
