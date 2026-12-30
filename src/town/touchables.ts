// The places you play with: the roadmap, the list and its house, the bayong, the projects on the lake, and the tarpaulin in the plaza.
// A `part` is something that stands on its own, so it can hop, be picked up or be swapped.
import * as THREE from "three";
import { aside, rr, pick, noise, clamp, type Build, type Maker, type Vec3 } from "./kit";
import { MILESTONES, PROJECT_IDS } from "./road";
import { housePlan, plot } from "./places";
import { C, person, bush } from "./things";

/** Where a part stands from its stop, on a wide screen and on a tall one. No `tall` means the same place on both. */
export type Spot = { wide: Vec3; tall?: Vec3 };

/** Something at a stop that stands on its own. */
export type Part = {
  id: string;
  make: Maker;
  scale: number;
  /** Which way it faces. */
  turn?: number;
  /** Hidden to begin with. */
  off?: boolean;
  /** Drawn in light rather than paint: as bright at night as by day, and without a shadow. */
  chalk?: boolean;
  at: Spot;
  /** Where it goes when it's in the bag. */
  bag?: Spot;
};

const PAVE = "#dcd3c0";
const WOOD = "#d9a25a";
const WOOD2 = "#c98f49";
const CREAM = "#fff6e2";
const INK = "#0d2f3a";

