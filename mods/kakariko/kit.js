// Kakariko: shared bits of the mod. Palette, fonts, the hero
// every agent becomes (race from its address, class from its program), the
// hour of the day, the Claude quota fountains, and small wood/iron/parchment parts.

import { phaseAt } from "./ciel.js";
import { div, image, svg, PathBuilder, Background } from "gpui-kit";
import { h_flex } from "gpui-base";
import { home, readTextFile, panes, shared, setShared } from "herdr";
import { t, tbl } from "./i18n.js";

export const ART = "mods/kakariko/art";
export const TITLE = "Cinzel"; // Roman capitals, headings only (fonts/, OFL)
export const UI = "Alegreya Sans"; // sturdy humanist text, everything else (fonts/, OFL)
export const VILLAGE = "Kakariko";

export const C = {
  wood: "#4d6147", woodLight: "#6f8a60", woodPale: "#9db07c", woodDark: "#2c3b2b", woodInk: "#162018",
  iron: "#3b3542", ironLight: "#6b6574", rivet: "#9a93a3",
  parch: "#efe2bf", parchDark: "#d9c697", ink: "#2e2016", inkSoft: "#6a5034",
  gold: "#e8c35a", goldLight: "#ffe9a0", quest: "#ffd23f", wax: "#a3242e",
  slate: "#16171c", stone: "#8d8a93", cobble: "#5d5866", cobbleLight: "#77717f", cobbleDark: "#45414d",
  water: "#4aa8e8", waterLight: "#a8dcff", mana: "#8a7bff",
  cream: "#fbf6e8", night: "#0b1030",
};

const RECT = () => PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();
/** A layer filling its relative parent with a linear gradient (180 = top to bottom). */
export function gradient(from, to, angle = 180) {
  return globalThis.window.paint_path(RECT(), Background.linear_gradient(angle, from, to)).absolute().top(0).left(0).size_full();
}

export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return h >>> 0;
}

export function clip(s, n) {
  s = String(s ?? "");
  return s.length > n ? s.slice(0, Math.max(1, n - 1)) + "…" : s;
}

export function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

// ------------------------------------------------------------------ heroes

/** Everyone who can live here: who they are, and where they work (see lieux.js). The key is the art folder. */
export const PEOPLE = {
  link: ["Link", "Hero of Time", "garde"],
  zelda: ["Zelda", "Princess of Hyrule", "scribe"],
  anju: ["Anju", "cucco keeper", "bucheron"],
  cucco: ["Cucco Lady", "cucco breeder", "bucheron"],
  guru: ["Guru-Guru", "music box man", "marchand"],
  saria: ["Saria", "Kokiri, Sage of Forest", "herbes"],
  darunia: ["Darunia", "Goron chief", "carriere"],
  ruto: ["Ruto", "Zora princess", "peche"],
  malon: ["Malon", "farm girl of Lon Lon", "jardin"],
  impa: ["Impa", "Sheikah guardian", "garde"], // keeps watch over the plain terminals first
};
export const RACE_FR = tbl("race");
const RACES = Object.keys(PEOPLE), CAST = "kakariko.cast";
const BEFORE = { c3: "saria", c5: "malon", c6: "darunia", c7: "ruto" }; // sessions dealt an earlier villager keep their place
const renamed = (m) => Object.fromEntries(Object.entries(m ?? {}).map(([a, r]) => [a, BEFORE[r] ?? r]));
let cast = null; // address -> key, as last dealt here; the shared copy wins, since the picker changes it from another block

