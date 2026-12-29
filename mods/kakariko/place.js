// La place (bottom strip): Kakariko seen from above.
// Left, the RTS-style command panel: minimap (click to move the camera) and the selected unit.
// Right, the village: the static world (ground, buildings, props, shadows, night lights) is baked
// by tools/bake_world.py into a few big images, day and night, exactly as the approved mocks;
// only the units, their markers, front cut-outs (depth), glows and smoke are live.
//
// Every agent is a hero of its class: working = `work` loop at its class building; idle = `rest`
// at the campfire; blocked = `idle` + flashing `!` + red ring + speech bubble; done = `idle` + gold
// `?` + halo. When the spot changes the hero walks there along the road (walk_dl / walk_ur and their
// mirrors), at its own speed. Frame-by-frame animation uses one shared data timer (~10 fps), only
// while a visible unit needs it; movement itself is a native `left`/`top` transition. Heroes whose
// frames aren't synced yet (tools/sync_heroes.py) stand still and breathe natively.

import { div, image, svg, setZoom, walk } from "./zoom.js";
import { Camera } from "./camera.js";
import { Betes, frame } from "./betes.js";
import { Skulltula } from "./skulltula.js";
import { Rubis } from "./rubis.js";
import { sound } from "./sons.js";
import { stableHorse } from "./ecurie.js";
import { fires } from "./feux.js";
import { fountain, smokes, waterfall } from "./vivant.js";
import { PALES } from "./pales-data.js";
import { button, pic, txt, P } from "./ui.js";
import { h_flex, v_flex } from "gpui-base";
import { agents, spaces, run, setAgentOrder, props, focused, layout, shared, setShared } from "herdr";
import { UI, C, hash, PEOPLE, castAll, district, heroOf, heroTitle, hhmm, guards, QUEST, stop } from "./kit.js";
import { WORLD, TILES, FRONTS } from "./monde-data.js";
import { HEROES } from "./heros-data.js";
import { SPOTS, REST, HOMES, BUILDINGS, PLACES, market, HUB, MILL, GLOWS, route, onPath } from "./lieux.js";
import { t as tr, detectLang } from "./i18n.js";
import { Activites } from "./activite.js";
import { Ambiance, behind } from "./ambiance.js";
import { commandPanel, MINI_INSET, MINI_H } from "./commande.js";
import { LANDS, landShown, pickedSky, skyNow, tellSky, tellWeather, watchSky } from "./ciel.js";
import { falling } from "./temps.js";
import { bestioles, decor } from "./bestioles.js";
import { Oiseaux, hasBirds } from "./oiseaux.js";
import { frozen, water } from "./eau.js";
import { pickCharacter } from "./choix.js";
import { DOORS, HOP } from "./portes.js";
import { cutout } from "./batiments-data.js";
import { image as rawImage } from "gpui-kit";

const ART = "mods/kakariko/art";
const MONDE = `${ART}/monde`;
const PANEL = 262; // command panel width (lines up with the quest board)
const EDGE = 6; // the strip's margin and the gap after its panel: the same as the row above it ("bourg" in the layout)
const RANK = { blocked: 0, done: 1, working: 2, idle: 3, garde: 4 };
const NOTICE_MS = 8000; // how long "has finished" stays
const FADE_MS = 600;
const TICK = 100; // ms: the shared frame timer (10 fps)
const ONLY_SELECTED = false; // if CPU is too high: frame-animate only the selected unit

// Where each class works.
const WORK = Object.fromEntries(Object.keys(PLACES).map((k) => [k, k]));
const RACE_EN = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`c${i}`, `c${i}`]));
const CLS_EN = { mage: "mage", artificier: "artificer", guerrier: "warrior", pretre: "priest", rodeur: "ranger", voleur: "rogue" };
const RACE_FR = Object.fromEntries(Object.entries(RACE_EN).map(([f, e]) => [e, f]));
const CLS_FR = Object.fromEntries(Object.entries(CLS_EN).map(([f, e]) => [e, f]));
const placeName = (cls) => PLACES[cls] ?? market();

// ------------------------------------------------------------------ the road

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Walk anim for a step: towards the viewer = walk_dl (mirrored: walk_dr), away = walk_ur (walk_ul). */
const walkAnim = (dx, dy) => (Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? "walk_down" : "walk_up") : dx < 0 ? "walk_dl" : "walk_dr");

export default class Place {
  init(_p, cx) {
    detectLang(cx);
    this.born = Date.now();
    this.gotoAt = shared("kakariko.goto")?.at; // ignore a minimap click left over from an earlier session
    this.w = 1400;
    this.camX = null;
    this.lastFocus = null;
    this.now = new Date();
    this.seen = new Map(); // address -> { status, at, gone }: the notices
    this.watching = false;
    this.mob = new Map(); // address -> { x, y, goal, legs: [{ a, b, t0, t1 }] }
    this.timer = null;
    this.sig = "";
    this.act = new Activites(); // what each hero does while working (Claude Code hook)
    this.betes = new Betes();
    this.rubis = new Rubis(); // to pick up in the grass
    this.skulltula = new Skulltula(); // one a night, hidden behind something
    this.oiseaux = new Oiseaux(); // far birds in the clear skies
    this.z = 1; // the zoom: 1 = the usual size
    this.busy = false; // true during a zoom or a slide: the view follows the hand, without gliding
    this.shift = [0, 0]; // the part of the camera that moves at once, in screen px; the rest glides (camera.js)
    this.camera = new Camera();
    this.amb = new Ambiance(); // village life: walkers, animals, treasury, fair (only when animated)
    this.live = true; // the « Animations » toggle (shared kakariko.anim): off = still images, no walk, no scenes
    cx.timer.every(60_000, (cx) => { this.now = new Date(); cx.notify(); });
  }