// ── Journey: a paper roadmap, unfolded beside the road ──────────────────────
const MAP = { x0: -26, x1: 26, z0: 7.4, z1: -23.65 };
/** How high the paper is: it leans towards you, with a crease every so often. */
const mapY = (x: number, z: number) => {
  const f = Math.abs((((((x - MAP.x0) / 8.67) % 2) + 2) % 2) - 1);
  return 0.7 + (MAP.z0 - z) * 0.08 + f * 0.75;
};
/** What stands on the map: lot, x, z, size. A milestone each, in two rows, from the first to now. */
export const MARKS: [string, number, number, number][] = Array.from({ length: MILESTONES }, (_, i) => [
  "j" + i,
  -19.4 + (39.6 * i) / (MILESTONES - 1),
  i % 2 ? -14.6 : -3,
  0.4,
]);
const bend = new THREE.CatmullRomCurve3(
  [[-25.6, 1.4], ...MARKS.map(([, x, z]) => [x + 0.4, z + 3.5]), [25.4, 1.8]].map(
    ([x, z]) => new THREE.Vector3(x, 0, z),
  ),
  false,
  "catmullrom",
  0.6,
);
const LEN = 400;
const along = bend.getSpacedPoints(LEN);
/** The road on the map: a place and a heading for t from 0 to 1. */
export const route = (t: number) => {
  const k = clamp(t) * LEN;
  const i = Math.min(LEN - 1, Math.floor(k));
  const a = along[i];
  const b = along[i + 1];
  const q = k - i;
  const x = a.x + (b.x - a.x) * q;
  const z = a.z + (b.z - a.z) * q;
  return { x, z, y: mapY(x, z) + 0.16, turn: -Math.atan2(b.z - a.z, b.x - a.x) };
};
/** How far along that road each mark is, from 0 to 1. */
export const STOPS_AT = MARKS.map(
  ([, x, z]) =>
    along.reduce(
      (b, p, i) =>
        Math.hypot(p.x - x - 0.4, p.z - z - 3.5) < Math.hypot(along[b].x - x - 0.4, along[b].z - z - 3.5) ? i : b,
      0,
    ) / LEN,
);
const lake = (x: number, z: number) => z < -17.4 + Math.sin(x * 0.4) * 1.6 && x > -8;
function map(b: Build) {
  const sx = 1.3;
  const sz = 1.35;
  const P = (x: number, z: number): Vec3 => [x, mapY(x, z), z];
  for (let x = MAP.x0; x < MAP.x1 - 0.01; x += sx)
    for (let z = MAP.z0; z > MAP.z1 + 0.01; z -= sz) {
      const cx = x + sx / 2;
      const cz = z - sz / 2;
      const edge = cx < MAP.x0 + sx || cx > MAP.x1 - sx || cz > MAP.z0 - sz || cz < MAP.z1 + sz;
      const n = noise(cx * 0.16 + 4, cz * 0.16);
      const c = edge ? CREAM : lake(cx, cz) ? "#79c4de" : n > 0.56 ? "#b5d58d" : "#c6e09f";
      b.quad(P(x, z), P(x + sx, z), P(x + sx, z - sz), P(x, z - sz), c, edge ? 0.012 : 0.03);
    }
  for (let x = MAP.x0; x < MAP.x1 - 0.01; x += sx) {
    b.quad(
      [x, mapY(x, MAP.z0) - 0.3, MAP.z0],
      [x + sx, mapY(x + sx, MAP.z0) - 0.3, MAP.z0],
      P(x + sx, MAP.z0),
      P(x, MAP.z0),
      "#d9cba8",
      0.02,
    );
  }
  // the route, in dashes
  for (let i = 0; i < 88; i++) {
    const p = route((i + 0.2) / 88);
    const q = route((i + 0.8) / 88);
    const nx = Math.sin(p.turn) * 0.24;
    const nz = Math.cos(p.turn) * 0.24;
    b.quad(
      [p.x + nx, p.y - 0.06, p.z + nz],
      [q.x + nx, q.y - 0.06, q.z + nz],
      [q.x - nx, q.y - 0.06, q.z - nz],
      [p.x - nx, p.y - 0.06, p.z - nz],
      C.red,
      0.02,
    );
  }
  // small trees, printed in relief
  for (let i = 0; i < 46; i++) {
    const x = rr(-24, 24);
    const z = rr(-20.5, 1.5);
    const near =
      along.some((p, k) => k % 6 === 0 && Math.hypot(p.x - x, p.z - z) < 1.9) ||
      MARKS.some(([, mx, mz]) => Math.abs(mx - x) < 3.9 && z - mz < 3 && z - mz > -3.4) ||
      lake(x, z);
    if (near) continue;
    b.geo(new THREE.ConeGeometry(0.42, 1.1, 5), pick(["#5fa24a", "#7ab84f", "#4a8f4c"]), {
      p: [x, mapY(x, z) + 0.6, z],
    });
  }
  b.at(24, mapY(24, 0.4) + 0.05, 0.6, 0, () => {
    b.tri([-0.45, 0, 0.6], [0.45, 0, 0.6], [0, 0, -1.3], C.red, 0);
    b.tri([-0.45, 0, 0.6], [0, 0, 1.6], [0.45, 0, 0.6], INK, 0);
  });
  // stones on the corners, so the wind doesn't take it
  for (const [x, z] of [
    [MAP.x0 + 1, MAP.z0 - 1],
    [MAP.x1 - 1, MAP.z0 - 0.8],
    [MAP.x0 + 1.2, MAP.z1 + 1.2],
    [MAP.x1 - 1.4, MAP.z1 + 1.2],
  ])
    b.ball(1, pick(["#9aa39b", "#878f8b"]), x, mapY(x, z) + 0.3, z, [1.2, 0.75, 1]);
  b.pin("roadmap", 24, 4.4, -12.4, mapY(-12.4, 6.4) + 0.2, 6.3, true);
}

