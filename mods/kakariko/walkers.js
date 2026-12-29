// Where every villager stands, and how they get there. Each has a place to work and a place to rest (lieux.js); when a
// session changes state its villager keeps to the paths on the way to the other one.
import { HOMES, REST, SPOTS, onPath, route } from "./lieux.js";
import { HEROES } from "./heros-data.js";
import { personOf } from "./kit.js";

const PACE = 1.3; // everyone a little quicker than their pictures were drawn for
const name = (spot) => `${spot[0]},${spot[1]}`;

/** Who this is, which place they should be at (`post`), and the spots there, best first. */
function wishes(a) {
  const me = personOf(a.address, a.program), when = a.status === "idle" ? "rest" : "work";
  const own = me.atHome ? HOMES[me.who][when] : null, shared = when === "rest" ? REST : SPOTS[me.trade];
  return { a, me, post: `${me.who} ${me.trade} ${when}`, spots: own ? [own, ...shared] : shared };
}

export class Walkers {
  constructor() { this.all = new Map(); } // address -> { post, spot, trip: [{ from, to, start, end }] }

  /** Where someone is at a time: { x, y, leg }, with the stretch being walked or null. */
  at(w, now) {
    const leg = w.trip.find((l) => now < l.end);
    if (!leg) return { x: w.spot[0], y: w.spot[1], leg: null };
    const part = Math.max(0, now - leg.start) / (leg.end - leg.start), [x, y] = [0, 1].map((i) => leg.from[i] + part * (leg.to[i] - leg.from[i]));
    return { x, y, leg };
  }
  find(address, now) { const w = this.all.get(address); return w ? this.at(w, now) : null; }

  send(w, who, spot, now) {
    const { x, y } = this.at(w, now), stops = route([x, y], spot), speed = (HEROES[who]?.speed ?? 46) * PACE / 1000;
    let start = now;
    w.trip = stops.slice(1).map((to, i) => {
      const from = stops[i], end = start + Math.hypot(to[0] - from[0], to[1] - from[1]) / speed, leg = { from, to, start, end };
      start = end;
      return leg;
    });
  }

  /** Everyone with their position now; whoever has somewhere else to be sets out. walking: false puts them there at once. */
  update(list, now, walking) {
    const people = list.map(wishes), used = new Set(), spots = new Map();
    const take = (p, spot) => { spots.set(p, spot); used.add(name(spot)); };
    // first those who stay where they are, so nobody is shuffled about; then the others, each to the best spot left
    for (const p of people) { const w = this.all.get(p.a.address); if (w?.post === p.post && !used.has(name(w.spot))) take(p, w.spot); }
    for (const p of people) {
      if (spots.has(p)) continue;
      const free = p.spots.find((s) => !used.has(name(s))), [x, y] = p.spots[used.size % p.spots.length];
      take(p, free ?? onPath([x + 30 + 4 * used.size, y]).p.map(Math.round)); // a crowd: beside someone, on the path
    }
    const before = this.all;
    this.all = new Map(people.map((p) => {
      const spot = spots.get(p), w = before.get(p.a.address) ?? { spot, trip: [] };
      if (!walking) w.trip = [];
      else if (name(w.spot) !== name(spot)) this.send(w, p.me.who, spot, now);
      return [p.a.address, Object.assign(w, { spot, post: p.post })];
    }));
    return people.map(({ a, me }) => ({ a, me, ...this.find(a.address, now) }));
  }
}
