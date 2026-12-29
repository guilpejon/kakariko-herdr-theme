// The village's sounds: the MP3s in sons/, all synthesized for this theme (workshop/sons.py). To change one, replace its file.
// Silent when the ♪ button under the map is off, when Herdr's own sounds are off, and in the demo.
import { playSound, props, setShared, settings, shared } from "herdr";
const STORE = "kakariko.sound";
/** How many versions a sound has (name-0, name-1…); the others have one file, without a number. */
const TAKES = { link: 2, zelda: 2, malon: 2, saria: 2, darunia: 2, ruto: 2, anju: 2, cucco: 2, guru: 2, impa: 2, mouton: 2, poule: 2, poussin: 1, cheval: 2, chat: 2, chien: 2, renard: 1 };
/** Which cry each animal has; the beetles have none. */
export const CRIES = { epona: "cheval", cheval: "cheval", jument: "cheval", mouton: "mouton", poule: "poule", poussin: "poussin", chat: "chat", chien: "chien", renard: "renard" };
const last = {}; // name -> the version played last, so the next click gives another

export const soundOn = () => shared(STORE) !== false;
export const toggleSound = () => { const on = !soundOn(); setShared(STORE, on); if (on) sound("rubis-verte", true); };

export function sound(name, force = false) {
  try {
    if (props()?.demo || (!force && !soundOn()) || settings()?.sounds?.enabled === false) return;
    const n = TAKES[name];
    if (n) last[name] = ((last[name] ?? Math.floor(Math.random() * n)) + 1) % n;
    playSound(`mods/kakariko/sons/${name}${n ? `-${last[name]}` : ""}.mp3`);
  } catch (e) { console.log(`kakariko: sound ${name}: ${e?.message ?? e}`); } // a missing sound never stops a click
}