/** Gives every terminal its own person, and keeps it while the terminal lives. Nobody appears twice until all are taken. */
export function castAll(list) {
  const was = renamed({ ...cast, ...shared(CAST) }), next = {}, count = {};
  // every live terminal keeps its person, even one the village has no room to show
  for (const address of new Set([...list.map((a) => a.address), ...panes().map((p) => p.terminal)])) if (PEOPLE[was[address]]) { next[address] = was[address]; count[was[address]] = (count[was[address]] ?? 0) + 1; }
  for (const { address, guard } of list) {
    if (next[address]) continue;
    const h = hash(address) % (RACES.length - 1), agents = RACES.slice(0, -1), turn = [...agents.slice(h), ...agents.slice(0, h)];
    const order = guard ? ["impa", ...turn] : [...turn, "impa"], least = Math.min(...order.map((r) => count[r] ?? 0));
    const who = order.find((r) => (count[r] ?? 0) === least);
    next[address] = who; count[who] = (count[who] ?? 0) + 1;
  }
  cast = next;
  const now = shared(CAST) ?? {}, keys = Object.keys(next);
  if (keys.length !== Object.keys(now).length || keys.some((a) => now[a] !== next[a])) setShared(CAST, next);
}

/** The person picks a character for a session. Whoever already has it gets this session's one in exchange. */
export function chooseCast(address, race) {
  const now = renamed(shared(CAST) ?? cast), old = now[address]; // the shared copy only holds live sessions
  if (!PEOPLE[race] || old === race) return;
  const other = Object.keys(now).find((a) => now[a] === race);
  if (other && old) now[other] = old;
  now[address] = race;
  cast = now;
  setShared(CAST, now);
}
const JOB_NAMES = { bucheron: "rancher", marchand: "merchant", jardin: "gardener", herbes: "herbalist", scribe: "scribe", forge: "smith", carriere: "quarrier", peche: "fisher", garde: "guard" };

export const CLASSES = Object.fromEntries(Object.entries(JOB_NAMES).map(([k, nom]) => [k, { nom, bat: k, item: "" }]));

/** The class a program plays: Claude a mage, Codex an artificer, shells warriors… */
export function classOf(program) {
  const k = String(program?.key ?? "").toLowerCase();
  if (k.startsWith("claude")) return "mage";
  if (k === "codex") return "artificier";
  if (program?.shell || k === "shell") return "guerrier";
  if (k.includes("gemini")) return "pretre";
  if (k.includes("opencode") || k === "pi" || k.includes("amp") || k.includes("cursor")) return "rodeur";
  return "voleur";
}

/** Who a terminal is: the person the village gave it, or a first guess until it has. */
export function heroOf(address, program) {
  const shell = program?.shell || program?.key === "shell", dealt = shared(CAST)?.[address] ?? cast?.[address], given = BEFORE[dealt] ?? dealt;
  const race = PEOPLE[given] ? given : shell ? "impa" : RACES[hash(address) % (RACES.length - 1)];
  return { race, cls: shell ? "garde" : PEOPLE[race][2], name: PEOPLE[race][0], prog: program?.name ?? "agent", sprite: "", item: "" };
}

export const heroDesc = (h) => PEOPLE[h.race]?.[1] ?? CLASSES[h.cls]?.nom ?? "";
export const heroTitle = (h) => `${h.name}, ${heroDesc(h)}`;

/** Per state: `mot` (the short word) and, for the notices, `fr` (the verb), in the current language. */
export const QUEST = tbl("quest");

/** Shell terminals (not agents) of every tab: the warriors on guard at the forge. */
export function guards() {
  return panes().filter((p) => p.terminal && !p.status && p.program?.shell);
}

// ------------------------------------------------------------------ time

const HOURS = [0, 5, 8, 12, 14, 18, 21]; // Matins, Lauds, Terce, Sext, None, Vespers, Compline
export function hourName(d) {
  const h = d.getHours();
  let n = 0;
  HOURS.forEach((at, i) => { if (h >= at) n = i; });
  return t("hours")[n];
}

/** Lamps out, or not yet: anything but full day. */
export const isNight = (d) => phaseAt(d) !== "jour";

export const hhmm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

// ------------------------------------------------------------------ quotas
// Claude accounts A and B, read only from the files the local poller writes.

