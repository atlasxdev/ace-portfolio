import { type Group, type Material, MeshLambertMaterial } from "three";
import { Build, clamp, mix, noise, pick, rnd, rr, smooth, type Vec3 } from "./kit";
import type { Light } from "./light";
import { BARANGAYS, CLOSED, HOME, ROOM, stopAt, STOPS, X0, X1 } from "./road";
import { bush, C, house, palm, rock, tree } from "./things";
import { afloat, bend } from "./wind";

/** The road was first laid out this long, so the counts of trees and plants are for that much of it. */
const LONG = (X1 - X0) / 680;

// ── Where things are ───────────────────────────────────────────────────────
/** The middle of the road, x along it. It winds a little. */
export const roadZ = (x: number) => 3.2 * Math.sin(x * 0.034 + 0.6) + 1.4 * Math.sin(x * 0.083);

/** 0 at the name on the hill, 1 once the town starts. */
const isTown = (x: number) => smooth(HOME - 18, HOME - 4, x);

const ROADMAP = stopAt("roadmap")!.x;
const SHOP = stopAt("talyer")!.x;
const CITY = stopAt("office")!.x;
/** The two big fronts, which nothing should grow or stand in front of. */
const FRONTS = ["cinema", "store"].map((id) => stopAt(id)!);
/** The city on Experience has two rows of its own, as far back as the village's houses. */
const nearCity = (x: number) => x > CITY - 23 && x < CITY + 43;
const nearFront = (x: number, more = 0) => FRONTS.some((s) => Math.abs(x - s.x) < s.r + more);

const nearArch = (x: number, r = 5) => BARANGAYS.some((b) => Math.abs(b.arch - x) < r);
/** The map and the market mat lie flat on the ground and go a long way back. */
const nearMap = (x: number, r = 30) => Math.abs(x - ROADMAP) < r || Math.abs(x - SHOP) < r + 3;
const nearLot = (x: number, more = 0) =>
  nearArch(x, 9 + more) ||
  Math.abs(x - CLOSED) < 13 ||
  STOPS.some((s) => {
    if (s.kind === "arch") return false;
    if (s.id === "home") return Math.abs(s.x - 8 - x) < s.r + more + 18;
    return Math.abs(s.x + (s.r > 15 && !ROOM[s.id] ? 4 : 0) - x) < s.r + more;
  });
const onLake = (x: number, r = 15) => STOPS.some((s) => s.kind !== "panel" && Math.abs(s.x - x) < r);

/** How high the ground is: a beach in front, flat by the road, then hills. */
export function height(x: number, z: number): number {
  const d = z - roadZ(x);
  const n = noise(x * 0.07, z * 0.07);
  if (d > 7) return -smooth(7, 15, d) * 4.2 + (n - 0.5) * 0.5;
  if (d > -20) return -0.02;
  const back = -d - 20;
  return (
    smooth(0, 45, back) * 3.4 +
    smooth(30, 120, back) * (4 + 13 * noise(x * 0.025 + 5, z * 0.03)) +
    (n - 0.5) * smooth(4, 30, back) * 3
  );
}

// ── Ground ─────────────────────────────────────────────────────────────────
export function groundColor(x: number, y: number, z: number): string {
  const d = z - roadZ(x);
  if (d > 5.5) return y > -0.7 ? "#e6cf98" : "#b9a873";
  if (d > -6.5 && d < 6) return "#8fc04c";
  const n = noise(x * 0.05 + 3, z * 0.05);
  if (d > -22) return n > 0.5 ? "#86ba49" : "#97c653";
  if (y > 16) return n > 0.5 ? "#2f7d4a" : "#3c8b4b";
  if (y > 7) return n > 0.5 ? "#4c9a48" : "#5da74a";
  return n > 0.5 ? "#74b148" : "#88bd4d";
}

type Plot = {
  /** From where to where along the road, and how far back and out into the lake. */
  from: number;
  to: number;
  back: number;
  front: number;
  /** How high it is, and what's on it. */
  lie: typeof height;
  tint: typeof groundColor;
};

