// The village. Its land is painted (one set of pictures per sky); on it live the villagers, the animals, the water and the
// lights, sorted by where their feet are. The view follows the villager of the session you are in, until you move it.
import { appZoom, div, image, setZoom, svg } from "./zoom.js";
import { image as rawImage } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, focused, props, setAgentOrder, setShared, shared } from "herdr";
import { P, button, txt } from "./ui.js";
import { castAll, guards, stop } from "./kit.js";
import { Camera } from "./camera.js";
import { Walkers } from "./walkers.js";
import { Deeds } from "./deeds.js";
import { Cards } from "./cards.js";
import { pose, room, step, villager } from "./villager.js";
import { GOTO, MOVING, VIEW, WIDTH, villagePanel } from "./panel.js";
import { onShow } from "./header.js";
import { FRONTS, TILES, WORLD } from "./monde-data.js";
import { BUILDINGS, GLOWS, HUB, MILL } from "./lieux.js";
import { DOORS, HOP } from "./portes.js";
import { cutout } from "./batiments-data.js";
import { LANDS, landShown, pickedSky, skyNow, tellSky, tellWeather, watchSky } from "./ciel.js";
import { falling } from "./temps.js";
import { frozen, water } from "./eau.js";
import { fountain, smokes, waterfall } from "./vivant.js";
import { fires } from "./feux.js";
import { lake } from "./lac.js";
import { stableHorse } from "./ecurie.js";
import { Betes } from "./betes.js";
import { Skulltula } from "./skulltula.js";
import { Rubis } from "./rubis.js";
import { Oiseaux, hasBirds } from "./oiseaux.js";
import { bestioles, decor } from "./bestioles.js";
import { PALES } from "./pales-data.js";
import { sound } from "./sons.js";

const ART = "mods/kakariko/art", MONDE = `${ART}/monde`;
const EDGE = 6; // the strip's margin and the gap after its panel: the same as the row above it ("bourg" in the layout)
const URGENCY = ["blocked", "done", "working", "idle", "guard"]; // who comes first when sessions are listed
const BEAT = 100; // ms between two looks at who has to move
const GUARDS = 4; // plain terminals that get a villager
const between = (low, v, high) => Math.max(low, Math.min(high, v));

/** Is someone (or an animal) behind this piece of the land? Then the piece is drawn again over them. */
const behind = (f, b) => b.fy > f.y && b.fy + 3 < f.z && b.x < f.x + f.w && f.x < b.x + b.w && b.y < f.y + f.h;

export default class Place {
  init(_p, cx) {
    this.w = 1400;
    this.win = null; // the size in window px; w and h come from it at each redraw
    this.walkers = new Walkers();
    this.deeds = new Deeds();
    this.cards = new Cards();
    this.betes = new Betes();
    this.rubis = new Rubis(); // to pick up in the grass
    this.skulltula = new Skulltula(); // one a night, hidden behind something
    this.oiseaux = new Oiseaux(); // far birds in the clear skies
    this.camera = new Camera();
    this.shift = [0, 0]; // the part of the camera that moves at once, in screen px; the rest glides (camera.js)
    this.z = 1; // the zoom: 1 = the usual size
    this.busy = false; // true during a zoom or a slide: the view follows the hand, without gliding
    this.asked = shared(GOTO)?.at; // a click on the map from before this block was born is no news
    this.moving = [];
    cx.timer.every(60_000, (cx) => cx.notify()); // the sky follows the clock
  }

  /** The strip under the terminal and the big village are two blocks of the layout; one is shown at a time. */
  get wide() { return Boolean(props()?.immersion); }

  // ---------------------------------------------------------------- the beat

  /** What the moving villagers show at a time. The stretch each one walks comes apart: it matters even while the camera travels. */
  signs(now) {
    const legs = this.moving.map(({ u }) => this.walkers.find(u.a.address, now)?.leg?.start ?? 0).join();
    return { legs, steps: this.moving.map(({ u, p, seen }) => (seen ? step(u, p, now) : 0)).join() };
  }