const STALE = 30 * 60e3;
async function readQuota(acc) {
  try {
    const q = JSON.parse((await readTextFile(`${home()}/.local/state/claude-duo/quota-${acc}.json`)) ?? "null");
    if (!q?.rate_limits) return { acc, missing: true };
    const pick = (k) => {
      const w = q.rate_limits[k];
      return typeof w?.used_percentage === "number" ? { used: Math.round(w.used_percentage), resets: (w.resets_at ?? 0) * 1e3 } : null;
    };
    return { acc, at: q.at * 1e3, stale: Date.now() - q.at * 1e3 > STALE, week: pick("seven_day"), five: pick("five_hour") };
  } catch {
    return { acc, missing: true };
  }
}
export const readQuotas = () => Promise.all([readQuota("A"), readQuota("B")]);

/** "4d 12h" (FR "4j 12h"), "3h 05", "12 min". */
export function left(ms) {
  const d = ms - Date.now();
  if (!ms || d <= 0) return "";
  const m = Math.floor(d / 60e3), h = Math.floor(m / 60);
  if (h >= 48) return `${Math.floor(h / 24)}${t("days")} ${h % 24}h`;
  if (h >= 1) return `${h}h ${String(m % 60).padStart(2, "0")}`;
  return `${m} min`;
}

// ------------------------------------------------------------------ parts

/** An iron rivet. */
export const rivet = (s = 4) => div().size(s).flex_none().bg(C.rivet).border_1().border_color(C.iron).rounded(1);

/** A tinted pixel icon from art/ic-*.svg. */
export const icon = (name, color, w = 13) => {
  const el = svg(`${ART}/ic-${name}.svg`).w(w).h(Math.round((w * 7) / 9)).flex_none();
  return color ? el.text_color(color) : el;
};

/** A heraldic pennant: tinted cloth with a charge on it. */
export function pennant(color, charge, s = 2) {
  return div().relative().w(10 * s).h(14 * s).flex_none()
    .child(svg(`${ART}/fanion.svg`).absolute().left(0).top(0).w(10 * s).h(14 * s).text_color(color))
    .child(svg(`${ART}/blason-${charge}.svg`).absolute().left(Math.round(1.5 * s)).top(2 * s).w(7 * s).h(7 * s).text_color(C.goldLight));
}

const COLORS = ["#7a1f2b", "#2f4a7a", "#2f6b4a", "#6b3a8a", "#8a5a1f", "#1f6b6b", "#8a2f5a", "#4a5a2f"];
const CHARGES = ["etoile", "lune", "tour", "cle", "chene", "coupe", "epee", "soleil"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** A space as a district: its colors, charge and name. */
export function district(sp) {
  const h = hash(sp.id);
  const raw = String(sp.name ?? "");
  const nom = raw === "~" ? t("home") : raw.replace(/^~\//, "").split("/").pop();
  return {
    color: COLORS[h % COLORS.length],
    charge: CHARGES[(h >>> 4) % CHARGES.length],
    num: String(sp.index ?? 1),
    nom,
    titre: nom,
  };
}

/** A small status sign drawn natively: "!" flashing, "?" glowing, dots for work. */
export function questMark(st, size = 14) {
  if (st === "blocked") return image(`${ART}/mark-quete.svg`).w(size * 0.5).h(size).flex_none().loop("opacity", { from: 0.25, to: 1, period: 520 });
  if (st === "done") return image(`${ART}/mark-rendu.svg`).w(size * 0.64).h(size).flex_none().loop("opacity", { from: 0.6, to: 1, period: 1400 });
  if (st === "working") return div().w(18).flex_none().font_family(UI).text_size(size).text_color("#8fd16a").frames(["·  ", "·· ", "···", " ··", "  ·", "   "], 240);
  return null;
}

/** A hero's little portrait (stand sprite) for lists. */
export const portrait = (hero, h = 24, sit = false) =>
  image(`${hero.sprite}${sit ? "-assis" : ""}.svg`).w(Math.round((h * 18) / 27)).h(h).flex_none();

export const stop = (_e, cx) => cx.stop_propagation();
