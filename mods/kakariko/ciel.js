// The sky over the village: time of day from the real sunrise and sunset, rain when it rains where you are,
// and snow on the coldest hours of your own climate (so it also comes to cities where it never snows).
// Where: ipwho.is, from the internet address. Weather, sun times, last year's temperatures: open-meteo.com.
// Only a position rounded to 0.1 degree (about 10 km) is sent. Nothing is fetched while the village is hidden.
import { shared, setShared, window as win } from "herdr";

const KEY = "kakariko.meteo", STORE = "kakariko.sky", REPORT = "kakariko.weather", PICK = "kakariko.skypick";
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
const COLD_SHARE = 0.05; // "cold enough for snow" = the coldest 5 % of the last year's hours…
const COLD_MAX = 18; // …but never above this, however warm the place

/** Every look the land has. geo: which set of painted places it follows (only the green nights differ). */
export const LANDS = {
  aube: { name: "Dawn", glow: 0.5, back: "#4a5c3e", sails: [0.9, 0.74, 0.74] },
  jour: { name: "Day", glow: 0, back: "#6ca238" },
  soir: { name: "Sunset", glow: 0.6, back: "#5e5a22", sails: [0.96, 0.74, 0.58] },
  nuit: { name: "Night", glow: 1, back: "#354f53", night: true, geo: "nuit" },
  pluie: { name: "Rain", glow: 0.35, back: "#2f6a34", sails: [0.7, 0.74, 0.78], fx: "pluie" },
  "pluie-nuit": { name: "Rainy night", glow: 1, back: "#24474a", night: true, geo: "nuit", fx: "pluie" },
  neige: { name: "Snow", glow: 0, back: "#dfe9fb", fx: "neige" },
  "neige-nuit": { name: "Snowy night", glow: 1, back: "#3c4f8c", night: true, fx: "neige" },
};

let M = null; // { lat, lon, placeAt, temp, code, wet, at, rise, set (minutes of the day), cold, coldAt }
let tryAt = 0, wasCold = false;
// Every block shares this module but has its own localStorage: one that finds nothing leaves M for the village to read.
const load = () => { if (!M) { try { M = JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch {} } return M ?? {}; };
const fresh = () => load().at && Date.now() - M.at < 2 * HOUR; // older news is no news
const json = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status}`); return r.json(); };
const minutes = (unix) => { const d = new Date(unix * 1000); return d.getHours() * 60 + d.getMinutes(); };

/** Asks again when due: weather every 15 min, the place every 3 h, the climate once a month. */
export function watchSky(cx) {
  const now = Date.now();
  load();
  M ??= {};
  if (!win() || now < tryAt || (M.at && now - M.at < 15 * MIN)) return;
  tryAt = now + 45e3; // a request dies with its block (layout switched meanwhile): then simply ask again
  cx.spawn(async (cx) => {
    try {
      if (!M.placeAt || now - M.placeAt > 3 * HOUR) {
        const p = await json("https://ipwho.is/?fields=success,latitude,longitude");
        if (p.success) {
          const lat = Math.round(p.latitude * 10) / 10, lon = Math.round(p.longitude * 10) / 10;
          if (Math.abs(lat - (M.lat ?? 999)) + Math.abs(lon - (M.lon ?? 999)) > 0.5) M.coldAt = 0; // moved: another climate
          Object.assign(M, { lat, lon, placeAt: now });
        }
      }
      if (typeof M.lat !== "number") return;
      const q = `latitude=${M.lat}&longitude=${M.lon}`;
      const w = await json(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,precipitation,weather_code&daily=sunrise,sunset&timezone=auto&timeformat=unixtime&forecast_days=1`);
      Object.assign(M, { temp: w.current.temperature_2m, code: w.current.weather_code, wet: w.current.precipitation, at: Date.now(), rise: minutes(w.daily.sunrise[0]), set: minutes(w.daily.sunset[0]) });
      if (!M.coldAt || now - M.coldAt > 30 * DAY) {
        const iso = (t) => new Date(t).toISOString().slice(0, 10);
        const y = await json(`https://archive-api.open-meteo.com/v1/archive?${q}&start_date=${iso(now - 372 * DAY)}&end_date=${iso(now - 7 * DAY)}&hourly=temperature_2m`);
        const t = y.hourly.temperature_2m.filter((v) => typeof v === "number").sort((a, b) => a - b);
        if (t.length > 4000) Object.assign(M, { cold: Math.min(COLD_MAX, t[Math.floor(t.length * COLD_SHARE)]), coldAt: now });
      }
    } catch (e) { tryAt = now + 3 * MIN; console.log(`kakariko: no weather for now (${e?.message ?? e})`); } finally {
      try { localStorage.setItem(KEY, JSON.stringify(M)); } catch {}
      cx.notify();
    }
  });
}

