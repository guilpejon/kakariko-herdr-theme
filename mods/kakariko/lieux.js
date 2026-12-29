// Where things are in the village (logical px, feet points).
export const SPOTS = {"bucheron": [[260, 894], [320, 880], [444, 876], [500, 886], [580, 902]], "marchand": [[1624, 824], [1660, 868], [1580, 874], [1732, 872], [1530, 892]], "jardin": [[620, 910], [680, 910], [740, 904], [550, 898], [790, 892]], "herbes": [[3348, 432], [3328, 488], [3300, 608], [3264, 624]], "scribe": [[2012, 762], [2060, 758], [2110, 762], [1970, 802], [2150, 802]], "forge": [[2512, 826], [2460, 866], [2564, 880], [2620, 888], [2680, 882]], "carriere": [[1716, 344], [1692, 380], [1556, 314], [1496, 344], [1484, 376]], "peche": [[3732, 924], [3760, 894], [3796, 874], [3836, 866]], "garde": [[3360, 1120], [3490, 1150], [3440, 1156], [3524, 1146], [3400, 1148]]};
export const PLACES = {"bucheron": "Ranch road", "marchand": "Market", "jardin": "Kitchen garden", "herbes": "Shrine", "scribe": "Moot Hall", "forge": "Forge", "carriere": "Hall of Echoes", "peche": "Lake", "garde": "Watchtower"};
export const REST = [[2218, 914], [1902, 914], [2154, 950], [1966, 950], [2060, 966], [2244, 868], [1876, 868], [1894, 834], [2226, 834], [2106, 974]]; // around the fountain
/** Everyone's own place to work and to rest, picked for their poses (they work facing right). `at` and `by` name the two places in the log. A second session with the same person takes a spot of the trade. */
export const HOMES = {
  link: { work: [3572, 1136], rest: [1992, 1078], at: "Watchtower", by: "Meadow" }, // sword practice against the tower's hay bale; dozes in the meadow with Epona
  zelda: { work: [2284, 832], rest: [1946, 1004], at: "Notice board", by: "Plaza" }, // copies the notice board; dreams on a plaza bench
  anju: { work: [424, 838], rest: [2180, 1004], at: "Ranch", by: "Plaza" }, // feeds a cucco at the ranch; sits on the other bench
  cucco: { work: [322, 868], rest: [560, 812], at: "Ranch", by: "Haystacks" }, // carries cuccos by the barn; kneels by the hay
  guru: { work: [1660, 862], rest: [1902, 916], at: "Market", by: "Plaza" }, // plays for the market; sits on the plaza
  saria: { work: [3444, 706], rest: [2224, 916], at: "Shrine woods", by: "Plaza" }, // picks flowers under the shrine; stands by the fountain, eyes closed
  darunia: { work: [1464, 360], rest: [1716, 350], at: "Hall of Echoes", by: "Hall of Echoes" }, // stacks boulders beside the Hall of Echoes; sits before its steps
  ruto: { work: [3742, 940], rest: [3812, 880], at: "Lake", by: "Lake" }, // fishes from the beach; kneels at the water's edge
  malon: { work: [416, 962], rest: [1890, 1050], at: "Kitchen garden", by: "Meadow" }, // waters the kitchen garden; sings to Epona
  impa: { work: [3400, 1148], rest: [3486, 1156], at: "Watchtower", by: "Watchtower" }, // guards the tower; meditates at its door
};
export const BUILDINGS = {"ranch": {"nom": "Fernhollow Ranch", "box": [250, 624, 250, 168]}, "windmill": {"nom": "Old Windmill", "box": [712, 524, 224, 264]}, "market": {"nom": "Market", "box": [1490, 564, 248, 232]}, "hall": {"nom": "Moot Hall", "box": [1886, 452, 332, 284]}, "forge": {"nom": "Cinderbed Forge", "box": [2392, 560, 284, 248]}, "shrine": {"nom": "Shrine of First Light", "box": [3200, 192, 288, 224]}, "tower": {"nom": "Bramble Watch", "box": [3424, 810, 212, 316]}, "hut": {"nom": "Lakeside Hut", "box": [3806, 696, 280, 196]}, "potions": {"nom": "Violet Vial", "box": [2934, 568, 340, 280]}, "cottageN": {"nom": "Bluebell Cottage", "box": [2408, 214, 184, 180]}, "cottageW": {"nom": "Mossy Cottage", "box": [496, 236, 244, 188]}, "cottageS": {"nom": "Honeythatch Cottage", "box": [1560, 886, 204, 194]}, "cottage": {"nom": "Rosewood Cottage", "box": [2380, 888, 200, 194]}, "farm": {"nom": "Southfield Farm", "box": [184, 900, 220, 204]}, "oldhall": {"nom": "Hall of Echoes", "box": [1606, 114, 224, 208]}};
export const market = () => "Market";
export const SMOKE = [[2114, 442], [874, 530]];
export const HUB = [824, 616]; // the windmill's axle
export const MILL = { scale: 1.12, z: 786 };
export const GLOWS = [{"at": [1646, 260], "size": 140, "kind": "chaud", "period": 820}, {"at": [1790, 260], "size": 140, "kind": "chaud", "period": 917}, {"at": [3272, 332], "size": 152, "kind": "chaud", "period": 1014}, {"at": [3418, 332], "size": 152, "kind": "chaud", "period": 1111}, {"at": [2618, 748], "size": 192, "kind": "chaud", "period": 1208}, {"at": [2222, 744], "size": 160, "kind": "chaud", "period": 1499}, {"at": [1892, 768], "size": 160, "kind": "chaud", "period": 1596}, {"at": [1456, 800], "size": 160, "kind": "chaud", "period": 1693}, {"at": [2796, 784], "size": 160, "kind": "chaud", "period": 1790}, {"at": [3418, 1056], "size": 160, "kind": "chaud", "period": 1887}, {"at": [3284, 454], "size": 140, "kind": "chaud", "period": 1984}, {"at": [3422, 454], "size": 140, "kind": "chaud", "period": 2081}, {"at": [3522, 924], "size": 160, "kind": "chaud", "period": 2178}];

