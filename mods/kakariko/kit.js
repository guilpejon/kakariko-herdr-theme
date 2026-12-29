// Who lives in the village and which session each of them is, plus the few helpers every part shares.
import { home, panes, setShared, shared } from "herdr";

/** Everyone who can live here: name, who they are, and their trade (see lieux.js). The key is the art folder. */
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
/** What each state is called. */
export const STATUS = { working: "Working", blocked: "Needs you", done: "Finished", idle: "Idle", guard: "On guard" };

// ------------------------------------------------------------------ the cast

const CAST = "kakariko.cast", EVERYONE = Object.keys(PEOPLE), GUARDIAN = "impa", AGENTS = EVERYONE.filter((w) => w !== GUARDIAN);
const BEFORE = { c3: "saria", c5: "malon", c6: "darunia", c7: "ruto" }; // sessions dealt an earlier villager keep their place
const renamed = (m) => Object.fromEntries(Object.entries(m ?? {}).map(([a, r]) => [a, BEFORE[r] ?? r]));
let cast = null; // address -> person, as last dealt here; the shared copy wins, since the picker changes it from another block

/** A steady number for a string, to spread sessions and rhythms. */
export function seed(s) {
  let n = 7;
  for (let i = 0; i < s.length; i++) n = (Math.imul(n, 33) + s.charCodeAt(i)) >>> 0;
  return (n ^ (n >>> 13)) >>> 0;
}

/** Gives every terminal its own person, and keeps it while the terminal lives. Nobody appears twice until all are taken. */
export function castAll(list) {
  const was = renamed({ ...cast, ...shared(CAST) }), next = {}, times = Object.fromEntries(EVERYONE.map((w) => [w, 0]));
  const give = (address, who) => { next[address] = who; times[who] += 1; };
  // every live terminal keeps its person, even one the village has no room to show
  for (const address of new Set([...list.map((a) => a.address), ...panes().map((p) => p.terminal)])) if (PEOPLE[was[address]]) give(address, was[address]);
  for (const { address, status } of list) {
    if (next[address]) continue;
    const from = seed(address) % AGENTS.length, turn = AGENTS.map((_, i) => AGENTS[(from + i) % AGENTS.length]);
    const order = status === "guard" ? [GUARDIAN, ...turn] : [...turn, GUARDIAN], least = Math.min(...Object.values(times));
    give(address, order.find((w) => times[w] === least));
  }
  cast = next;
  const now = shared(CAST) ?? {}, keys = Object.keys(next);
  if (keys.length !== Object.keys(now).length || keys.some((a) => now[a] !== next[a])) setShared(CAST, next);
}

/** The person picks a character for a session. Whoever already has it gets this session's one in exchange. */
export function chooseCast(address, who) {
  const now = renamed(shared(CAST) ?? cast), old = now[address]; // the shared copy only holds live sessions
  if (!PEOPLE[who] || old === who) return;
  const other = Object.keys(now).find((a) => now[a] === who);
  if (other && old) now[other] = old;
  now[address] = who;
  cast = now;
  setShared(CAST, now);
}

/** The person a terminal is: the one it was dealt, or a first guess until then. A plain terminal always keeps guard. */
export function personOf(address, program) {
  const shell = Boolean(program?.shell), dealt = shared(CAST)?.[address] ?? cast?.[address], known = BEFORE[dealt] ?? dealt;
  const who = PEOPLE[known] ? known : shell ? GUARDIAN : AGENTS[seed(address) % AGENTS.length], [name, about, trade] = PEOPLE[who];
  return { who, name, about, trade: shell ? "garde" : trade, atHome: !shell || trade === "garde", program: program?.name ?? "agent", full: `${name}, ${about}` };
}

/** The plain terminals (no agent in them), as villagers on guard. */
export const guards = () => panes().filter((p) => p.terminal && p.program?.shell && !p.status)
  .map((p) => ({ address: p.terminal, pane: p.pane, status: "guard", program: p.program, tab_name: p.title, focused: p.focused }));

/** Shows a session's terminal. */
export const visit = (a, run) => (a.status === "guard" ? run("pane.focus", { pane: a.pane }) : run("agent.focus", { terminal: a.address }));

// ------------------------------------------------------------------ words

export const clip = (s, n) => { const all = `${s ?? ""}`; return all.length <= n ? all : `${all.slice(0, n - 1).trimEnd()}…`; };
export const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const clock = (d) => [d.getHours(), d.getMinutes()].map((n) => `${n}`.padStart(2, "0")).join(":");
/** A path with ~ for the home folder. */
export const shortPath = (path) => { const h = home(); return !path ? "" : path === h || path.startsWith(`${h}/`) ? `~${path.slice(h.length)}` : path; };
/** A project's name: the last part of its folder. */
export const projectName = (name) => { const s = `${name ?? ""}`; return s === "~" ? "Home" : s.split("/").filter(Boolean).pop() ?? ""; };

/** For on_mouse_down: the press goes no further. */
export const stop = (_e, cx) => cx.stop_propagation();
