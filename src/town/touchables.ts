// The places you play with: the roadmap, the list and its house, and the tarpaulin in the plaza.
// A `part` is something that stands on its own, so it can hop or be swapped.
import * as THREE from "three";
import { aside, rr, pick, noise, clamp, type Build, type Maker, type Vec3 } from "./kit";
import { cinema } from "./cinema";
import { MILESTONES } from "./road";
import { housePlan, plot } from "./places";
import { signpost } from "./signpost";
import { store, tindera, WINDOW } from "./store";
import { floor, MACHINE_AT, MACHINES, type Moving, shed } from "./workshop";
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
  /** The pieces of it that move when it runs. */
  moving?: Moving[];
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
  store: [
    {
      id: "tindera",
      make: (b) => aside(() => tindera(b)),
      scale: 3,
      turn: -0.25,
      at: { wide: [WINDOW, 3.6, -2.2] },
    },
  ],
  lot: [{ id: "mailbox", make: mailbox, scale: 1.3, turn: -0.1, at: { wide: [21.5, 0, 0.4], tall: [18, 0, 0.4] } }],
  w0: [
    ...[0, 1, 2, 3, 4].map((i) => ({ id: "stage" + i, make: LOTS["w" + i], scale: 1.15, at: HOUSE, off: true })),
    { id: "stage-lot", make: (b) => aside(() => plot(b)), scale: 1.15, at: HOUSE },
    { id: "stage-plan", make: (b) => aside(() => housePlan(b)), scale: 1.15, at: HOUSE, chalk: true },
  ],
  talyer: [
    {
      id: "shed",
      make: (b) => aside(() => shed(b)),
      scale: 1.05,
      turn: 0.16,
      // a phone has room for the machines and no more
      at: { wide: [-25, 0.3, -9.4], tall: [0, -80, 0] },
    },
    ...MACHINES.map(({ base, moving }, i) => ({
      id: "good" + i,
      make: ((b, g) => aside(() => base(b, g))) as Maker,
      moving,
      scale: 1.6,
      at: MACHINE_AT[i],
    })),
  ],
});

/** Lots that replace the old ones. */
export const TOWN3: Record<string, Maker> = {
  cinema,
  store,
  roadmap: map,
  office,
  lot: signpost,
  w0: (b) => {
    for (const [x, z] of [
      [29, -4],
      [30.4, 2],
    ])
      b.at(x, 0, z, 0, () => bush(b, 1.1));
  },
  talyer: (b) => aside(() => floor(b)),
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