// The walking network: centre lines of the dirt paths, bridges, stairs and plaza, then short trails to a few homes. Lines join where they share a point.
export const LANES = [[[204, 900], [258, 895], [320, 886], [350, 880], [382, 868], [390, 868]], [[362, 808], [364, 816], [381, 842], [390, 868]], [[390, 868], [428, 876], [472, 877], [514, 882], [598, 904], [706, 906], [742, 903], [842, 880], [876, 860]], [[842, 800], [847, 816], [866, 840], [876, 860]], [[876, 860], [908, 874], [944, 879], [1034, 905], [1090, 904]], [[1090, 904], [1086, 908], [1086, 922], [1094, 933], [1104, 940]], [[1090, 904], [1088, 898], [1095, 886], [1140, 844], [1146, 832], [1148, 822], [1144, 808], [1134, 796], [1116, 782], [1078, 765], [1062, 752], [1055, 742], [1052, 732], [1055, 720], [1080, 692]], [[1274, 612], [1292, 610], [1316, 604], [1340, 590], [1348, 572], [1346, 538], [1348, 528], [1358, 514], [1376, 501], [1406, 485], [1444, 472], [1522, 460], [1560, 446]], [[1594, 406], [1518, 392], [1505, 383], [1499, 370], [1508, 354], [1558, 314], [1576, 307], [1598, 306]], [[1682, 386], [1712, 350], [1718, 332]], [[1338, 962], [1368, 961], [1390, 952]], [[1390, 952], [1398, 951], [1438, 930], [1488, 916], [1524, 901], [1596, 880], [1624, 868]], [[1620, 812], [1624, 868]], [[1624, 868], [1768, 874]], [[1390, 952], [1403, 980], [1430, 1014], [1442, 1044], [1468, 1070], [1544, 1099], [1590, 1110], [1628, 1116], [1638, 1119], [1644, 1124]], [[1658, 1090], [1646, 1106], [1644, 1124]], [[1644, 1124], [1654, 1138], [1672, 1153], [1716, 1169], [1826, 1186], [1850, 1184]], [[1850, 1184], [1858, 1187], [1878, 1186], [1922, 1175], [1972, 1159], [2056, 1100], [2074, 1080], [2080, 1064], [2077, 1042], [2061, 1012], [2060, 996]], [[1850, 1184], [1848, 1238], [1843, 1250], [1823, 1278], [1819, 1292], [1818, 1314], [1825, 1330], [1856, 1359], [1878, 1374], [1960, 1401], [1990, 1407], [2006, 1416], [2030, 1438], [2040, 1444], [2048, 1444]], [[2354, 870], [2400, 866], [2490, 866], [2502, 868], [2508, 872]], [[2514, 824], [2506, 848], [2508, 872]], [[2508, 872], [2542, 888], [2578, 896], [2640, 896], [2678, 887], [2724, 880], [2840, 882], [2868, 876], [2882, 876]], [[2882, 876], [2882, 866], [2890, 838], [2889, 824], [2883, 810], [2863, 788], [2856, 776], [2854, 744], [2857, 730], [2866, 716], [2900, 683], [2922, 669], [2948, 658], [2962, 648], [2974, 634], [2984, 614], [2988, 612]], [[2882, 876], [2882, 882], [2889, 892], [2908, 910], [2940, 928], [2958, 933], [2978, 936], [3058, 935], [3114, 920]], [[3114, 856], [3114, 920]], [[3114, 920], [3150, 924], [3176, 933], [3200, 937], [3256, 938], [3296, 946], [3316, 955], [3354, 984]], [[3354, 984], [3353, 1010], [3350, 1022], [3320, 1062], [3314, 1076], [3316, 1098], [3328, 1116], [3342, 1127], [3370, 1139], [3420, 1153], [3476, 1154], [3524, 1146]], [[3234, 638], [3310, 606]], [[3328, 500], [3331, 470], [3349, 440], [3354, 424]], [[1080, 692], [1098, 650], [1124, 622], [1160, 604], [1200, 596], [1232, 596], [1274, 612]], [[1104, 940], [1150, 934], [1184, 922], [1220, 916], [1260, 920], [1292, 932], [1338, 962]], [[1560, 446], [1580, 422], [1594, 406]], [[1594, 406], [1640, 406], [1682, 386]], [[2236, 868], [2222, 904], [2184, 934], [2128, 954], [2060, 962], [1992, 954], [1936, 934], [1898, 904], [1884, 868], [1898, 832], [1936, 802], [1992, 782], [2060, 774], [2128, 782], [2184, 802], [2222, 832], [2236, 868]], [[1768, 874], [1884, 868]], [[2354, 870], [2236, 868]], [[2060, 996], [2060, 962]], [[2060, 758], [2060, 774]], [[2988, 612], [3080, 622], [3234, 638]], [[3310, 606], [3318, 570], [3328, 500]], [[3354, 984], [3400, 972], [3470, 964], [3550, 962], [3630, 960], [3696, 948], [3732, 920], [3760, 892], [3800, 872], [3860, 860]], [[3310, 606], [3416, 608], [3446, 652], [3444, 706]], [[381, 842], [440, 824], [516, 808], [560, 812]], [[2061, 1012], [2010, 1034], [1946, 1032], [1946, 1004]], [[2061, 1012], [2112, 1034], [2180, 1034], [2180, 1004]], [[2056, 1100], [1992, 1078], [1936, 1084], [1890, 1050]]];

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const NODES = [], LINKS = [], INDEX = new Map();
const node = (p) => { const k = p.join(); if (!INDEX.has(k)) { INDEX.set(k, NODES.length); NODES.push(p); LINKS.push([]); } return INDEX.get(k); };
const SEGS = LANES.flatMap((l) => l.slice(1).map((p, i) => [node(l[i]), node(p)])).filter(([a, b]) => a !== b);
for (const [a, b] of SEGS) { const d = dist(NODES[a], NODES[b]); LINKS[a].push([b, d]); LINKS[b].push([a, d]); }