// ── Experience: the office, with somebody on the way in ────────────────────
function office(b: Build, g: Build) {
  b.box(17, 0.3, 12, PAVE, 3.4, 0, -0.4);
  b.at(3, 0.3, -2.6, 0, () =>
    g.at(3, 0.3, -2.6, 0, () => {
      b.box(11, 13.4, 6.4, "#4457a8");
      b.box(11.6, 0.6, 7, CREAM, 0, 13.4, 0);
      for (let row = 0; row < 3; row++) {
        b.box(11.3, 0.34, 6.7, CREAM, 0, 4 + row * 3.1, 0);
        for (const x of [-3.9, -1.3, 1.3, 3.9]) g.box(1.9, 1.9, 0.14, C.glass, x, 4.9 + row * 3.1, 3.2);
      }
      g.box(2.8, 3, 0.14, C.glass, 0, 0, 3.24);
      b.box(4.4, 0.36, 2, "#56c7e3", 0, 3.3, 4);
      for (const x of [-3.7, 3.7]) g.box(2.3, 2, 0.14, C.glass, x, 1, 3.2);
      // a screen on the roof, with its work on it
      b.box(6.4, 4.2, 0.5, INK, 0, 14.4, 0.6);
      g.box(5.6, 3.4, 0.1, C.glass, 0, 14.8, 0.92);
      for (const [y, w, c] of [
        [17.2, 3.2, C.yellow],
        [16.3, 4.4, "#ffffff"],
        [15.4, 2.4, C.red],
      ] as const)
        b.box(w, 0.42, 0.1, c, (w - 5) / 2, y, 1);
    }),
  );
  // the ID is on its lanyard already
  const staff = (x: number, z: number, r: number, shirt: string) =>
    b.at(
      x,
      0.3,
      z,
      r,
      () => {
        person(b, shirt, "#24386f");
        b.box(0.34, 0.42, 0.08, "#ffffff", 0, 0.98, 0.32);
      },
      1.3,
    );
  staff(-0.4, 3.4, 0.4, "#56c7e3");
  staff(6.6, 3.6, -0.5, "#f0b93a");
  b.at(9.8, 0.3, 2.6, 0, () => bush(b, 1.2));
}

// ── Contact: a mailbox, with something in it ────────────────────────────────
function mailbox(b: Build) {
  b.geo(new THREE.CylinderGeometry(8.6, 9, 0.35, 9), "#8cc653", { p: [0, 0.1, 0], s: [1.1, 1, 0.66] }, 0.05);
  b.box(1.5, 5.4, 1.5, WOOD, 0, 0.2, -0.6);
  b.bar([0, 2.4, 0.2], [0, 5.2, 3.2], 0.7, WOOD2);
  b.at(0, 5.5, -0.4, -0.34, () => {
    const RED = "#d23a2a";
    b.box(7.6, 0.5, 11.4, "#a82a1e", 0, 0, 0);
    b.box(7.2, 3.6, 10.8, RED, 0, 0.5, 0);
    // its back is half a barrel, in flat faces
    for (let i = 0; i < 6; i++) {
      const at = (k: number): [number, number] => {
        const a = Math.PI * (k / 6);
        return [Math.cos(a) * 3.6, 4.1 + Math.sin(a) * 3.3];
      };
      const [x0, y0] = at(i);
      const [x1, y1] = at(i + 1);
      b.quad([x0, y0, 5.4], [x0, y0, -5.4], [x1, y1, -5.4], [x1, y1, 5.4], RED, 0.07);
      b.tri([0, 4.1, -5.4], [x1, y1, -5.4], [x0, y0, -5.4], "#a82a1e");
      b.tri([0, 4.1, 5], [x0, y0, 5], [x1, y1, 5], "#3a1210", 0.02);
    }
    b.box(6.4, 3.4, 0.3, "#3a1210", 0, 0.6, 5.2);
    // the letters in it
    for (const [x, y, r, c] of [
      [-0.7, 1, 0.08, "#fff6e2"],
      [0.6, 1.5, -0.1, "#ffffff"],
    ] as const) {
      b.box(4.6, 3.4, 0.24, c, x, y, 5.7 - x * 0.2, [0, 0, r]);
      b.box(0.8, 0.8, 0.1, C.yellow, x + 1.4, y + 2.2, 5.86 - x * 0.2, [0, 0, r]);
    }
    // the door, dropped open
    b.box(7, 0.4, 5.4, "#e5573f", 0, 0.1, 8.2, [0.24, 0, 0]);
    // the flag, up
    b.box(0.3, 4.8, 0.6, C.yellow, 4, 3, 1.4);
    b.box(0.3, 1.6, 2.6, C.yellow, 4, 6.4, 0.5);
  });
  b.at(-6.4, 0.2, 1.4, 0, () => bush(b, 1));
  b.at(6.8, 0.2, -1.8, 0, () => bush(b, 1.3));
}