const TOWN: Plot = { from: X0, to: X1, back: -170, front: 30, lie: height, tint: groundColor };

/** A stretch of ground. The pieces of two that touch fit together. */
export function ground(paint: Material, { from, to, back, front, lie, tint } = TOWN) {
  const b = new Build();
  const step = 5;
  const corner = (x: number, z: number): Vec3 => {
    const px = x + (noise(x * 3.1, z * 1.7) - 0.5) * 3;
    const pz = z + (noise(x * 1.3 + 9, z * 2.9) - 0.5) * 3;
    return [px, lie(px, pz), pz];
  };
  const face = (p: Vec3, q: Vec3, r: Vec3) => {
    const color = tint((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3);
    b.tri(p, q, r, color, 0.07);
  };
  for (let x = from; x < to; x += step) {
    for (let z = back; z < front; z += step) {
      const p = corner(x, z);
      const q = corner(x + step, z);
      const r = corner(x + step, z + step);
      const s = corner(x, z + step);
      if (noise(x, z) > 0.5) {
        face(p, s, r);
        face(p, r, q);
      } else {
        face(p, s, q);
        face(q, s, r);
      }
    }
  }
  return b.slices(paint);
}

// ── Road, poles and wires ──────────────────────────────────────────────────
export function mainRoad(b: Build, from = X0, to = X1) {
  for (let x = from; x < to; x += 4) {
    const z0 = roadZ(x);
    const z1 = roadZ(x + 4);
    const strip = (from: number, to: number, y: number, color: string) =>
      b.quad([x, y, z0 + to], [x + 4, y, z1 + to], [x + 4, y, z1 + from], [x, y, z0 + from], color, 0.05);
    strip(-3.9, 3.9, 0.05, "#dcc08a");
    strip(-2.9, 2.9, 0.1, "#6a6f7c");
    if ((x / 4) % 2 === 0) {
      const mid = mix(z0, z1, 0.6);
      b.quad(
        [x, 0.14, z0 + 0.13],
        [x + 2.4, 0.14, mid + 0.13],
        [x + 2.4, 0.14, mid - 0.13],
        [x, 0.14, z0 - 0.13],
        "#fff7df",
        0.02,
      );
    }
  }
}

/** The street behind each arch, going up into the hills as a dirt road. */
function sideStreets(b: Build) {
  for (const { arch: x } of BARANGAYS) {
    const z = roadZ(x);
    b.quad(
      [x - 4, 0.07, z - 3.4],
      [x + 4, 0.07, z - 3.4],
      [x + 3.6, 0.07, z - 20],
      [x - 3.6, 0.07, z - 20],
      "#dcc08a",
      0.04,
    );
    b.quad(
      [x - 3.1, 0.12, z - 2.8],
      [x + 3.1, 0.12, z - 2.8],
      [x + 2.7, 0.12, z - 20],
      [x - 2.7, 0.12, z - 20],
      "#7b7f8a",
      0.04,
    );
    for (let k = 0; k < 6; k++) {
      const cx = x + k * 0.7;
      const cz = z - 20 - k * 6;
      const y0 = height(cx, cz) + 0.25;
      const y1 = height(cx + 0.7, cz - 6) + 0.25;
      b.quad([cx - 2.7, y0, cz], [cx + 2.7, y0, cz], [cx + 3.2, y1, cz - 6], [cx - 1.9, y1, cz - 6], "#dcc08a", 0.05);
    }
  }
}

function powerLines(b: Build) {
  const poles: [x: number, z: number][] = [];
  for (let x = HOME + 31; x < X1 - 10; x += 23) {
    const far = nearMap(x, 34) || nearFront(x, 6) || nearCity(x);
    poles.push([x + (nearArch(x, 4) ? 7 : 0), roadZ(x) - (far ? 39 : 19)]);
  }
  poles.forEach(([x, z], i) => {
    b.cyl(0.13, 0.2, 9.4, 6, "#a7a08f", x, -0.3, z);
    b.box(0.18, 0.18, 2.2, "#7d776a", x, 8.5, z);
    b.cyl(0.3, 0.3, 0.8, 7, "#8f979a", x, 7.1, z + 0.4);
    const next = poles[i + 1];
    if (!next) return;
    for (const o of [-0.95, 0, 0.95]) {
      const wire = (t: number): Vec3 => [
        mix(x, next[0], t),
        8.75 - Math.sin(t * Math.PI) * (0.9 + o * 0.2),
        mix(z, next[1], t) + o,
      ];
      for (let k = 0; k < 6; k++) b.bar(wire(k / 6), wire((k + 1) / 6), 0.045, "#2b3238");
    }
  });
}

function roads(paint: Material) {
  const b = new Build();
  mainRoad(b);
  sideStreets(b);
  powerLines(b);
  return b.slices(paint);
}

// ── Rice fields, stepping up behind the name and the town ──────────────────
const RICE = ["#8fc93f", "#b4d84a", "#d5dc55", "#6db546", "#a3cf45", "#e6d258"];
const BANK = "#8f9440";

function riceFields(paint: Material) {
  const b = new Build();
  const down = (p: Vec3): Vec3 => [p[0], p[1] - 1.1, p[2]];
  for (let row = 0; row < 5; row++) {
    let x = X0 + 20;
    while (x < X1 - 20) {
      const w = rr(9, 17);
      const mid = x + w / 2;
      const z = roadZ(mid) + (-23 - row * 8.5 - isTown(mid) * 13) - 4;
      const y = height(mid, z) + 0.1 + row * 0.12;
      const flooded = rnd() > 0.82;
      const color = flooded ? "#8fd0d8" : pick(RICE);
      const skew = rr(-1, 1);
      const x1 = x + w - 0.8;
      const frontLeft: Vec3 = [x + skew, y, z + 3.8];
      const frontRight: Vec3 = [x1 + skew, y, z + 3.8];
      const backLeft: Vec3 = [x, y, z - 3.8];
      const backRight: Vec3 = [x1, y, z - 3.8];
      b.quad(frontLeft, frontRight, backRight, backLeft, color, 0.05);
      b.quad(down(frontLeft), down(frontRight), frontRight, frontLeft, BANK, 0.06);
      b.quad(down(frontRight), down(backRight), backRight, frontRight, BANK, 0.06);
      b.quad(down(backLeft), down(frontLeft), frontLeft, backLeft, BANK, 0.06);
      if (!flooded) {
        for (let k = 0; k < 3; k++) {
          b.box(w - 2.4, 0.28, 0.5, color, x + w / 2 - 0.4, y, z - 2.4 + k * 2.4, [0, 0, 0], 0.1);
        }
      }
      x += w;
    }
  }
  return b.slices(paint);
}

// ── Mt. Makiling and the range behind it ───────────────────────────────────
type Range = {
  /** Where each peak is, how high, and how far it spreads. */
  peaks: [x: number, z: number, high: number, spread: number][];
  /** Half as wide and half as deep as the whole range. */
  wide: number;
  deep: number;
  step: number;
  /** From the foot up, a new one every 15 or so. */
  colors: string[];
  /** Makes one range's bumps different from another's. */
  offset: number;
};

const MAKILING: Range = {
  peaks: [
    [0, 0, 66, 92],
    [-34, 8, 47, 70],
    [31, -4, 55, 72],
    [66, 10, 36, 66],
    [-74, 12, 27, 60],
    [14, 26, 38, 50],
  ],
  wide: 160,
  deep: 80,
  step: 9,
  colors: ["#7cbb4c", "#57a54b", "#3c924e", "#2f7f50", "#27714f"],
  offset: 3,
};

const FAR: Range = {
  peaks: [
    [-150, 0, 40, 90],
    [-60, 0, 30, 80],
    [70, 0, 38, 100],
    [170, 0, 46, 90],
  ],
  wide: 280,
  deep: 60,
  step: 14,
  colors: ["#6aa58a", "#5c9a8a", "#528f88"],
  offset: 8,
};

function mountains({ peaks, wide, deep, step, colors, offset }: Range, paint: Material) {
  const b = new Build();
  const rise = (x: number, z: number) => {
    let h = 0;
    for (const [px, pz, high, spread] of peaks) {
      h = Math.max(h, high * Math.max(0, 1 - Math.hypot((x - px) / spread, (z - pz) / (spread * 0.75))) ** 0.92);
    }
    return h + (noise(x * 0.09 + offset, z * 0.09) - 0.5) * Math.min(h * 0.45, 13);
  };
  const corner = (x: number, z: number): Vec3 => {
    const px = x + (noise(x + offset, z) - 0.5) * step * 0.6;
    const pz = z + (noise(x, z + offset) - 0.5) * step * 0.6;
    return [px, rise(px, pz), pz];
  };
  const face = (p: Vec3, q: Vec3, r: Vec3) => {
    const y = (p[1] + q[1] + r[1]) / 3;
    if (y < 0.3) return;
    b.tri(p, q, r, colors[Math.min(colors.length - 1, Math.floor(y / 15 + noise(p[0], p[2]) * 1.1))], 0.15);
  };
  for (let x = -wide; x < wide; x += step) {
    for (let z = -deep; z < deep; z += step) {
      const p = corner(x, z);
      const q = corner(x + step, z);
      const r = corner(x + step, z + step);
      const s = corner(x, z + step);
      if (noise(x + 2, z + offset) > 0.5) {
        face(p, s, r);
        face(p, r, q);
      } else {
        face(p, s, q);
        face(q, s, r);
      }
    }
  }
  return b.mesh(paint, false);
}

// ── Lake ───────────────────────────────────────────────────────────────────
export function lake(waterPaint: Material, from = X0, to = X1): Group {
  const b = new Build();
  const step = 6;
  const corner = (x: number, z: number): Vec3 => [
    x + (noise(x, z) - 0.5) * 4,
    -1.05 + (noise(x * 0.6, z * 0.6) - 0.5) * 0.95,
    z + (noise(z, x) - 0.5) * 4,
  ];
  for (let x = from; x < to; x += step) {
    for (let z = 6; z < 210; z += step) {
      const p = corner(x, z);
      const q = corner(x + step, z);
      const r = corner(x + step, z + step);
      const s = corner(x, z + step);
      const color =
        noise(x * 0.05, z * 0.08) > 0.6 ? "#ffffff" : noise(x * 1.7, z * 2.3) > 0.83 ? "#f4ffff" : "#dfe8ee";
      if (noise(x, z + 4) > 0.5) {
        b.tri(p, s, r, color, 0.11);
        b.tri(p, r, q, color, 0.11);
      } else {
        b.tri(p, s, q, color, 0.07);
        b.tri(q, s, r, color, 0.07);
      }
    }
  }
  const water = b.slices(waterPaint, false);
  for (const m of water.children) m.receiveShadow = true;
  water.userData.id = "water";
  return water;
}

/** An outrigger boat. */
export function outrigger(b: Build, x: number, z: number, turn: number, color: string) {
  const long = 4.2;
  const wide = 0.75;
  const side = (s: number) => {
    b.quad([-long * 0.6, 0, 0], [long * 0.6, 0, 0], [long * 0.7, 0.75, s * wide], [-long * 0.7, 0.75, s * wide], color);
    b.tri([long * 0.6, 0, 0], [long, 1.25, 0], [long * 0.7, 0.75, s * wide], "#ffffff");
    b.tri([-long * 0.6, 0, 0], [-long * 0.7, 0.75, s * wide], [-long, 1.15, 0], "#ffffff");
    b.bar([-3, 0.12, s * 2.6], [3, 0.12, s * 2.6], 0.16, "#e9d3a8");
  };
  const boat = () => {
    side(1);
    side(-1);
    b.box(5.6, 0.1, 1.2, "#b9824a", 0, 0.5, 0);
    for (const p of [-1.8, 1.8]) b.bar([p, 0.75, -2.6], [p, 0.75, 2.6], 0.12, "#e9d3a8");
  };
  b.at(x, -0.9, z, turn, () => b.alive(boat, afloat));
}

export function fishPen(b: Build, cx: number, cz: number) {
  const posts = 16;
  const post = (i: number, y: number): Vec3 => {
    const a = (i / posts) * Math.PI * 2;
    return [cx + Math.cos(a) * 6.5, y, cz + Math.sin(a) * 4];
  };
  for (let i = 0; i < posts; i++) {
    const [x, , z] = post(i, 0);
    b.cyl(0.08, 0.1, rr(2.4, 3.2), 4, "#caa36a", x, -1.6, z);
    for (const y of [0.35, 0.8]) b.bar(post(i, y), post(i + 1, y), 0.06, "#dcbf8a");
  }
}

export const HYACINTH = ["#4d9f43", "#6fb945", "#3d8c4a"];

/** Every fish pen in the lake. */
export const PENS: [x: number, z: number][] = [
  [49, 28],
  [313, 27],
  [610, 29],
  [905, 28],
  [1190, 28],
];

/** The boats out on it: where, which way they point, and their colour. */
export const BOATS: [x: number, z: number, turn: number, color: string][] = [
  [-41, 21, 0.25, "#2352c9"],
  [25, 19, -0.35, C.red],
];
for (let x = 325, i = 0; x < X1 - 90; x += 118, i++) {
  if (onLake(x, 26)) continue;
  BOATS.push([x, 21 + (i % 3) * 3, i % 2 ? 0.25 : -0.2, [C.yellow, "#2352c9", C.red, "#2f9c95"][i % 4]]);
}

/** The boats, the fish pens and the water hyacinth. */
function onTheLake(paint: Material) {
  const b = new Build();
  for (const boat of BOATS) outrigger(b, ...boat);
  for (const [x, z] of PENS) {
    if (!onLake(x, 36)) fishPen(b, x, z);
  }
  for (let i = 0; i < 120 * LONG; i++) {
    const x = rr(-110, X1 - 110);
    const z = roadZ(x) + rr(13, 19);
    if ((Math.abs(x) < 30 && z > 15) || onLake(x)) continue;
    const clump = () => {
      for (let k = 0; k < 4; k++) {
        b.ball(rr(0.35, 0.7), pick(HYACINTH), x + rr(-1.4, 1.4), -0.8, z + rr(-0.9, 0.9), [1.3, 0.4, 1]);
      }
      if (rnd() > 0.5) b.ball(0.2, "#b79be8", x, -0.45, z);
    };
    b.alive(clump, () => afloat());
  }
  return b.slices(paint);
}

// ── Trees and houses ───────────────────────────────────────────────────────
/** The palms around the name on the hill: x, how far from the road, height and lean. */
const PALMS = [
  [-46, -8, 11, 2.4],
  [-50, -12, 9, -1.6],
  [-41.5, -13, 8, 1.2],
  [37, -15, 10.5, -1.6],
  [-60, -7, 9, 1.4],
  [-70, -11, 11, -1.4],
  [-83, -9, 10, 2],
];

/** Where a stop's own two palms go, if it has any. */
function palmsBeside(id: string, kind: string, r: number) {
  if (ROOM[id]) return [];
  if (id === "home") return [23, 26];
  if (kind === "arch") return [-10.5, 11];
  return r > 13 ? [] : [-13.2, 13.4];
}

function trees(b: Build) {
  const put = (x: number, d: number, plant: () => void) => {
    const z = roadZ(x) + d;
    b.at(x, height(x, z) - 0.05, z, 0, () => b.alive(plant, bend));
  };
  for (const [x, d, h, lean] of PALMS) put(x, d, () => palm(b, h, lean));
  // between the houses
  for (let i = 0; i < 120 * LONG; i++) {
    const x = rr(X0 + 10, X1 - 10);
    if (x > -40 && x < 40) continue;
    const d = rnd() > 0.5 ? rr(-21, -8) : rr(-62, -36);
    if ((d > -22 && nearLot(x, 1)) || nearArch(x, 6) || (nearMap(x) && d > -40)) continue;
    put(x, d, () => (rnd() > 0.45 ? tree(b, rr(0.8, 1.4)) : palm(b, rr(7, 11), rr(-2, 2))));
  }
  // the woods on the hills
  for (let i = 0; i < 620 * LONG; i++) {
    const x = rr(X0 + 10, X1 - 10);
    const d = rr(-135, -76);
    if (noise(x * 0.045, d * 0.06) < 0.5 || (x > 48 && x < 74)) continue;
    put(x, d, () => tree(b, rr(0.75, 1.35)));
  }
  // bushes and rocks by the road
  for (let i = 0; i < 120 * LONG; i++) {
    const x = rr(X0 + 10, X1 - 10);
    if (nearArch(x, 7) || nearMap(x, 28)) continue;
    const d = rnd() > 0.4 ? rr(5, 7.6) : nearLot(x, -2) ? -5.2 : rr(-8, -5.5);
    if (d < 0 && nearFront(x)) continue;
    put(x, d, () => (rnd() > 0.35 ? bush(b, rr(0.6, 1.2)) : rock(b, rr(0.4, 0.8))));
  }
  for (const s of STOPS) {
    for (const o of palmsBeside(s.id, s.kind, s.r)) {
      if (nearArch(s.x + o, 8.5) && s.kind !== "arch") continue;
      put(s.x + o, rr(-15, -9), () => palm(b, rr(8, 11.5), rr(-1.6, 1.6)));
    }
  }
}

/** A row of houses, `d` from the road and at least `gap` apart. */
function houses(b: Build, g: Build, d: number, gap: number) {
  for (let x = 40; x < X1 - 20; x += rr(gap, gap + 3)) {
    if ((d > -20 && nearLot(x, 0.5)) || nearArch(x, 6.5) || nearMap(x) || nearCity(x)) continue;
    const z = roadZ(x) + d + rr(-1.5, 1.5);
    const y = height(x, z) - 0.1;
    const turn = rr(-0.2, 0.2);
    if (rnd() < 0.12) continue;
    // each window has a number of its own, for its light
    const own = noise(x * 7.3, d) * 0.45 + 0.05;
    const lit = (_x: number, _y: number, far: number) => own + (far > 1.3 ? 0 : 0.47);
    b.at(x, y, z, turn, () => g.at(x, y, z, turn, () => g.alive(() => house(b, g), lit)));
  }
}

/**
 * Everything in the town that never changes: the ground, the road, the fields,
 * the lake, the trees and the houses. Built in this order, because every piece
 * draws from the same random numbers.
 */
export function makeLand(paint: Material, glass: Material) {
  const earth = [ground(paint), roads(paint), riceFields(paint)];
  const makiling = mountains(MAKILING, paint);
  const far = mountains(FAR, paint);
  makiling.renderOrder = 1;
  far.renderOrder = 2;
  const waterPaint = new MeshLambertMaterial({ vertexColors: true });
  const water = lake(waterPaint);
  const afloat = onTheLake(paint);
  const b = new Build();
  const g = new Build();
  trees(b);
  houses(b, g, -10.5, 7.5);
  houses(b, g, -22, 7.6);
  houses(b, g, -29.5, 8.4);

  return {
    objects: [...earth, makiling, far, water, afloat, b.slices(paint), g.slices(glass)],
    water,
    waterPaint,
    /** The mountain itself, for wherever else you can see it from. */
    makiling,
    light(p: Light) {
      waterPaint.color.set(p.water);
      waterPaint.emissive.set(p.water).multiplyScalar(0.22);
    },
    /** The mountains are so far off that they nearly keep up with you. */
    follow(x: number) {
      const k = clamp(x / HOME);
      makiling.position.set(x + mix(21, 24, k) - Math.max(0, x - HOME) * 0.03, mix(-4, -13, k), mix(-205, -225, k));
      far.position.set(x * 0.97 - 20, -4, -330);
    },
  };
}