  // ---------------------------------------------------------------- notices

  /** Keeps one notice per agent that needs you or has just finished. The first look only notes who is already done. */
  watch(cx, list) {
    const now = Date.now(), next = new Map();
    for (const a of list) {
      const was = this.seen.get(a.address), same = was?.status === a.status;
      const n = same ? was : { status: a.status, at: a.status === "blocked" ? a.since ?? now : now, gone: a.status === "done" && !(was && this.watching) };
      if (a.focused) n.gone = true; // you are there: nothing left to tell
      if (!same && a.status === "done" && !n.gone) for (const ms of [NOTICE_MS, NOTICE_MS + FADE_MS]) cx.timer.after(ms, (cx) => cx.notify());
      next.set(a.address, n);
    }
    this.seen = next;
    this.watching = true;
  }

  /** Top left of the village: who needs you (until you answer), then who has just finished (a few seconds). */
  notices(list) {
    const demo = Boolean(props()?.demo), now = Date.now();
    const shown = demo ? ["blocked", "done"].map((st) => list.find((a) => a.status === st)).filter(Boolean).map((a) => ({ a, at: this.born }))
      : list.map((a) => ({ a, ...this.seen.get(a.address) }))
        .filter((n) => !n.gone && (n.status === "blocked" || (n.status === "done" && now - n.at < NOTICE_MS + FADE_MS)))
        .sort((p, q) => RANK[p.status] - RANK[q.status] || q.at - p.at).slice(0, 2);
    return v_flex().absolute().left(10).top(10).gap(6).children(shown.map(({ a, at }) => {
      const h = heroOf(a.address, a.program), blocked = a.status === "blocked";
      const own = h.cls === PEOPLE[h.race]?.[2] ? HOMES[h.race] : null;
      const tab = a.tab_name && !/^\d+$/.test(a.tab_name) ? a.tab_name : a.title;
      const where = [district({ id: a.space, name: a.space_name }).nom, tab].filter(Boolean).join(" · ");
      const sign = pic(blocked ? "marque-quete" : "marque-rendu", blocked ? 9 : 11, 16);
      return h_flex().id(`avis-${a.address}-${a.status}-${at}`).w(Math.min(320, this.w - (props()?.immersion ? 0 : PANEL + EDGE) - 20)).gap(8).px(8).py(5).items_center()
        .rounded(3).bg(C.parch).border_2().border_color(blocked ? C.wax : C.woodDark).cursor_pointer().hover((s) => s.bg(C.cream))
        .opacity(!demo && !blocked && now - at >= NOTICE_MS ? 0 : 1).transition("opacity", { duration: FADE_MS, easing: "ease-in-out" })
        .tooltip(`${heroTitle(h)} · ${h.prog}\n${own?.at ?? placeName(h.cls)} · ${hhmm(new Date(at))}\n${tr("goThere")}`)
        .on_mouse_down("left", stop)
        .on_click(() => { if (!demo) run("agent.focus", { terminal: a.address }); })
        .child(div().flex_none().w(24).h(26).rounded(3).bg(C.woodDark).flex().items_center().justify_center()
          .child(blocked && this.live ? sign.loop("opacity", { from: 0.3, to: 1, period: 520 }) : sign))
        .child(v_flex().flex_1().min_w(0)
          .child(txt(`${h.name} ${QUEST[a.status].fr}`, 16, blocked ? C.wax : C.ink, 800).line_height(1.15).truncate())
          .child(txt(where, 14, C.inkSoft, 700).line_height(1.15).truncate()));
    }));
  }

  // ---------------------------------------------------------------- units and movement

  /** Where a unit is at time t, and the leg it walks (null when standing). */
  pos(m, t) {
    for (const l of m.legs) {
      if (t < l.t0) return { x: l.a[0], y: l.a[1], leg: l };
      if (t < l.t1) {
        const k = (t - l.t0) / (l.t1 - l.t0);
        return { x: l.a[0] + (l.b[0] - l.a[0]) * k, y: l.a[1] + (l.b[1] - l.a[1]) * k, leg: l };
      }
    }
    return { x: m.x, y: m.y, leg: null };
  }

  /** Every unit with its goal spot, current position and leg; starts walks when a goal changes. */
  units(list, t) {
    const taken = new Set();
    const goals = new Map();
    const want = list.map((a) => {
      const h = a.demoHero ? { ...heroOf(a.address, a.program), race: RACE_FR[a.demoHero.split("-")[0]], cls: CLS_FR[a.demoHero.split("-")[1]] } : heroOf(a.address, a.program);
      const group = a.status === "idle" ? "repos" : WORK[h.cls];
      const common = group === "repos" ? REST : SPOTS[group], own = h.cls === PEOPLE[h.race]?.[2] ? HOMES[h.race]?.[group === "repos" ? "rest" : "work"] : null;
      return { a, h, group: own ? `${h.race} ${group}` : group, spots: own ? [own, ...common] : common };
    });
    // keep a unit on its current spot when it stays in the same group (no shuffling)
    for (const u of want) {
      const m = this.mob.get(u.a.address);
      if (m && m.group === u.group && !taken.has(m.goal.join())) { taken.add(m.goal.join()); goals.set(u.a.address, m.goal); }
    }
    for (const u of want) {
      if (goals.has(u.a.address)) continue;
      let g = u.spots.find((p) => !taken.has(p.join()));
      if (!g) { const k = taken.size; const base = u.spots[k % u.spots.length]; g = onPath([base[0] + 34 * (1 + Math.floor(k / u.spots.length)), base[1]]).p.map(Math.round); }
      taken.add(g.join());
      goals.set(u.a.address, g);
    }
    const out = [];
    const alive = new Set();
    for (const u of want) {
      const addr = u.a.address;
      alive.add(addr);
      const goal = goals.get(addr);
      let m = this.mob.get(addr);
      if (!m) { m = { x: goal[0], y: goal[1], goal, group: u.group, legs: [] }; this.mob.set(addr, m); }
      else if (m.goal.join() !== goal.join() && !this.live) { m.x = goal[0]; m.y = goal[1]; m.goal = goal; m.group = u.group; m.legs = []; }
      else if (m.goal.join() !== goal.join()) {
        const here = this.pos(m, t);
        const speed = (HEROES[u.h.race]?.speed ?? 46) * 1.3;
        const pts = route([here.x, here.y], goal);
        m.legs = [];
        let t0 = t;
        for (let i = 1; i < pts.length; i++) {
          const t1 = t0 + (dist(pts[i - 1], pts[i]) / speed) * 1000;
          m.legs.push({ a: pts[i - 1], b: pts[i], t0, t1 });
          t0 = t1;
        }
        m.x = goal[0]; m.y = goal[1]; m.goal = goal; m.group = u.group;
      }
      if (m.legs.length && t >= m.legs[m.legs.length - 1].t1) m.legs = [];
      const p = this.pos(m, t);
      out.push({ a: u.a, h: u.h, x: p.x, y: p.y, leg: p.leg, key: u.h.race });
    }
    for (const k of [...this.mob.keys()]) if (!alive.has(k)) this.mob.delete(k);
    return out;
  }