/** The closest point of the paths to p: { p, seg, d }. */
export function onPath(p) {
  let best = null;
  for (const seg of SEGS) {
    const a = NODES[seg[0]], b = NODES[seg[1]], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    const q = [a[0] + t * dx, a[1] + t * dy], d = dist(p, q);
    if (!best || d < best.d) best = { p: q, seg, d };
  }
  return best;
}

/** The shortest way from a to b that keeps to the paths. */
export function route(a, b) {
  const s = onPath(a), e = onPath(b), tidy = (pts) => pts.filter((p, i) => i === 0 || dist(p, pts[i - 1]) > 1);
  if (s.seg === e.seg) return tidy([a, s.p, e.p, b]);
  const D = NODES.map(() => Infinity), from = [], done = new Set();
  for (const n of s.seg) D[n] = dist(s.p, NODES[n]);
  for (;;) {
    let n = -1;
    for (let i = 0; i < D.length; i++) if (!done.has(i) && D[i] < Infinity && (n < 0 || D[i] < D[n])) n = i;
    if (n < 0) break;
    done.add(n);
    for (const [m, d] of LINKS[n]) if (D[n] + d < D[m]) { D[m] = D[n] + d; from[m] = n; }
  }
  let n = e.seg[0];
  if (D[e.seg[1]] + dist(NODES[e.seg[1]], e.p) < D[n] + dist(NODES[n], e.p)) n = e.seg[1];
  const mid = [];
  for (; n !== undefined; n = from[n]) mid.unshift(NODES[n]);
  return tidy([a, s.p, ...mid, e.p, b]);
}