// ── What I do: a bayong, and the goods on a banig ──────────────────────────
const strip = ["#e6c582", "#d9ae62", "#e6c582", "#c62d1f", "#e6c582", "#d9ae62", "#1f7a45", "#e6c582", "#d9ae62"];
function bayong(b: Build) {
  const W = 11;
  const D = 6.4;
  const H = 8.6;
  const n = 11;
  const r = 8;
  const tap = (y: number) => 0.84 + 0.16 * (y / H);
  const face = (w: number, off: number, turn: number) =>
    b.at(0, 0, 0, turn, () => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < r; j++) {
          const cw = w / n;
          const ch = H / r;
          const up = (i + j) % 2;
          const k = tap(j * ch);
          const k2 = tap((j + 1) * ch);
          const z = off * k + (up ? 0.16 : 0);
          const z2 = off * k2 + (up ? 0.16 : 0);
          const x0 = -w / 2 + i * cw;
          const x1 = x0 + cw;
          b.quad(
            [x0 * k, j * ch, z],
            [x1 * k, j * ch, z],
            [x1 * k2, (j + 1) * ch, z2],
            [x0 * k2, (j + 1) * ch, z2],
            up ? strip[i % 9] : strip[(j * 2 + 3) % 9],
            0.05,
          );
        }
    });
  face(W, D / 2, 0);
  face(W, D / 2, Math.PI);
  face(D, W / 2, Math.PI / 2);
  face(D, W / 2, -Math.PI / 2);
  b.box(W * 0.86, 0.2, D * 0.86, "#8a6533", 0, H - 2.2, 0);
  for (const s of [-1, 1]) {
    b.box(W + 0.5, 0.6, 0.5, "#b98a43", 0, H - 0.3, (s * D) / 2);
    b.box(0.5, 0.6, D + 0.5, "#b98a43", (s * W) / 2, H - 0.3, 0);
    let p: Vec3 | null = null;
    for (let i = 0; i <= 10; i++) {
      const a = (Math.PI * i) / 10;
      const q: Vec3 = [Math.cos(a) * 2.9, H + 0.1 + Math.sin(a) * 4.4, s * (D / 2 + 0.1 + Math.sin(a) * 0.4)];
      if (p) b.bar(p, q, 0.5, "#c62d1f");
      p = q;
    }
  }
  // spring onions and pechay, so it never looks empty
  for (let i = 0; i < 7; i++)
    b.bar([-3.8 + i * 0.3, H - 2, -1.4], [-5 + i * 0.5, H + rr(3, 4.6), -1.8], 0.3, pick(["#4c9a3c", "#6db546"]));
  for (let i = 0; i < 4; i++)
    b.ball(
      1.1,
      pick(["#5fae45", "#86c952"]),
      2.6 + (i % 2) * 1.3,
      H + 0.2 + (i > 1 ? 0.7 : 0),
      -1.4 + (i % 3) * 0.4,
      [1, 0.8, 1],
    );
}
const GOODS: Maker[] = [
  (b) => {
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.25;
      b.bar([Math.sin(a) * 0.4, 2.2, 0], [Math.sin(a) * 2.2, 1.1, 0.5], 0.62, "#ffce3a");
      b.bar([Math.sin(a) * 2.2, 1.1, 0.5], [Math.sin(a) * 2.6, 0.35, 1], 0.5, "#f7bb1c");
    }
    b.box(0.6, 0.7, 0.6, "#7a5b2a", 0, 2.1, 0);
  }, // saging
  (b) => {
    b.ball(1.35, "#e0862a", 0, 1.35, 0, [0.95, 1.15, 0.95], 1);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.geo(new THREE.ConeGeometry(0.26, 1.7, 4), "#4c9a3c", {
        p: [Math.sin(a) * 0.4, 3.3, Math.cos(a) * 0.4],
        r: [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4],
      });
    }
  }, // pinya
  (b) => {
    b.ball(1.5, "#6fb243", 0, 1.35, 0, [1, 0.95, 1], 1);
    b.geo(new THREE.CylinderGeometry(0.75, 0.95, 0.3, 8), "#fff8e8", { p: [0, 2.75, 0] });
    b.bar([0.2, 2.8, 0], [0.8, 4.1, 0.2], 0.16, C.red);
  }, // buko
  (b) => {
    b.geo(new THREE.CapsuleGeometry(0.75, 1.9, 2, 7), "#6a3a8f", { p: [0, 0.8, 0.1], r: [0, 0.3, Math.PI / 2 - 0.12] });
    b.geo(new THREE.ConeGeometry(0.75, 0.8, 6), "#4c9a3c", { p: [1.9, 1.05, -0.4], r: [0, 0.3, -Math.PI / 2] });
  }, // talong
  (b) => {
    for (const [x, z, c] of [
      [-0.9, 0.2, "#ffb52e"],
      [0.9, 0, "#ff9d2e"],
      [0, 0.4, "#ffc94a"],
    ] as const)
      b.ball(0.98, c, x, z > 0.3 ? 2.1 : 0.85, 0, [1.05, 0.86, 0.8], 1);
    b.geo(new THREE.ConeGeometry(0.3, 1.1, 4), "#4c9a3c", { p: [0.4, 3.1, 0], r: [0, 0, -0.9] });
  }, // mangga
  (b) => {
    b.geo(new THREE.CylinderGeometry(0.62, 0.8, 2.5, 7), "#ffd34d", { p: [0.1, 1.5, 0], r: [0, 0, -0.35] }, 0.12);
    for (const s of [-1, 1])
      b.quad(
        [s * 0.9 - 0.5, 0.1, 0.2],
        [s * 0.9 + 0.3, 0.1, 0.3],
        [s * 1.25 + 0.6, 1.9, 0],
        [s * 1.05 + 0.2, 2.1, 0],
        "#86c952",
      );
  }, // mais
  (b) => {
    b.geo(new THREE.CylinderGeometry(1.25, 0.8, 3.2, 6), "#7fb7cf", {
      p: [0, 0.8, 0],
      r: [0, 0, Math.PI / 2],
      s: [0.75, 1, 0.5],
    });
    b.tri([-1.6, 0.8, 0], [-2.7, 1.8, 0], [-2.7, -0.1, 0], "#5d97b0");
    b.geo(new THREE.ConeGeometry(0.94, 1.3, 6), "#a9d3e2", {
      p: [2.2, 0.8, 0],
      r: [0, 0, -Math.PI / 2],
      s: [1, 1, 0.62],
    });
    b.ball(0.16, INK, 2, 1.05, 0.55);
    b.tri([-0.4, 1.6, 0], [0.8, 1.6, 0], [0, 2.4, 0], "#5d97b0");
  }, // bangus
  (b) => {
    for (let i = 0; i < 5; i++) {
      b.bar(
        [-1.5 + i * 0.7, 0.35 + (i % 2) * 0.3, 0.5],
        [-0.6 + i * 0.55, 1.6 + (i % 3) * 0.3, -0.1],
        0.44,
        i % 3 ? "#d23a2a" : "#e5573f",
      );
      b.bar(
        [-0.6 + i * 0.55, 1.6 + (i % 3) * 0.3, -0.1],
        [-0.45 + i * 0.55, 2.1 + (i % 3) * 0.3, -0.15],
        0.16,
        "#4c9a3c",
      );
    }
  }, // sili
  (b) => {
    b.box(3.4, 0.35, 2.4, WOOD, 0, 0, 0);
    for (const [x, z, y] of [
      [-0.95, 0.45, 0],
      [0.35, 0.5, 0],
      [-0.3, -0.5, 0],
      [1.05, -0.4, 0],
      [0, 0, 0.75],
    ])
      b.ball(0.78, "#d99a4e", x, 0.75 + y, z, [1, 0.72, 0.9], 1, 0.06);
  }, // pandesal
];
/** Laid out on the banig: two rows on a wide screen, three to a row on a tall one. */
const GOOD_AT: Spot[] = GOODS.map((_, i) => ({
  wide: i < 5 ? [-10 + i * 9.7, 0.35, -14.4] : [-5.6 + (i - 5) * 10, 0.35, 2.4],
  tall: [((i % 3) - 1) * 7.4, 0.35, -3.4 + Math.floor(i / 3) * 5.6],
}));
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** Where the bayong stands. */
const BAG: Required<Spot> = { wide: [-23, 0.35, -8], tall: [0, 0.35, -12.6] };
const inBag = (i: number): Vec3 => [-3.4 + (i % 5) * 1.7, 6.9 + (i > 4 ? 0.9 : 0), i > 4 ? 1.1 : 0.1];