  /** The anim a unit plays now, and its sprite info (falls back to the standing sprite). */
  anim(u) {
    const H = HEROES[u.key];
    const st = u.a.status;
    const want = u.leg ? [walkAnim(u.leg.b[0] - u.leg.a[0], u.leg.b[1] - u.leg.a[1])]
      : st === "working" ? this.act.anims(u.a.address) : { idle: ["rest"], blocked: ["wave"], done: ["cheer"], garde: ["look"] }[st] ?? [];
    const name = want.find((n) => H?.anims?.[n]);
    const info = H?.anims?.[name];
    if (info) return { name, info, frames: true };
    return { name: "stand", info: H?.stand ?? { w: 50, h: 85, ax: 25, ay: 83 }, frames: false };
  }

  unit(u, selected, night, t, animate) {
    const { a, h } = u;
    const st = a.status;
    const an = this.anim(u);
    const { w, h: hh, ax, ay } = an.info;
    const suffix = night ? "-n" : "";
    // the feet point moves (natively, linear, over the rest of the leg); everything hangs from it
    const w0 = walk(`unite-${a.address}`, [u.x, u.y], u.leg ? u.leg.b : [u.x, u.y], u.leg ? u.leg.t1 : 0, t, this.busy);
    // the glide is always declared: GPUI animates only changes made after the transition exists
    let el = div().id(`unite-${a.address}`).absolute().left(w0.inner[0]).top(w0.inner[1]).w(0).h(0)
      .transition("left", { duration: w0.dur, easing: "linear" }).transition("top", { duration: w0.dur, easing: "linear" });
    // rings under the feet
    if (selected) el = el.child(image(`${MONDE}/ring-selected.png`).absolute().left(-30).top(-17).w(60).h(33));
    if (st === "blocked" && !u.leg) el = el.child(image(`${MONDE}/ring-blocked.png`).absolute().left(-30).top(-17).w(60).h(33).when(this.live, (e) => e.loop("opacity", { from: 0.2, to: 1, period: 460 })));
    if (st === "done" && !u.leg) el = el.child(image(`${MONDE}/ring-done.png`).absolute().left(-30).top(-17).w(60).h(33).when(this.live, (e) => e.loop("opacity", { from: 0.45, to: 1, period: 1100 })));

    // the sprite: every frame of the anim stacked (preloaded), only the current one shown
    let body;
    if (an.frames) {
      const dir = `${ART}/heros/${u.key}/${an.name}`;
      const k = animate ? Math.floor(((t + (hash(a.address) % 997)) / 1000) * an.info.fps) % an.info.n : 0;
      body = div().absolute().left(-ax).top(-ay).w(w).h(hh)
        .children(Array.from({ length: an.info.n }, (_, i) =>
          image(`${dir}/${String(i).padStart(2, "0")}${suffix}.png`).absolute().left(0).top(0).w(w).h(hh).opacity(i === k ? 1 : 0)));
    } else {
      // no frames yet: the standing sprite, breathing (1 px) or bobbing while it walks
      body = div().absolute().left(-ax).top(-ay).w(w).h(hh)
        .child(image(`${ART}/heros/${u.key}/stand${suffix}.png`).absolute().left(0).top(0).w(w).h(hh)
          .when(this.live, (e) => e.loop("top", u.leg ? { from: 0, to: -2, period: 380 } : { from: 0, to: -1, period: 2600 + (hash(a.address) % 900) })));
    }
    el = el.child(body);
    if (u.key === "link" && this.live) el = el.child(this.navi(-ay)); // she never leaves him

    // hit box, tooltip, click
    el = el.child(div().id(`clic-${a.address}`).absolute().left(-ax).top(-ay).w(w).h(hh).cursor_pointer()
      .tooltip(tr("unitTip", heroTitle(h), h.prog, `${a.space_name ?? ""} › ${a.tab_name ?? ""}`, QUEST[st]?.mot ?? tr("onGuardTerm")))
      .on_mouse_down("left", stop)
      .on_click(() => { sound(u.key); if (a.guard) run("pane.focus", { pane: a.pane }); else run("agent.focus", { terminal: a.address }); })
      .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); if (!props()?.demo) pickCharacter(a.address); }));

    const head = -ay;
    if (st === "blocked" && !u.leg) {
      el = el.child(image(`${MONDE}/m-blocked.png`).absolute().left(-12).top(head - 42).w(24).h(38)
        .when(this.live, (e) => e.loop("top", { from: head - 42, to: head - 50, period: 500 })).when(this.live, (e) => e.loop("opacity", { from: 0.35, to: 1, period: 520 })));
      el = el.child(div().absolute().left(18).top(head - 4).h(22).px(6).rounded(3).bg(C.parch).border_2().border_color(C.woodDark)
        .flex().items_center().whitespace_nowrap().font_family(UI).text_size(15).text_color(C.wax)
        .when(this.live, (e) => e.frames(tr("help"), 900)).when(!this.live, (e) => e.child(tr("help")[0])));
    }
    if (st === "done" && !u.leg) {
      el = el.child(image(`${MONDE}/m-done.png`).absolute().left(-14).top(head - 42).w(28).h(38).when(this.live, (e) => e.loop("top", { from: head - 40, to: head - 48, period: 900 })));
      el = el.child(div().absolute().left(-22).top(head + 10).size(3).bg(C.goldLight).when(this.live, (e) => e.loop("top", { from: head + 30, to: head - 6, period: 1000 })).when(this.live, (e) => e.loop("opacity", { from: 1, to: 0, period: 1000 })));
      el = el.child(div().absolute().left(20).top(head + 20).size(3).bg("#fff2c0").when(this.live, (e) => e.loop("top", { from: head + 40, to: head + 2, period: 1300 })).when(this.live, (e) => e.loop("opacity", { from: 1, to: 0, period: 1300 })));
    }
    if (st === "idle" && !u.leg) el = el.child(image(`${ART}/z.svg`).absolute().left(14).top(head).size(8).when(this.live, (e) => e.loop("top", { from: head + 10, to: head - 14, period: 2600 })).when(this.live, (e) => e.loop("opacity", { from: 1, to: 0, period: 2600 })));
    if (!u.leg && !a.guard) el = el.children(this.act.layers(u, head, night, t));
    if (selected) {
      el = el.child(div().absolute().left(-15).top(head - 9).w(30).h(5).bg("#1b1420").border_1().border_color("#000000")
        .child(div().h_full().w(st === "blocked" ? 8 : 28).bg(st === "blocked" ? "#e5685a" : "#7dff6a")));
    }
    return div().absolute().left(w0.base[0]).top(w0.base[1]).w(0).h(0).child(el);
  }

  navi(head) {
    const pic = (f) => image(`${ART}/fee/${f}.png`).absolute().left(-15).top(-11).w(30).h(23);
    return div().id("navi").absolute().left(-30).top(head).w(0).h(0).loop("left", { from: -36, to: -24, period: 2300 }).loop("top", { from: head - 4, to: head + 10, period: 1500 })
      .children([0, 1, 2].map((k) => frame(k, 3, 90, pic)));
  }

  // ---------------------------------------------------------------- the frame timer

  /** One shared data timer while something needs frames or walks; it re-renders only when a frame changes. */
  tick(cx, need) {
    if (need && !this.timer) {
      this.timer = cx.timer.every(TICK, (cx) => {
        // a redraw in the middle of a trip makes it hitch: until the view arrives, only a new leg is worth one
        const t = Date.now(), legs = this.frameSig(t, true);
        if (this.camera.travelling(t) && legs === this.legSig) return;
        const s = this.frameSig(t);
        if (s !== this.sig) { this.sig = s; this.legSig = legs; cx.notify(); }
      });
    } else if (!need && this.timer) { this.timer.cancel(); this.timer = null; }
  }

  /** What the animated units show at time t (their frames and legs): unchanged = no redraw. */
  frameSig(t, legsOnly = false) {
    let s = "";
    for (const u of this.anims ?? []) {
      const m = this.mob.get(u.addr);
      if (!m) continue;
      const p = this.pos(m, t);
      const k = u.fps && !legsOnly ? Math.floor(((t + u.ph) / 1000) * u.fps) % u.n : 0;
      s += `${u.addr}:${k}:${p.leg ? p.leg.t0 : "-"};`;
    }
    return s;
  }

  hidden() {
    const id = props()?.immersion ? "place-immersion" : "place"; // two villages in the layout, one shown
    const find = (n) => (!n || typeof n !== "object" ? null : n.id === id ? n : (n.children ?? []).map(find).find(Boolean) ?? null);
    try { return Boolean(find(layout())?.hidden); } catch { return false; }
  }

  // ---------------------------------------------------------------- world parts

  glows(nightK) {
    if (nightK <= 0) return [];
    return GLOWS.map((g) => {
      const s = g.size;
      return image(`${MONDE}/lueur-${g.kind}.png`).absolute().left(g.at[0] - s / 2).top(g.at[1] - s / 2).w(s).h(s)
        .opacity(nightK).when(this.live, (e) => e.loop("opacity", { from: 0.35 * nightK, to: nightK, period: g.period }));
    });
  }

  hitboxes(live) {
    return Object.entries(BUILDINGS).map(([k, b]) => div().id(`bat-${k}`).absolute().left(b.box[0]).top(b.box[1]).w(b.box[2]).h(b.box[3])
      .cursor_pointer().tooltip(DOORS[k] ? `${b.nom}\nDouble-click: ${DOORS[k].what}` : b.nom)
      .on_hover((over, cx) => { if (over) this.near = k; else if (this.near === k) this.near = null; else return; cx.notify(); })
      .on_click((e, cx) => {
        if (Date.now() - (this.movedAt ?? 0) < 250) return; // the end of a drag, not a click
        if (e.click_count === 2) { if (DOORS[k]) sound("porte"); this.open(k, cx); }
        else if (e.click_count === 1) { sound("batiment"); if (live) this.bounce(k, cx); }
      }));
  }

  open(k, cx) {
    const d = DOORS[k];
    if (d) cx.spawn(async () => { try { await d.go(); } catch (e) { console.log(`kakariko: ${k}: ${e?.message ?? e}`); } });
  }

  bounce(k, cx, i = 0) {
    if (i === 0 && this.hop?.k === k) return; // already moving: let it finish
    if (i === 0) this.hopTimer?.cancel?.();
    this.hop = i < HOP.length ? { k, i } : null;
    if (this.hop) this.hopTimer = cx.timer.after(HOP[i][1] + (i ? 60 : 0), (cx) => this.bounce(k, cx, i + 1)); // the last move ends before its picture goes
    cx.notify();
  }

  /** The bouncing building, over its painted self. The one under the pointer is already there, unseen, so its picture is ready.
   *  Pictures always keep their shape, so width and height move in step: centred, with the base pinned to the
   *  ground, in a box with room to grow. */
  hops(land) {
    if (this.fade) return [];
    return [...new Set([this.near, this.hop?.k])].filter(Boolean).map((k) => {
      const [x, y, w, h] = cutout(k, land), on = this.hop?.k === k, [size, ms] = on ? HOP[this.hop.i] : [1, 1], room = 0.1;
      const move = { duration: ms, easing: "ease-in-out" };
      return div().id(`saut-${k}-${land}`).absolute().left(x - w * room).top(y - h * room).w(w * (1 + 2 * room)).h(h * (1 + room))
        .flex().items_end().justify_center().opacity(on ? 1 : 0.01)
        .child(div().id(`saut-${k}-${land}-t`).flex_none().w(w * size).h(h * size).transition("width", move).transition("height", move)
          .child(rawImage(`${MONDE}/bat-${k}-${land}.webp`).size_full()));
    });
  }

  /** A front cut-out (the object's own baked pixels). */
  front(f, land) {
    return image(`${MONDE}/avant-${f.key}-${land}.webp`).absolute().left(f.x).top(f.y).w(f.w).h(f.h);
  }

  tiles(land, live) {
    return [...TILES.map((tl) => image(`${MONDE}/${land}-${tl.k}.webp`).absolute().left(tl.x).top(tl.y).w(tl.w).h(tl.h)) /* true size, so the front cut-outs line up; neighbours already overlap by 8 px */, ...water(land, live)];
  }

  /** The new sky's land fades in over the old one; people, animals and lights change half way. */
  turn(cx, land) {
    this.land ??= land;
    if (land !== this.land && !this.fade) {
      const f = (this.fade = { to: land, on: false, half: false }), after = (ms, fn) => cx.timer.after(ms, (cx) => { fn(); cx.notify(); });
      after(900, () => { f.on = true; }); // time to read the pictures
      after(2100, () => { f.half = true; });
      after(3500, () => { this.land = f.to; this.fade = null; });
    }
    return this.fade?.half ? this.fade.to : this.land;
  }

  // ---------------------------------------------------------------- the panel

  /** Immersive layout: the command panel is another block (commande.js, role "commande"). Tell it where the
   *  camera and the units are (store key kakariko.view, only when it changes, at most every 300 ms) and obey its
   *  minimap clicks (kakariko.goto). */
  bridge(units, vw) {
    const g = shared("kakariko.goto");
    if (g && g.at !== this.gotoAt) {
      this.gotoAt = g.at;
      this.camX = g.x - vw / 2;
      if (typeof g.y === "number") this.camY = g.y - (this.h ?? 400) / this.z / 2;
      this.manual = true;
    }
    const view = { cam: Math.round(this.cam(vw)), vw: Math.round(vw), top: Math.round(this.camV()), vh: Math.round((this.h ?? 400) / this.z), dots: units.map((u) => [Math.round(u.x / 8) * 8, Math.round(u.y / 8) * 8, u.a.status]) };
    const key = JSON.stringify(view);
    const now = Date.now();
    if (key !== this.viewKey && now - (this.viewAt ?? 0) > 300) { this.viewKey = key; this.viewAt = now; setShared("kakariko.view", view); }
  }

  minimap(units, vw) {
    const mw = PANEL - MINI_INSET, k = mw / WORLD.w, mh = MINI_H;
    const col = { blocked: C.quest, done: C.gold, working: "#7dff6a", idle: "#cfc8da", garde: "#9aa4b1" };
    const view = (vw / WORLD.w) * mw;
    const vx = (this.cam(vw) / WORLD.w) * mw;
    return div().id("minicarte").relative().w(mw).h(mh).flex_none().cursor_pointer()
      .tooltip(tr("mapTip"))
      .on_mouse_down("left", (e, cx) => {
        const lx = e.local_position?.x, ly = e.local_position?.y;
        if (typeof lx === "number") { this.camX = (lx / mw) * WORLD.w - vw / 2; this.camY = (ly / mh) * WORLD.h - (this.h ?? 400) / this.z / 2; this.manual = true; cx.notify(); }
        cx.stop_propagation();
      })
      .child(image(`${MONDE}/minicarte-${this.fade?.to ?? this.land ?? landShown()}.png`).absolute().left(0).top(0).w(mw).h(mh))
      .children(units.map((u) => {
        let d = div().absolute().left(u.x * k - 2).top((u.y / WORLD.h) * mh - 6).size(8).rounded_full().bg(col[u.a.status] ?? "#ffffff").border_1().border_color("#000000");
        if (u.a.status === "blocked") d = d.when(this.live, (e) => e.loop("opacity", { from: 0.2, to: 1, period: 420 }));
        return d;
      }))
      .child(div().absolute().left(vx).top((this.camV() / WORLD.h) * mh).w(view).h(Math.min(mh, ((this.h ?? 400) / this.z / WORLD.h) * mh)).rounded(3).border_2().border_color("#fff2c0"));
  }

  /** Immersive layout: the world y at the top of the view, kept inside the painted bands. */
  camV() {
    const h = (this.h ?? WORLD.h) / this.z, top = 0, bottom = WORLD.h;
    if (h >= bottom - top) return (top + bottom - h) / 2;
    const c = this.camY ?? 860 - h / 2; // the plaza
    return Math.max(top, Math.min(bottom - h, c));
  }

  cam(vw) {
    const max = Math.max(0, WORLD.w - vw);
    const c = this.camX ?? (WORLD.w / 2 - vw / 2);
    return Math.max(0, Math.min(max, c));
  }

  // ---------------------------------------------------------------- demo (props.demo)

  demo() {
    const sp = spaces()[0];
    // [status, program, hero]: the animated heroes first, then fallbacks
    const D = [["working", "claude", "orc-mage"], ["blocked", "shell", "human-warrior"], ["done", "opencode", "elf-ranger"], ["idle", "codex", "dwarf-artificer"],
      ["working", "gemini", "human-priest"], ["working", "claude", "elf-mage"], ["blocked", "aider", "undead-rogue"], ["working", "codex", "orc-artificer"],
      ["working", "claude", "human-mage"], ["working", "claude", "undead-mage"]];
    // demo activities (props.demo): combat with a blow every 2.5 s and a failed tool every 20 s, a scout with
    // two familiars, a meditation, a thinker; the scene changes immediately (no file, no anti-zapping wait)
    const n = Date.now();
    const ACT = {
      0: { act: "code", tache: 1, coups: Math.floor(n / 2500) % 400, subs: 0, err: 1, errT: n - (n % 20000), t: n },
      5: { act: "eclaire", tache: 1, subs: 2, t: n },
      7: { act: "test", tache: 1, essai: { ok: Math.floor(n / 12000) % 2 === 0, t: n - (n % 12000) }, commitT: n - (n % 15000), pushT: n - (n % 30000), t: n },
      8: { act: "pense", tache: 1, subs: 1, t: n },
      9: { act: "code", tache: 7, coups: Math.floor(n / 3100) % 400, subs: 0, errTache: 3, t: n }, // the troll boss
      4: { act: "medite", tache: 1, subs: 0, t: n },
    };
    const cyc = props()?.demo === "marche" ? Math.floor(Date.now() / 30000) % 2 : 0;
    return D.map(([status, key, hero], i) => ({
      address: `demo-${i}-${key}`, space: sp?.id, space_name: "Kakariko", tab_name: tr("demoTabs")[i],
      status: cyc && i < 4 ? (status === "idle" ? "working" : "idle") : status, seq: i, focused: false, demoHero: hero, demoAct: ACT[i],
      program: { key: key === "shell" ? "sh" : key, name: key, shell: false } }));
  }

  render(cx) {
    const t = Date.now();
    const at = new Date(this.now);
    if (typeof props()?.heure === "number") at.setHours(props().heure, 0); // demo: another time of day
    if (!props()?.demo && !this.hidden()) watchSky(cx);
    const sk = skyNow(at, props()?.demo ? null : pickedSky());
    const land = this.turn(cx, sk.land), look = LANDS[land];
    const nightK = look.glow, nightHeroes = Boolean(look.night), geo = look.geo === "nuit";
    tellSky(land);
    if (!props()?.demo && !this.hidden()) tellWeather(at);

    this.live = shared("kakariko.anim") !== false;
    if (!this.live) for (const m of this.mob.values()) m.legs = [];
    let list = agents().map((a) => ({ ...a }));
    if (props()?.demo) list = this.demo(); // screenshots: only the demo heroes, none of the person's agents
    else if (this.hidden()) this.watching = false; // no late news when shown again
    else this.watch(cx, list);
    const order = [...list].sort((a, b) => RANK[a.status] - RANK[b.status] || b.seq - a.seq);
    if (!props()?.demo) setAgentOrder(order.map((a) => a.address));
    const gs = guards().slice(0, 4).map((p) => ({ address: p.terminal, pane: p.pane, guard: true, status: "garde", program: p.program, tab_name: p.title, focused: p.focused }));
    this.act.watch(cx, order, this.hidden(), !this.live);
    if (!props()?.demo && !this.hidden()) castAll([...order, ...gs]);
    const units = this.units([...order, ...gs], t);

    // the selected unit = the focused agent (or the focused shell)
    const f = focused();
    const sel = units.find((u) => u.a.address === (f?.agent ?? f?.terminal)) ?? units.find((u) => u.a.focused) ?? null;
    // immersive layout: the command panel is its own block (role "commande"), the village takes the full width
    const imm = Boolean(props()?.immersion);
    const vwPx = Math.max(200, this.w - (imm ? 0 : PANEL + EDGE)), vh = this.h ?? WORLD.h;
    this.z = Math.max(this.zMin(vwPx, vh), Math.min(3, this.z));
    const Z = this.z, vw = vwPx / Z; // the view, in village units
    if (imm) this.bridge(units, vw);
    if (sel && sel.a.address !== this.lastFocus) {
      this.lastFocus = sel.a.address;
      this.manual = false; // a new selection takes the camera back
      this.camX = sel.x - vw / 2; // glide to the selected unit
      this.camY = null;
    }
    if (sel && !this.manual) { // follow the villager, and stay centred when the window is resized
      this.camX = sel.x - vw / 2;
      this.camY = sel.y - (imm ? 90 : 40) - vh / Z / 2;
    }
    const following = Boolean(sel) && !this.manual;
    const camX = this.cam(vw);

    // frame animation: visible units with frames, or any walking unit
    const hidden = this.hidden();
    const visible = (u) => u.x > camX - 80 && u.x < camX + vw + 80;
    this.anims = [];
    for (const u of units) {
      const an = this.anim(u);
      const animate = this.live && !hidden && visible(u) && an.frames && (!ONLY_SELECTED || u === sel);
      u.animate = animate;
      if (animate || u.leg) this.anims.push({ addr: u.a.address, fps: animate ? an.info.fps : 0, n: an.info.n ?? 1, ph: hash(u.a.address) % 997 });
    }
    this.tick(cx, !hidden && this.anims.length > 0);
    this.sig = this.frameSig(t);
    this.legSig = this.frameSig(t, true);

    setZoom(Z); // from here to the end of the village, lengths are zoomed
    // depth: units by feet y (+3, like the compositor), front cut-outs above the units behind them
    const things = units.map((u) => ({ z: u.y + 3, el: this.unit(u, u === sel, nightHeroes, t, u.animate) }));
    for (const u of units) { const c = this.act.creature(u, nightHeroes); if (c) things.push(c); }
    const working = list.filter((a) => a.status === "working").length;
    this.amb.watch(cx, this.live && !hidden, { phase: sk.phase });
    const life = this.live ? this.amb.things(nightHeroes, sk.phase, working, frozen(land)) : [];
    this.betes.watch(cx, this.live && !hidden);
    const birds = this.live && !hidden && hasBirds(this.land);
    this.oiseaux.watch(cx, birds);
    life.push(...this.betes.things(nightHeroes, this.busy, frozen(land)));
    life.push(...this.skulltula.things(cx, nightHeroes && !this.fade ? land : null, this.live && !hidden));
    things.push(...life, { z: MILL.z, el: this.sails(look) }, stableHorse(land, this.live && !hidden), ...fires(geo, this.live && !hidden), waterfall(land, this.live && !hidden), fountain(land, this.live && !hidden),
      ...decor(land, look, this.live && !hidden), ...this.rubis.things(land, look, this.live && !hidden), ...(this.live && !hidden ? bestioles(land, look) : []));
    const covered = new Set(life.flatMap((th) => (th.box ? behind(th.box) : [])));
    for (const fr of FRONTS) {
      const over = units.some((u) => {
        const an = this.anim(u);
        const x0 = u.x - an.info.ax, y0 = u.y - an.info.ay;
        return u.y + 3 < fr.z && x0 < fr.x + fr.w && x0 + an.info.w > fr.x && y0 < fr.y + fr.h && u.y > fr.y;
      });
      if (over || covered.has(fr)) things.push({ z: fr.z, el: this.front(fr, land) });
    }
    things.sort((p, q) => p.z - q.z);

    // immersive layout: the lands around the village (tools/bake_lands.py, terre-data.js) and a vertical camera too
    const held = this.busy || Boolean(this.drag), cam = this.camera, sh = this.shift;
    const offset = () => [-this.cam(vw) * Z, -this.camV() * Z], want = offset();
    const there = (time) => { // the offset that will centre the villager at that time
      if (!following) return want.map((v, i) => Math.round(v) - sh[i]);
      const m = this.mob.get(sel.a.address), p = m ? this.pos(m, time) : sel, keep = [this.camX, this.camY];
      this.camX += p.x - sel.x; this.camY += p.y - sel.y;
      const o = offset().map((v, i) => Math.round(v) - sh[i]);
      [this.camX, this.camY] = keep;
      return o;
    };
    if (held && cam.to) { want.forEach((v, i) => { sh[i] = v - cam.to[i]; }); cam.release(); }
    else if (cam.aim(following ? `${sel.a.address}|${Z}|${vwPx}|${vh}` : `${want.map(Math.round)}`, there, following && sel.leg ? sel.leg.t1 : null, t)) {
      cx.timer.after(Math.max(16, cam.until - t), (cx) => cx.notify()); // arrived: carry on with the walk, if any
    }
    const glide = { duration: cam.dur, easing: cam.easing };

    // the camera glides except while the view is dragged, where it follows the pointer
    const layer = (id) => div().id(id).absolute().top(cam.to[1] / Z).left(cam.to[0] / Z).w(WORLD.w).h(WORLD.h)
      .transition("left", glide).transition("top", glide);
    const scene = layer("monde")
      .children(this.tiles(this.land, this.live && !hidden))
      .when(Boolean(this.fade), (el) => el.child(div().id(`fondu-${this.fade.to}`).absolute().left(0).top(0).w(WORLD.w).h(WORLD.h)
        .opacity(this.fade.on ? 1 : 0.01).transition("opacity", { duration: 2400, easing: "ease-in-out" }).children(this.tiles(this.fade.to, this.live && !hidden))))
      .children(birds ? [this.oiseaux.layer(this.land, Boolean(this.fade), this.busy)] : [])
      .children(this.hops(land))
      .children(this.glows(nightK))
      .children(this.hitboxes(this.live))
      .children(things.map((th) => th.el))
      .children(smokes(land, geo, this.live && !hidden))
      .children(falling(sk.fx, this.live && !hidden));
    const world = div().absolute().left(sh[0] / Z).top(sh[1] / Z).w(0).h(0).child(scene);

    setZoom(1);

    const panel = imm ? null : commandPanel(PANEL, this.minimap(units, vw), sel, { on: this.live, toggle: () => setShared("kakariko.anim", !this.live) });

    const strip = h_flex().id("place").size_full().bg(C.slate)
      .on_size_change((s, cx) => {
        if (Math.abs(s.width - this.w) > 10 || s.height !== this.h) { this.w = s.width; this.h = s.height; cx.notify(); }
      })
      .when(!imm, (el) => el.bg("#0c120f").gap(EDGE).child(panel))
      .child(div().id("vue").flex_1().h_full().relative().overflow_hidden().bg(look.back) // the grass colour, so no seam shows between tiles
       
        .on_scroll_wheel((e, cx) => {
          // up and down zooms at the pointer, sideways slides; a gesture keeps the kind it started with
          const { x, y } = e.delta;
          if (!x && !y) return;
          if (!this.busy) this.gesture = Math.abs(x) > Math.abs(y) ? "slide" : "zoom";
          if (this.gesture === "zoom") { if (y) this.zoomBy(Math.exp(Math.max(-0.25, Math.min(0.25, y * 0.004))), e.local_position, vwPx, vh, cx); }
          else if (x) { this.camX = this.cam(vwPx / this.z) - x / this.z; this.manual = true; this.hold(cx); cx.notify(); }
        })
        .on_pinch((e, cx) => { if (e.delta) this.zoomBy(1 + e.delta, e.local_position, vwPx, vh, cx); })
        // click and drag the village to pan (units and buttons stop the press, so their clicks still work)
        .when(!this.drag, (e) => e.cursor_grab()).when(Boolean(this.drag), (e) => e.cursor_grabbing())
        .on_mouse_down("left", (e, cx) => { this.drag = { x0: e.position.x, y0: e.position.y, cam0: this.cam(vw), camY0: this.camV() }; cx.notify(); })
        .on_mouse_move((e, cx) => {
          if (!this.drag) return;
          const x = Math.max(0, Math.min(Math.max(0, WORLD.w - vw), this.drag.cam0 - (e.position.x - this.drag.x0) / Z));
          const y = this.drag.camY0 - (e.position.y - this.drag.y0) / Z;
          if (Math.abs(x - this.cam(vw)) < 1 && Math.abs(y - this.camV()) < 1) return;
          this.camX = x;
          this.camY = y;
          this.movedAt = Date.now();
          this.manual = true;
          cx.notify();
        })
        .on_mouse_up("left", (_e, cx) => { if (this.drag) { this.drag = null; cx.notify(); } })
        .on_hover((over, cx) => { if (!over && this.drag) { this.drag = null; cx.notify(); } })
        .child(world)
        .child(this.notices(list))
        .child(this.zoomBar(vwPx, vh)));
    // in the workshop the strip keeps the margins of the row above, so both columns line up
    return imm ? strip : div().size_full().px(EDGE).pb(EDGE).bg("#0c120f").child(strip);
  }

  // ---------------------------------------------------------------- zoom

  /** The furthest out: the view never shows past the painted land. */
  zMin(vwPx, vh) { return Math.max(vwPx / WORLD.w, vh / WORLD.h); }

  /** Zoom by a factor, keeping the point under the pointer (or the middle of the view) where it is. */
  zoomBy(f, at, vwPx, vh, cx) {
    if (at) this.manual = true;
    this.zoomTo((this.goal?.z ?? this.z) * f, at, vwPx, vh, cx);
  }

  /** Ease to a zoom level in a few quick steps. The steps stop as soon as it is reached. */
  zoomTo(z, at, vwPx, vh, cx) {
    this.goal = { z: Math.max(this.zMin(vwPx, vh), Math.min(3, z)), px: at?.x ?? vwPx / 2, py: at?.y ?? vh / 2, vwPx };
    this.hold(cx);
    if (!this.zoomTimer) this.zoomTimer = cx.timer.every(16, (cx) => this.zoomStep(cx));
  }

  zoomStep(cx) {
    const g = this.goal, z0 = this.z;
    if (!g) return;
    const near = Math.abs(g.z / z0 - 1) < 0.003, z1 = near ? g.z : z0 * Math.pow(g.z / z0, 0.35);
    const x = this.cam(g.vwPx / z0) + g.px / z0, y = this.camV() + g.py / z0;
    this.z = z1;
    this.camX = x - g.px / z1;
    this.camY = y - g.py / z1;
    if (near) { this.goal = null; this.zoomTimer?.cancel(); this.zoomTimer = null; }
    this.hold(cx);
    if (z1 !== z0) cx.notify();
  }

  /** The view follows the hand until 180 ms after the last move. */
  hold(cx) {
    this.busy = true;
    this.holdTimer?.cancel?.();
    this.holdTimer = cx.timer.after(180, (cx) => { this.busy = false; cx.notify(); });
  }

  zoomBar(vwPx, vh) {
    const b = (id, label, tip, fn) => button(id, txt(label, 15, P.cream, 800), fn, { tip });
    return h_flex().id("zoom").absolute().right(10).top(8).gap(4).on_mouse_down("left", stop)
      .child(b("zoom-moins", "−", "Zoom out (scroll down)", (_e, cx) => this.zoomBy(1 / 1.3, null, vwPx, vh, cx)))
      .child(b("zoom-cent", `${Math.round((this.goal?.z ?? this.z) * 100)}%`, "Back to normal size, on the selected villager", (_e, cx) => { this.manual = false; this.zoomTo(1, null, vwPx, vh, cx); }))
      .child(b("zoom-plus", "+", "Zoom in (scroll up)", (_e, cx) => this.zoomBy(1.3, null, vwPx, vh, cx)));
  }

  /** The windmill sails: colour layers turning together, natively. */
  sails(look) {
    const tint = (c) => (look.sails ? `#${[1, 3, 5].map((i, k) => Math.round(parseInt(c.slice(i, i + 2), 16) * look.sails[k]).toString(16).padStart(2, "0")).join("")}` : c);
    const s = 131 * MILL.scale;
    return div().id("pales").absolute().left(HUB[0] - s / 2).top(HUB[1] - s / 2).w(s).h(s)
      .children(PALES.map(([f, day, dark]) => svg(`${ART}/pales/${f}.svg`).absolute().left(0).top(0).w(s).h(s).text_color(look.night ? dark : tint(day)).when(this.live, (e) => e.spin(24000))));
  }
}