  /** While someone moves, looks ten times a second and draws again only when a picture changes. */
  beat(cx, on, now) {
    this.last = this.signs(now);
    if (!on) { this.pulse?.cancel(); this.pulse = null; return; }
    this.pulse ??= cx.timer.every(BEAT, (cx) => {
      const t = Date.now(), s = this.signs(t), walked = s.legs !== this.last.legs;
      if (walked || (s.steps !== this.last.steps && !this.camera.travelling(t))) cx.notify(); // a redraw in the middle of a trip makes it hitch
    });
  }

  // ---------------------------------------------------------------- the land

  doors(live) {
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

  /** The lamps and windows, at night. */
  lights(k) {
    return k <= 0 ? [] : GLOWS.map(({ at: [x, y], size, kind, period }) => {
      const el = image(`${MONDE}/lueur-${kind}.png`).absolute().left(x - size / 2).top(y - size / 2).w(size).h(size).opacity(k);
      return this.live ? el.loop("opacity", { from: k * 0.4, to: k, period }) : el;
    });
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

  // ---------------------------------------------------------------- the view

  /** The left and top of the view, in village units, never past the painted land. vw, vh: its size. */
  left(vw) { return between(0, this.camX ?? (WORLD.w - vw) / 2, Math.max(0, WORLD.w - vw)); }
  top(vh) { return vh >= WORLD.h ? (WORLD.h - vh) / 2 : between(0, this.camY ?? 860 - vh / 2, WORLD.h - vh); } // 860: the plaza
  look(x, y, vw, vh) { this.camX = x - vw / 2; this.camY = y - vh / 2; }
  /** The person moved the view: it stops following. */
  take(x, y, vw, vh) { this.look(x, y, vw, vh); this.manual = true; }

  /** What the map shows. The big village tells the panel, another block, now and then; and goes where a click on its map asks. */
  view(units, vw, vh) {
    const r = (v) => 8 * Math.round(v / 8);
    return { cam: Math.round(this.left(vw)), top: Math.round(this.top(vh)), vw: Math.round(vw), vh: Math.round(vh), dots: units.map((u) => [r(u.x), r(u.y), u.a.status]) };
  }
  hear(vw, vh) {
    const click = shared(GOTO);
    if (!click || click.at === this.asked) return;
    this.asked = click.at;
    this.take(click.x, click.y, vw, vh);
  }
  tell(view, now) {
    const text = JSON.stringify(view);
    if (text === this.told || now - (this.toldAt ?? 0) < 300) return;
    this.told = text; this.toldAt = now;
    setShared(VIEW, view);
  }

  /** Aims the camera (camera.js) and returns the native glide that takes it there. Offsets are in screen px. */
  aim(cx, sel, size, now) {
    const { Z, vw, vh, pw, ph } = size, cam = this.camera, sh = this.shift, follow = sel && !this.manual;
    const offset = () => [-this.left(vw) * Z, -this.top(vh) * Z], want = offset();
    if ((this.busy || this.drag) && cam.to) { want.forEach((v, i) => { sh[i] = v - cam.to[i]; }); cam.release(); }
    else {
      const there = (time) => { // the offset that will centre the villager at that time
        const kept = [this.camX, this.camY], p = follow && this.walkers.find(sel.a.address, time);
        if (p) { this.camX += p.x - sel.x; this.camY += p.y - sel.y; }
        const to = offset().map((v, i) => Math.round(v) - sh[i]);
        [this.camX, this.camY] = kept;
        return to;
      };
      const key = follow ? [sel.a.address, Z, pw, ph].join("|") : want.map(Math.round).join();
      if (cam.aim(key, there, (follow && sel.leg?.end) || null, now)) cx.timer.after(Math.max(16, cam.until - now), (cx) => cx.notify()); // arrived: carry on with the walk, if any
    }
    return { duration: cam.dur, easing: cam.easing };
  }

  // ---------------------------------------------------------------- everything

  /** Everyone and everything that stands on the land, from the back to the front. */
  standing(cx, units, sel, { land, look, night, geo }, now, on) {
    const box = new Map(this.poses), ice = frozen(land);
    this.betes.watch(cx, on);
    const animals = [...this.betes.things(night, this.busy, ice, on), ...this.skulltula.things(cx, night && !this.fade ? land : null, on)];
    const covered = [...units.map((u) => room(u, box.get(u))), ...animals.map((t) => t.box).filter(Boolean)];
    return [
      ...units.map((u) => ({ z: u.y + 3, el: villager(u, this.deeds, { p: box.get(u), selected: u === sel, night, live: this.live, moving: on, now, busy: this.busy }) })),
      ...FRONTS.filter((f) => covered.some((b) => behind(f, b))).map((f) => ({ z: f.z, el: image(`${MONDE}/avant-${f.key}-${land}.webp`).absolute().left(f.x).top(f.y).w(f.w).h(f.h) })),
      ...animals, ...(this.live ? lake(night, ice) : []), { z: MILL.z, el: this.sails(look) }, stableHorse(land, on), ...fires(geo, on), waterfall(land, on), fountain(land, on),
      ...decor(land, look, on), ...this.rubis.things(land, look, on), ...(on ? bestioles(land, look) : []),
    ].sort((a, b) => a.z - b.z).map((t) => t.el);
  }

  render(cx) {
    const now = Date.now(), shown = onShow(this.wide ? "place-immersion" : "place"), today = new Date(now);
    this.live = shared(MOVING) !== false;
    const on = this.live && shown, A = appZoom();
    if (this.win) { this.w = this.win.width / A; this.h = this.win.height / A; }

    // the sky
    if (shown) { watchSky(cx); tellWeather(today); }
    const sky = skyNow(today, pickedSky()), land = this.turn(cx, sky.land), look = LANDS[land], night = Boolean(look.night), geo = look.geo === "nuit";
    tellSky(land);

    // the people
    const list = [...agents()].sort((a, b) => URGENCY.indexOf(a.status) - URGENCY.indexOf(b.status) || b.seq - a.seq), everyone = [...list, ...guards().slice(0, GUARDS)];
    setAgentOrder(list.map((a) => a.address));
    if (shown) { castAll(everyone); this.cards.watch(cx, list); } else this.cards.sleep();
    this.deeds.watch(cx, list, on);
    const units = this.walkers.update(everyone, now, this.live), f = focused(), here = f?.agent ?? f?.terminal;
    const sel = units.find((u) => u.a.address === here) ?? units.find((u) => u.a.focused) ?? null;

    // the view
    const pw = Math.max(200, this.w - (this.wide ? 0 : WIDTH + EDGE)), ph = this.h ?? WORLD.h, Z = this.z = between(this.zMin(pw, ph), this.z, 3);
    const vw = pw / Z, vh = ph / Z;
    if (this.wide) this.hear(vw, vh);
    if (sel && sel.a.address !== this.followed) { this.followed = sel.a.address; this.manual = false; } // a new selection takes the camera back
    if (sel && !this.manual) this.look(sel.x, sel.y - (this.wide ? 90 : 40), vw, vh);
    const from = this.left(vw), view = this.view(units, vw, vh);
    if (this.wide && shown) this.tell(view, now);

    // who moves
    this.poses = units.map((u) => [u, pose(u, this.deeds)]);
    this.moving = this.poses.map(([u, p]) => ({ u, p, seen: p.n > 1 && u.x > from - 80 && u.x < from + vw + 80 })).filter(({ u, seen }) => seen || u.leg);
    this.beat(cx, on && this.moving.length > 0, now);
    const glide = this.aim(cx, sel, { Z, vw, vh, pw, ph }, now), birds = on && hasBirds(this.land);
    this.oiseaux.watch(cx, birds);

    setZoom(Z); // from here to the end of the village, lengths are zoomed
    const whole = (id) => div().id(id).absolute().left(0).top(0).w(WORLD.w).h(WORLD.h), { to } = this.camera;
    const scene = div().id("monde").absolute().left(to[0] / Z).top(to[1] / Z).w(WORLD.w).h(WORLD.h).transition("left", glide).transition("top", glide)
      .children(this.tiles(this.land, on))
      .children(this.fade ? [whole(`fondu-${this.fade.to}`).opacity(this.fade.on ? 1 : 0.01).transition("opacity", { duration: 2400, easing: "ease-in-out" }).children(this.tiles(this.fade.to, on))] : [])
      .children(birds ? [this.oiseaux.layer(this.land, Boolean(this.fade), this.busy)] : [])
      .children(this.hops(land)).children(this.lights(look.glow)).children(this.doors(this.live))
      .children(this.standing(cx, units, sel, { land, look, night, geo }, now, on))
      .children(smokes(land, geo, on)).children(falling(sky.fx, on));
    const village = div().absolute().left(this.shift[0] / Z).top(this.shift[1] / Z).w(0).h(0).child(scene);
    setZoom(1);

    const go = (p, cx) => { this.take(p.x, p.y, vw, vh); cx.notify(); };
    const strip = h_flex().id("place").size_full().gap(EDGE).bg(P.back)
      .on_size_change((s, cx) => { if (!this.win || s.height !== this.win.height || Math.abs(s.width - this.win.width) > 8) { this.win = s; cx.notify(); } })
      .children(this.wide ? [] : [villagePanel(WIDTH, view, sel?.a, go).flex_none().w(WIDTH).h_full()])
      .child(this.hands(div().id("vue").flex_1().h_full().relative().overflow_hidden().bg(look.back), pw, ph, Z) // the grass colour, so no seam shows between tiles
        .child(village).child(this.cards.view(list, this.live, pw - 20)).child(this.zoomBar(pw, ph)));
    return this.wide ? strip : div().size_full().px(EDGE).pb(EDGE).bg(P.back).child(strip); // the margins of the row above, so both columns line up
  }

  // ---------------------------------------------------------------- the hand

  /** Drag to move the view. Up and down zooms at the pointer, sideways slides; a gesture keeps the kind it started with. */
  hands(el, pw, ph, Z) {
    const A = appZoom(), ptr = (p) => p && { x: p.x / A, y: p.y / A }; // a pointer position, from window px
    const drop = (cx) => { if (this.drag) { this.drag = null; cx.notify(); } };
    return (this.drag ? el.cursor_grabbing() : el.cursor_grab())
      .on_mouse_down("left", ({ position }, cx) => { const p = ptr(position); this.drag = { x: p.x + this.left(pw / Z) * Z, y: p.y + this.top(ph / Z) * Z }; cx.notify(); }) // the point of the land that was grabbed
      .on_mouse_up("left", (_e, cx) => drop(cx)).on_hover((over, cx) => { if (!over) drop(cx); })
      .on_mouse_move(({ position }, cx) => {
        if (!this.drag) return;
        const p = ptr(position), x = this.left(pw / Z), y = this.top(ph / Z), kept = [this.camX, this.camY];
        this.camX = (this.drag.x - p.x) / Z; this.camY = (this.drag.y - p.y) / Z;
        if (Math.hypot(this.left(pw / Z) - x, this.top(ph / Z) - y) < 1) { [this.camX, this.camY] = kept; return; }
        this.manual = true; this.movedAt = Date.now();
        cx.notify();
      })
      .on_pinch((e, cx) => { if (e.delta) this.zoomBy(1 + e.delta, ptr(e.local_position), pw, ph, cx); })
      .on_scroll_wheel(({ delta: { x, y }, local_position: at }, cx) => {
        if (!x && !y) return;
        if (!this.busy) this.gesture = Math.abs(x) > Math.abs(y) ? "slide" : "zoom";
        if (this.gesture === "zoom" && y) this.zoomBy(Math.exp(between(-0.25, y * 0.004, 0.25)), ptr(at), pw, ph, cx);
        if (this.gesture === "slide" && x) { this.camX = this.left(pw / this.z) - x / (this.z * A); this.manual = true; this.hold(cx); cx.notify(); }
      });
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
    this.goal = { z: Math.max(this.zMin(vwPx, vh), Math.min(3, z)), px: at?.x ?? vwPx / 2, py: at?.y ?? vh / 2, vwPx, vhPx: vh };
    this.hold(cx);
    if (!this.zoomTimer) this.zoomTimer = cx.timer.every(16, (cx) => this.zoomStep(cx));
  }

  zoomStep(cx) {
    const g = this.goal, z0 = this.z;
    if (!g) return;
    const near = Math.abs(g.z / z0 - 1) < 0.003, z1 = near ? g.z : z0 * Math.pow(g.z / z0, 0.35);
    const x = this.left(g.vwPx / z0) + g.px / z0, y = this.top(g.vhPx / z0) + g.py / z0;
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