// ── Everything I've built: an island for each building ──────────────────────
/** On a tall screen they go two by two: how far out each pair is, closer together the further they are. */
const ROWS = [0, 19, 35.2, 49.4];
const isle = (b: Build) => {
  b.geo(new THREE.CylinderGeometry(15.4, 13, 2.2, 9), "#e6cf98", { p: [0, -1.1, 0], s: [1, 1, 0.74] });
  b.geo(new THREE.CylinderGeometry(14, 14.6, 0.7, 9), "#8fc04c", { p: [0, 0, 0], s: [1, 1, 0.74] });
  for (const [x, z] of [
    [-11, 5],
    [11.4, 4],
    [-12, -3],
  ])
    b.at(x, 0.3, z, 0, () => bush(b, 1.4));
};

/** Where the house on the list goes up. */
const HOUSE: Spot = { wide: [17, 0, 0] };

/** What stands at each of these stops, beyond its lot. */
export const parts = (LOTS: Record<string, Maker>): Record<string, Part[]> => ({
  roadmap: MARKS.map(([lot, x, z, s], i) => ({
    id: "mark" + i,
    make: LOTS[lot] ?? LOTS.lot,
    scale: s,
    at: { wide: [x, mapY(x, z) - 0.05, z] },
  })),
  w0: [
    ...[0, 1, 2, 3, 4].map((i) => ({ id: "stage" + i, make: LOTS["w" + i], scale: 1.15, at: HOUSE, off: true })),
    { id: "stage-lot", make: (b) => aside(() => plot(b)), scale: 1.15, at: HOUSE },
    { id: "stage-plan", make: (b) => aside(() => housePlan(b)), scale: 1.15, at: HOUSE, chalk: true },
  ],
  talyer: [
    { id: "bayong", make: bayong, scale: 1.12, turn: 0.16, at: BAG },
    ...GOODS.map((make, i) => ({
      id: "good" + i,
      make,
      scale: 1.6,
      at: GOOD_AT[i],
      bag: {
        wide: add(inBag(i), BAG.wide),
        tall: add(inBag(i), BAG.tall),
      },
    })),
  ],
  "arch-projects": PROJECT_IDS.map((lot, i) => ({
    id: "isle" + i,
    make: (b, g) => {
      isle(b);
      (LOTS[lot] ?? LOTS.lot)(b, g);
    },
    scale: i < 5 ? 0.42 : 0.44,
    at: {
      wide: i < 5 ? [-26 + i * 14.6, -0.6, 27] : [-1.5 + (i - 5) * 14.6, -0.6, 52],
      tall: [
        (i % 2 ? 11.4 : -11.4) * (1.08 - Math.floor(i / 2) * 0.13),
        -0.6,
        26.5 + (ROWS[Math.floor(i / 2)] ?? ROWS[3] + (Math.floor(i / 2) - 3) * 13),
      ],
    },
  })),
});