/** aube, jour, soir or nuit: around the real sunrise and sunset, or at usual hours until they are known. */
export function phaseAt(d, sun = load()) {
  const { rise = 6 * 60 + 20, set = 18 * 60 + 20 } = sun, t = d.getHours() * 60 + d.getMinutes();
  if (t >= rise - 25 && t < rise + 60) return "aube";
  if (t >= set - 60 && t < set + 25) return "soir";
  return t >= rise + 60 && t < set - 60 ? "jour" : "nuit";
}

/** Rain, drizzle, showers, thunder; and real snow. (WMO weather codes) */
const raining = (c) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
const snowing = (c) => (c >= 71 && c <= 77) || c === 85 || c === 86;

/** What the village shows at `d`: { land, fx, phase }. `forced`: the sky picked instead. */
export function skyNow(d, forced = null) {
  const phase = phaseAt(d);
  if (forced) return { land: forced, fx: LANDS[forced].fx ?? null, phase: LANDS[forced].night ? "nuit" : forced === "aube" ? "aube" : forced === "soir" ? "crepuscule" : "jour" };
  let snow = false, rain = false;
  if (fresh()) {
    // once it snows, it takes one degree more to melt, so the land does not flicker around the limit
    wasCold = typeof M.cold === "number" && M.temp <= M.cold + (wasCold ? 1 : 0);
    snow = wasCold || snowing(M.code);
    rain = raining(M.code);
  }
  const land = snow ? (phase === "nuit" ? "neige-nuit" : "neige") : rain ? (phase === "nuit" ? "pluie-nuit" : "pluie") : phase;
  return { land, fx: snow ? "neige" : rain ? "pluie" : null, phase: phase === "soir" ? "crepuscule" : phase };
}

/** The other blocks (minimap, header) follow the village through the shared store. */
export const tellSky = (land) => { if (shared(STORE) !== land) setShared(STORE, land); };
export const landShown = () => { const l = shared(STORE); return LANDS[l] ? l : phaseAt(new Date()); };

/** The sky the person picked (cieux.js), or null for the real one. It stays until they go back to automatic. */
export const pickedSky = () => { const l = shared(PICK); return LANDS[l] ? l : null; };
export const chooseSky = (land) => setShared(PICK, land);

/** The real weather, told by the village on screen for the header and the picker. */
export function tellWeather(d) {
  if (!fresh()) return; // the last report stays, and says how old it is
  const r = { temp: Math.round(M.temp), at: M.at, fx: skyNow(d).fx, rise: M.rise, set: M.set };
  if (JSON.stringify(shared(REPORT)) !== JSON.stringify(r)) setShared(REPORT, r);
}

export const iconOf = (land) => LANDS[land].fx ?? (LANDS[land].night ? "lune" : "soleil");

/** The real sky, whatever was picked: { icon, temp (or null), text }. */
export function skyReport() {
  const r = shared(REPORT) ?? {}, known = typeof r.temp === "number" && Date.now() - r.at < 2 * HOUR; // the village may have been hidden for long
  const phase = phaseAt(new Date(), typeof r.rise === "number" ? r : load());
  const land = known && r.fx ? (phase === "nuit" ? `${r.fx}-nuit` : r.fx) : phase;
  return { icon: iconOf(land), temp: known ? `${r.temp}°` : null, text: `${LANDS[land].name}, ${known ? `${r.temp}° outside` : "no weather yet"}` };
}
