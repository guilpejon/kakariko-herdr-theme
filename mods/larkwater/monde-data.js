// Built from the supplied map (day and night), 2 logical px per picture px.
export const WORLD = { w: 4344, h: 1448 };
/** Neighbouring tiles share 4 px on each side, so no hairline shows where they meet. */
export const TILES = Array.from({ length: 8 }, (_, k) => {
  const x0 = (k % 4) * 1086, y0 = Math.floor(k / 4) * 724, x = Math.max(0, x0 - 4), y = Math.max(0, y0 - 4);
  return { k, x, y, w: Math.min(WORLD.w, x0 + 1090) - x, h: Math.min(WORLD.h, y0 + 728) - y };
});
/** Parts of the map drawn again over someone who is behind them. */
export const FRONTS = [{"key": "arbre", "x": 1552, "y": 388, "w": 148, "h": 150, "z": 528}, {"key": "potions", "x": 2916, "y": 544, "w": 376, "h": 302, "z": 836}, {"key": "tower", "x": 3436, "y": 810, "w": 182, "h": 326, "z": 1126}, {"key": "fontaine", "x": 1938, "y": 752, "w": 246, "h": 188, "z": 932}, {"key": "bridge1", "x": 1108, "y": 582, "w": 158, "h": 120, "z": 690}, {"key": "bridge2", "x": 1110, "y": 928, "w": 216, "h": 86, "z": 1000}, {"key": "lampSW", "x": 1852, "y": 860, "w": 58, "h": 124, "z": 978}, {"key": "lampSE", "x": 2210, "y": 860, "w": 62, "h": 124, "z": 978}];
