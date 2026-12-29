// Where the village glides to, and how. A native transition eases from rest each time its target changes, so a
// target that moves at every redraw (a villager walking) would make the view stutter. The camera therefore plans
// ahead: one ease to where the villager will be when it arrives, then one steady move per leg of the walk.
const near = (a, b) => Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) < 1;

/** Longer trips take longer (px on screen, so the zoom counts), or the land would flash by. */
export const tripMs = (a, b) => Math.round(Math.max(650, Math.min(1700, 20 * Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])))));

export class Camera {
  constructor() { this.to = null; this.dur = 650; this.easing = "ease-in-out"; this.until = 0; this.key = null; this.leg = null; }

  /** key: what is being looked at (a change starts a new trip). at(t): the target offset at time t, in px.
   *  leg: the end time of the leg the villager walks, or null. Returns true when a new move starts. */
  aim(key, at, leg, now) {
    if (!this.to) { this.to = at(now); this.key = key; return false; }
    if (key === this.key && now < this.until && (this.leg === null || this.leg === leg)) return false; // on its way
    const trip = key !== this.key, was = this.to;
    this.key = key;
    if (!trip && leg !== null && leg > now) { // already on the villager: walk along, at the same pace
      this.leg = leg; this.to = at(leg); this.dur = Math.max(16, Math.round(leg - now)); this.easing = "linear"; this.until = leg;
      return !near(was, this.to);
    }
    this.leg = null;
    if (near(was, at(now)) && leg === null) { this.until = now; return false; }
    this.dur = tripMs(was, at(now)); this.easing = "ease-in-out"; this.until = now + this.dur; this.to = at(this.until);
    return true;
  }

  /** On a trip (not merely walking along with someone). */
  travelling(now) { return this.leg === null && now < this.until; }

  /** The hand moved the view: the native target stays where it is, and the next aim starts afresh. */
  release() { this.key = null; this.leg = null; this.until = 0; }
}
