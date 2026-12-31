import { clamp, mix, noise, smooth } from "./kit";
import { height, roadZ } from "./land";
import { STOPS, WEST, X1 } from "./road";
import { C } from "./things";

/**
 * The whole of Laguna de Bay: where its shores are, the towns round it, and
 * how to get from one to another. North is towards +z and east is towards -x,
 * so that Calamba, seen from the water, has Makiling behind it on the left.
 *
 * It has the lake's own shape, with its three bays and Talim Island, but
 * Calamba's shore is much longer than the real one, since the road is on it.
 * It's only sums: the bangka (fishing.ts), the land (lagoon.ts) and the map on
 * the screen (chart.tsx) all go by it.
 */

export type Place = { x: number; z: number };
type Points = [x: number, z: number][];

/** The shore, from Calamba round by the east, north and west and back. */
export const LAKE: Points = [
  [WEST, 8],
  [-556, 30],
  [-640, 74],
  [-722, 66],
  [-800, 112],
  [-878, 172],
  [-934, 250],
  [-990, 332],
  [-1012, 430],
  [-988, 522],
  [-930, 604],
  [-852, 648],
  [-776, 626],
  [-742, 540],
  [-722, 440],
  [-696, 372],
  [-656, 338],
  [-612, 366],
  [-584, 446],
  [-566, 540],
  [-526, 632],
  [-452, 694],
  [-374, 686],
  [-322, 634],
  [-262, 660],
  [-216, 612],
  [-190, 544],
  [-142, 512],
  [-86, 556],
  [-58, 654],
  [-16, 752],
  [76, 830],
  [196, 872],
  [322, 844],
  [396, 756],
  [440, 644],
  [476, 540],
  [524, 436],
  [590, 340],
  [700, 266],
  [850, 212],
  [990, 152],
  [1086, 88],
  [X1 + 22, 34],
  [X1, 8],
];

export const TALIM: Points = [
  [-114, 446],
  [-68, 432],
  [-34, 380],
  [-22, 300],
  [-44, 226],
  [-78, 192],
  [-116, 226],
  [-140, 306],
  [-146, 392],
];

/** How far a place is from the nearest of these shores. */
function reach(shore: Points, x: number, z: number) {
  let best = Infinity;
  let inside = false;
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i++) {
    const [ax, az] = shore[i];
    const [bx, bz] = shore[j];
    const [dx, dz] = [bx - ax, bz - az];
    const k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2);
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside ? Math.sqrt(best) : -Math.sqrt(best);
}

/** How far out on the water a place is. On land it's less than 0, by how far it is from the water. */
export const clear = (x: number, z: number) => Math.min(reach(LAKE, x, z), -reach(TALIM, x, z));

/** Which way the nearest shore lies behind you: straight out on to the water from here. */
export function outward({ x, z }: Place): Place {
  const e = 1.5;
  const dx = clear(x + e, z) - clear(x - e, z);
  const dz = clear(x, z + e) - clear(x, z - e);
  const long = Math.hypot(dx, dz) || 1;
  return { x: dx / long, z: dz / long };
}

// ── The towns ──────────────────────────────────────────────────────────────
/** Where each town is on the shore, which way it looks out, where the bangka stops, and whether you look up at it. */
export type Port = Place & { id: string; turn: number; dock: Place; tall?: boolean };
const SHORES: [id: string, x: number, z: number][] = [
  ["losbanos", -598, 52],
  ["paete", -1003, 392],
  ["pililla", -500, 654],
  ["talim", -28, 322],
  ["muntinlupa", 458, 592],
];
/** How far off the shore it stops. */
const OFF = 25;
export const PORTS: Port[] = SHORES.map(([id, x, z]) => {
  const { x: dx, z: dz } = outward({ x, z });
  return {
    id,
    x,
    z,
    turn: Math.atan2(dx, dz),
    dock: { x: x + dx * OFF, z: z + dz * OFF },
    tall: id === "pililla" || id === "muntinlupa",
  };
});

// ── The land round it ──────────────────────────────────────────────────────
/** How high the hills are along each shore. Behind Paete, Jalajala and Pililla they're mountains; the west is flat. */
const HILLS: [x: number, z: number, r: number, high: number][] = [
  [-1130, 420, 330, 62],
  [-900, 760, 260, 46],
  [-660, 520, 130, 54],
  [-470, 830, 260, 24],
  [-230, 760, 170, 30],
  [-560, -110, 200, 30],
];
/** Mount Tagapo, at the top of Talim. */
const TAGAPO: Place = { x: -86, z: 318 };