/** Lots that replace the old ones. */
export const TOWN3: Record<string, Maker> = {
  roadmap: map,
  office,
  lot: mailbox,
  w0: (b) => {
    for (const [x, z] of [
      [29, -4],
      [30.4, 2],
    ])
      b.at(x, 0, z, 0, () => bush(b, 1.1));
  },
  talyer(b) {
    b.box(68, 0.3, 32, PAVE, 3, 0, -7);
    // the banig
    const cols = ["#e8c987", "#dcb469", "#d8584a", "#e8c987", "#3f9a68", "#dcb469", "#e8c987", "#4a78cf"];
    for (let i = 0; i < 49; i++)
      for (let j = 0; j < 28; j++)
        b.quad(
          [-15 + i, 0.34, 8.6 - j],
          [-14 + i, 0.34, 8.6 - j],
          [-14 + i, 0.34, 7.6 - j],
          [-15 + i, 0.34, 7.6 - j],
          i < 1 || i > 47 || j < 1 || j > 26 ? "#c62d1f" : (i + j) % 2 ? cols[(i * 3 + j) % 8] : "#efd8a2",
          0.03,
        );
  },
};
/** The fiesta tarpaulin in the plaza, on two bamboo poles. */
export function tarp(b: Build) {
  const x0 = -37;
  const x1 = -13.4;
  const y0 = 4.6;
  const y1 = 17.6;
  const z = 0.8;
  const nx = 12;
  const ny = 6;
  const wave = (i: number, j: number) => (i % nx && j % ny ? (noise(i * 1.7, j * 2.1) - 0.5) * 0.36 : 0);
  const P = (i: number, j: number): Vec3 => [
    x0 + ((x1 - x0) * i) / nx,
    y0 + ((y1 - y0) * j) / ny,
    z + wave(i, j) - 0.3,
  ];
  for (const x of [x0 - 1.1, x1 + 1.1]) {
    b.cyl(0.26, 0.34, 19.8, 7, "#b9a04a", x, 0, z - 0.5);
    for (let k = 1; k < 7; k++) b.cyl(0.36, 0.36, 0.2, 7, "#8f7a34", x, k * 2.75, z - 0.5);
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const c = i + j * 0.55 > 9.2 ? "#f7b11b" : "#ffc93f";
      b.tri(P(i, j), P(i + 1, j), P(i + 1, j + 1), c, 0.03);
      b.tri(P(i, j), P(i + 1, j + 1), P(i, j + 1), c, 0.03);
    }
  b.quad([x0, y0, z - 0.1], [x1, y0, z - 0.1], [x1, y0 + 0.7, z - 0.1], [x0, y0 + 0.7, z - 0.1], C.red, 0.03);
  b.quad([x0, y1 - 0.7, z - 0.1], [x1, y1 - 0.7, z - 0.1], [x1, y1, z - 0.1], [x0, y1, z - 0.1], "#1f4fbf", 0.03);
  for (const [x, s] of [
    [x0, -1],
    [x1, 1],
  ])
    for (const y of [y0 + 0.2, (y0 + y1) / 2, y1 - 0.2])
      b.bar([x, y, z - 0.2], [x + s * 1.1, y + (y > 14 ? 0.7 : 0), z - 0.5], 0.1, "#f4eee0");
  b.pin("tarp", x1 - x0 - 0.2, y1 - y0 - 1.5, (x0 + x1) / 2, y0 + 0.75, z + 0.12);
}
