// What a working villager is busy with, told by the Claude Code hook (hooks/kakariko-activity.py), which keeps one small
// note per terminal in ~/.local/state/kakariko. A session without a note simply works.
//   think: dots over the head · scout (reading, searching): looks around · rest (compacting): sits in a ring of light
//   test: practises · and at any time: a fairy per helper, a seal for a commit, a fairy flying off for a push,
//   "Tests passed!" or "Tests failing", and "Ouch!" when a tool fails
import { home, readTextFile } from "herdr";
import { div, image } from "./zoom.js";
import { BODY, P } from "./ui.js";
import { frame } from "./betes.js";

const ART = "mods/kakariko/art", SECOND = 1000;
const SCENES = { think: "think", read: "scout", web: "scout", compact: "rest", test: "test" }; // the other deeds are plain work
const POSES = { think: ["think"], scout: ["look", "think"], rest: ["rest"], test: ["test", "work"] };
const AT_ONCE = new Set(["test", "rest", "work"]); // the other scenes wait until the session has been at it for a while,
const SETTLE = 9 * SECOND; // or a villager would jump about with every tool
const STALE = 15 * 60 * SECOND;
/** Passing news, and how long each is shown. */
const NEWS = { ouch: ["stumbledAt", 1.5 * SECOND], tests: ["testedAt", 5 * SECOND], commit: ["committedAt", 4 * SECOND], push: ["pushedAt", 7 * SECOND] };

const layer = (x, y) => div().absolute().left(x).top(y).w(0).h(0);
/** Something said, on a slip of paper above and beside the head. */
export const speech = (y, color = P.paperInk, paper = P.paper) => div().absolute().left(16).top(y).h(22).px(7).rounded(4).bg(paper).border_2().border_color(P.bark)
  .flex().items_center().whitespace_nowrap().font_family(BODY).font_weight(700).text_size(15).text_color(color);
const fairy = (w) => [0, 1, 2].map((k) => frame(k, 3, 95, (f) => image(`${ART}/fee/${f}.png`).absolute().left(-w / 2).top(-w * 0.38).w(w).h(w * 0.76)));

export class Deeds {
  constructor() { this.notes = new Map(); this.scenes = new Map(); this.timer = null; this.on = false; }

  /** Reads the notes every second while someone is at work and the village is on show. */
  watch(cx, list, on) {
    this.on = on;
    this.list = list.filter((a) => a.status === "working");
    const need = on && this.list.length > 0;
    if (need && !this.timer) this.timer = cx.timer.every(SECOND, (cx) => this.read(cx));
    if (!need) { this.timer?.cancel(); this.timer = null; }
  }

  async read(cx) {
    if (this.reading) return;
    this.reading = true;
    const seen = () => this.list.map((a) => this.look(a.address)).join("|"), before = this.shown;
    try {
      const now = Date.now(), notes = new Map();
      await Promise.all(this.list.map(async ({ address }) => {
        try {
          const note = JSON.parse(await readTextFile(`${home()}/.local/state/kakariko/${address}.json`));
          if (note && now - note.at < STALE) notes.set(address, note);
        } catch {} // no note, or half written: plain work
      }));
      this.notes = notes;
      for (const { address } of this.list) this.settle(address, SCENES[notes.get(address)?.doing] ?? "work", now);
      for (const address of this.scenes.keys()) if (!this.list.some((a) => a.address === address)) this.scenes.delete(address);
    } finally { this.reading = false; }
    this.shown = seen();
    if (this.shown !== before) cx.notify();
  }

  settle(address, wanted, now) {
    const s = this.scenes.get(address) ?? { is: "work", wanted, since: now };
    if (s.wanted !== wanted) { s.wanted = wanted; s.since = now; }
    if (AT_ONCE.has(wanted) || now - s.since >= SETTLE) s.is = wanted;
    this.scenes.set(address, s);
  }

  news(address) {
    const note = this.notes.get(address), now = Date.now();
    return Object.keys(NEWS).filter((k) => { const [at, ms] = NEWS[k]; return note?.[at] && now - note[at] < ms; });
  }
  scene(address) { return (this.on && this.scenes.get(address)?.is) || "work"; }
  helpers(address) { return Math.min(4, this.notes.get(address)?.helpers ?? 0); }
  /** All that shows for a session, as a string: when it changes, the village is drawn again. */
  look(address) { return [this.scene(address), this.helpers(address), ...this.news(address)].join(); }

  /** The poses that suit what they do, best first (not everyone has them all). */
  poses(address) { return POSES[this.scene(address)] ?? ["work"]; }

  /** What hangs around a villager, from their feet; `head` is the height of the top of the head. */
  layers(address, head) {
    if (!this.on || !this.list.some((a) => a.address === address)) return [];
    const out = [], scene = this.scene(address), news = this.news(address), note = this.notes.get(address), said = [];
    if (scene === "think") out.push(speech(head - 8).frames(["•", "• •", "• • •", "• •"], 380));
    if (scene === "rest") {
      out.push(image(`${ART}/monde/ring-calm.png`).absolute().left(-36).top(-20).w(72).h(40).loop("opacity", { from: 0.3, to: 0.95, period: 2100 }));
      for (const [i, x] of [-24, 0, 24].entries()) out.push(image(`${ART}/ui/twinkle.png`).absolute().left(x - 4).top(-20).w(9).h(9)
        .loop("top", { from: -12, to: head - 10, period: 2600 + i * 430 }).loop("opacity", { from: 1, to: 0.1, period: 2600 + i * 430 }));
    }
    for (let i = 0; i < this.helpers(address); i++) {
      const reach = 60 + 26 * i, y = head + 6 + 12 * i, side = i % 2 ? -1 : 1;
      out.push(layer(0, y).loop("left", { from: -side * 24, to: side * reach, period: 3700 + 800 * i }).loop("top", { from: y - 14, to: y + 8, period: 1300 + 270 * i }).children(fairy(20)));
    }
    if (news.includes("commit")) { out.push(image(`${ART}/ui/seal.png`).absolute().left(-9).top(head - 26).w(18).h(18).loop("top", { from: head - 22, to: head - 30, period: 1200 })); said.push(["Sealed!"]); }
    if (news.includes("push")) { out.push(layer(0, head).loop("left", { from: 0, to: 820, period: 7000, easing: "ease-in" }).loop("top", { from: head, to: head - 150, period: 7000, easing: "ease-out" }).children(fairy(38))); said.push(["Message sent!"]); }
    if (news.includes("tests")) said.push(note.passed ? ["Tests passed!", "#24541c", "#dcf3c6"] : ["Tests failing", P.wax]);
    if (news.includes("ouch")) { out.push(div().absolute().left(-24).top(-12).w(48).h(24).rounded_full().bg("#ff4a3c55").loop("opacity", { from: 0.1, to: 1, period: 210 })); said.push(["Ouch!", P.wax]); }
    return [...out, ...said.map(([words, ...colors], i) => speech(head - 10 - 25 * (i + (scene === "think" ? 1 : 0)), ...colors).child(words))];
  }
}