/** How high the land is, `clear` from the water as above. */
export function rise(x: number, z: number, out = clear(x, z)) {
  if (out > -3) return -0.02 - smooth(-3, 9, out) * 4.4 + (noise(x * 0.07, z * 0.07) - 0.5) * 0.4;
  const inland = -out;
  let high: number;
  if (Math.hypot(x - TAGAPO.x, z - TAGAPO.z) < 170 && reach(TALIM, x, z) > 0) {
    const up = clamp(1 - Math.hypot((x - TAGAPO.x) / 62, (z - TAGAPO.z) / 128));
    high = up ** 1.15 * 44 + (noise(x * 0.08, z * 0.08) - 0.5) * smooth(12, 34, inland) * 8;
  } else {
    let most = 13;
    for (const [hx, hz, r, h] of HILLS) most = Math.max(most, h * smooth(r, r * 0.35, Math.hypot(x - hx, z - hz)));
    high =
      smooth(34, 150, inland) * most * (0.62 + 0.76 * noise(x * 0.021 + 4, z * 0.021)) +
      (noise(x * 0.07, z * 0.07) - 0.5) * smooth(34, 70, inland) * 5;
  }
  // flat enough to build on round each town
  for (const p of PORTS) {
    const by = Math.hypot(x - p.x, z - p.z);
    if (by < 100) high *= mix(smooth(26, 74, inland), 1, smooth(56, 100, by));
  }
  const y = Math.max(-0.02, high);
  // it meets the town's own ground at both ends of the road
  const off = x < 0 ? WEST - x : x - X1;
  return off < 60 && z < 60 ? mix(height(x, z), y, smooth(0, 60, off)) : y;
}

// ── Where the bangka can go ────────────────────────────────────────────────
/** As near the shore as it goes, and along Calamba's, where the road winds. */
export const MARGIN = 14;
export const coast = (x: number) => roadZ(x) + 17.5;
/** Off Calamba, from Los Baños to the end of the road. */
export const byCalamba = (x: number) => x > WEST + 20 && x < STOPS[STOPS.length - 1].x + 60;
export const DOCK: Place & { face: number } = { x: -10, z: 26, face: 0 };

/** Out on the water, clear of every point of land: the corners a route can turn at. */
const MARKS: Points = [
  [-10, 118],
  [-250, 150],
  [-470, 110],
  [-640, 230],
  [-800, 230],
  [-890, 400],
  [-850, 560],
  [-520, 300],
  [-480, 520],
  [-350, 500],
  [-230, 420],
  [-190, 220],
  [60, 220],
  [40, 420],
  [40, 620],
  [190, 740],
  [330, 560],
  [430, 350],
  [250, 170],
  [620, 160],
  [840, 110],
  [1000, 60],
];

const free = (a: Place, b: Place) => {
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  for (let s = 14; s < long - 14; s += 14) {
    const [x, z] = [mix(a.x, b.x, s / long), mix(a.z, b.z, s / long)];
    if (clear(x, z) < MARGIN + 3) return false;
  }
  return true;
};

let links: number[][] | null = null;
/** The shortest way there by water, as places to turn at, ending with where you're going. */
export function route(from: Place, to: Place): Place[] {
  if (free(from, to)) return [to];
  const marks = MARKS.map(([x, z]) => ({ x, z }));
  links ??= marks.map((a, i) => marks.flatMap((b, j) => (i !== j && free(a, b) ? [j] : [])));
  const best = marks.map((m) => (free(from, m) ? Math.hypot(m.x - from.x, m.z - from.z) : Infinity));
  const back = marks.map(() => -1);
  const left = new Set(marks.keys());
  let end = -1;
  let total = Infinity;
  while (left.size) {
    const i = [...left].reduce((a, b) => (best[b] < best[a] ? b : a));
    if (best[i] >= total) break;
    left.delete(i);
    const last = Math.hypot(marks[i].x - to.x, marks[i].z - to.z);
    if (best[i] + last < total && free(marks[i], to)) {
      total = best[i] + last;
      end = i;
    }
    for (const j of links[i]) {
      const far = best[i] + Math.hypot(marks[i].x - marks[j].x, marks[i].z - marks[j].z);
      if (far < best[j]) {
        best[j] = far;
        back[j] = i;
      }
    }
  }
  const way = [to];
  for (let i = end; i >= 0; i = back[i]) way.unshift(marks[i]);
  return way;
}

// ── What floats on it ──────────────────────────────────────────────────────
/** Fish pens and boats out on the open water, for the bangka to go round. */
export const FAR_PENS: Points = [
  [96, 150],
  [250, 330],
  [120, 640],
  [330, 700],
  [-300, 250],
  [-420, 420],
  [-760, 300],
  [-900, 480],
  [700, 190],
];
export const FAR_BOATS: [x: number, z: number, turn: number, color: string][] = [
  [30, 262, 1.2, "#2352c9"],
  [6, 356, 1.9, C.red],
  [-176, 330, -1.3, C.yellow],
  [180, 480, 0.4, "#2f9c95"],
  [372, 520, -0.6, C.red],
  [-390, 610, 0.9, "#2352c9"],
  [-560, 210, -0.3, C.yellow],
  [-840, 330, 1.4, C.red],
  [-930, 440, 0.2, "#2f9c95"],
  [-700, 160, 2.6, "#2352c9"],
  [520, 260, 0.5, C.yellow],
];
