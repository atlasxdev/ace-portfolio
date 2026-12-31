import {
  type Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from "three";
import { Build, clamp, noise, pick, reseed, rnd, rr, type Vec3 } from "./kit";
import { fishPen, HYACINTH, mainRoad, outrigger } from "./land";
import type { Light } from "./light";
import { WEST, X1 } from "./road";
import { clear, FAR_BOATS, FAR_PENS, LAKE, outward, type Port, PORTS, rise, TALIM } from "./shores";
import { bush, C, house, palm, rock, tree } from "./things";
import { afloat, bend } from "./wind";

/**
 * The rest of Laguna de Bay: open water, the land all the way round it, Talim
 * Island, and five towns to sail to. It's downloaded and built the first time
 * somebody gets in the bangka, a piece at a time while they're setting off.
 */

const SEED = 9203;
/** The corners of everything there is to draw, and the part that the town's own ground and water already cover. */
const AREA = { from: -1210, to: X1 + 220, back: -190, front: 1060 };
const covered = (x: number, z: number, out: number) => x >= WEST && x < X1 && z < out;
/** How far from the water the land goes. */
const DEEP = 176;

type Point = { p: Vec3; out: number };

/** A net of corners over the whole area, a little uneven, with how far each is from the shore. */
function net(step: number, lift: (x: number, z: number, out: number) => number) {
  const seen = new Map<string, Point>();
  return (i: number, j: number): Point => {
    const key = `${i},${j}`;
    let at = seen.get(key);
    if (!at) {
      const x = AREA.from + i * step + (noise(i * 3.1, j * 1.7) - 0.5) * step * 0.55;
      const z = AREA.back + j * step + (noise(i * 1.3 + 9, j * 2.9) - 0.5) * step * 0.55;
      const out = clear(x, z);
      at = { p: [x, lift(x, z, out), z], out };
      seen.set(key, at);
    }
    return at;
  };
}

/** Scenery in tiles, so that only what's near gets drawn, and no one piece takes long to put up. */
class Tiles {
  private readonly all = new Map<string, Build>();
  constructor(private readonly size = 170) {}
  at(x: number, z: number) {
    const key = `${Math.floor(x / this.size)},${Math.floor(z / this.size)}`;
    let b = this.all.get(key);
    if (!b) this.all.set(key, (b = new Build()));
    return b;
  }
  get builds() {
    return [...this.all.values()].filter((b) => b.pos.length);
  }
}

/** Lays a surface over the squares of a net that are wanted. */
async function lay(
  step: number,
  at: ReturnType<typeof net>,
  wanted: (x: number, z: number, out: number) => boolean,
  tint: (x: number, y: number, z: number, out: number) => string,
  jitter: number,
  pace: () => Promise<unknown>,
) {
  const tiles = new Tiles();
  const across = Math.ceil((AREA.to - AREA.from) / step);
  const down = Math.ceil((AREA.front - AREA.back) / step);
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < down; j++) {
      if (j % 8 === 0) await pace();
      const a = at(i, j);
      const [ax, az] = [AREA.from + i * step, AREA.back + j * step];
      if (!wanted(ax, az, a.out)) continue;
      const b = tiles.at(ax, az);
      const [q, r, s] = [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const face = (...f: Point[]) => {
        const [x, y, z] = [0, 1, 2].map((n) => (f[0].p[n] + f[1].p[n] + f[2].p[n]) / 3);
        b.tri(f[0].p, f[1].p, f[2].p, tint(x, y, z, (f[0].out + f[1].out + f[2].out) / 3), jitter);
      };
      if (noise(i * 1.9, j * 2.3) > 0.5) {
        face(a, s, r);
        face(a, r, q);
      } else {
        face(a, s, q);
        face(q, s, r);
      }
    }
  }
  return tiles.builds;
}

function landColor(x: number, y: number, z: number, out: number) {
  if (out > -6) return y > -0.7 ? "#e6cf98" : "#b9a873";
  const n = noise(x * 0.04 + 3, z * 0.04) > 0.5;
  if (y > 34) return n ? "#27714f" : "#2f7f50";
  if (y > 20) return n ? "#2f7d4a" : "#3c8b4b";
  if (y > 9) return n ? "#4c9a48" : "#5da74a";
  if (y > 2) return n ? "#74b148" : "#88bd4d";
  return n ? "#86ba49" : "#9ac955";
}

// ── The towns ──────────────────────────────────────────────────────────────
/** Every town is built facing the water, which is towards +z, with the shore at 0. */
type Town = { b: Build; g: Build; port: Port };

/** Where a place in a town is in the world. */
const spot = ({ x, z, turn }: Port, along: number, back: number) => ({
  x: x + Math.cos(turn) * along + Math.sin(turn) * back,
  z: z - Math.sin(turn) * along + Math.cos(turn) * back,
});

/** A landing on posts, where the bangka pulls up. */
function wharf(b: Build, x: number, long = 12) {
  for (let z = -4; z < long; z += 1.15) b.box(3, 0.16, 0.95, pick(["#c99b58", "#b98848", "#d7ab68"]), x, 0.42, z);
  for (let z = 1; z < long; z += 5) for (const s of [-1, 1]) b.cyl(0.16, 0.2, 4.4, 5, "#8f6a38", x + s * 1.5, -2.8, z);
}

function homes({ b, g }: Town, all: [x: number, z: number, turn: number][]) {
  for (const [x, z, turn] of all) b.at(x, 0, z, turn, () => g.at(x, 0, z, turn, () => house(b, g)));
}

/** A house over the water on posts, with a ladder down to a boat. */
function stilts(b: Build, g: Build, wall: string, roof: string) {
  for (const x of [-2.2, 0, 2.2]) for (const z of [-1.8, 1.8]) b.cyl(0.13, 0.15, 5.4, 5, "#8f6a38", x, -3.2, z);
  b.box(6.4, 0.24, 5.4, "#c99b58", 0, 2, 0.4);
  b.box(4.8, 2.5, 3.6, wall, 0, 2.2, -0.3);
  b.hip(6.4, 2, 5.2, roof, 0, 4.7, -0.3);
  g.box(1, 0.9, 0.12, C.glass, 1.2, 3.1, 1.52);
  b.box(0.9, 1.7, 0.12, "#7a5334", -1, 2.2, 1.52);
  for (const x of [-3.1, 3.1]) b.bar([x, 2.9, 3], [x, 2.9, -2], 0.1, "#d9b878");
  b.bar([-3.1, 2.9, 3], [3.1, 2.9, 3], 0.1, "#d9b878");
  for (let i = 0; i < 4; i++) b.box(1, 0.1, 0.2, "#a5793f", 2.2, -0.4 + i * 0.6, 3.5 + (3 - i) * 0.12);
}

const TOWNS: Record<string, (t: Town) => void> = {
  // Fishermen's houses out over the water, and the hill behind them.
  talim(t) {
    const { b, g } = t;
    wharf(b, -12, 13);
    const walls = ["#c9a15f", "#e9e6dc", "#bcd6e4", "#d8b06d", "#f0b48c"];
    [-27, 0, 12, 25].forEach((x, i) =>
      b.at(x, 0, i % 2 ? 3 : 1, 0, () =>
        g.at(x, 0, i % 2 ? 3 : 1, 0, () => stilts(b, g, walls[i], i % 2 ? "#a08048" : "#b9472f")),
      ),
    );
    // a walk along the front of them
    b.box(56, 0.16, 1.5, "#b98848", -1, 1.4, -3.4);
    for (let x = -28; x < 28; x += 5) b.cyl(0.12, 0.14, 4, 5, "#8f6a38", x, -2.6, -3.4);
    homes(t, [
      [-22, -13, 0.1],
      [-8, -15, -0.15],
      [6, -13, 0.1],
      [20, -15, -0.1],
      [31, -11, 0.2],
    ]);
    // nets hung up to dry
    for (const x of [-5.4, 18.6]) {
      for (const s of [-2, 2]) b.cyl(0.09, 0.1, 3.6, 5, "#caa36a", x + s, 0, -7);
      for (let i = 0; i < 6; i++) {
        b.bar([x - 2 + i * 0.8, 3.4, -7], [x - 2 + i * 0.8, 0.8, -7], 0.05, "#e9f2f2");
        b.bar([x - 2, 3.4 - i * 0.5, -7], [x + 2, 3.4 - i * 0.5, -7], 0.05, "#e9f2f2");
      }
    }
    outrigger(b, 20, 11, 0.5, C.yellow);
    outrigger(b, -24, 10, -0.4, C.blue);
  },

  // Rice in every colour, the institute that studies it, and a hot spring.
  losbanos(t) {
    const { b, g } = t;
    wharf(b, -20);
    const rice = ["#8fc93f", "#b4d84a", "#e6d258", "#6db546", "#d9b53a", "#a3cf45", "#4f9f3e", "#c9e05e"];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const x = -8 + i * 8.6;
        const z = -8 - j * 6.4;
        const color = rice[(i * 3 + j * 5) % 8];
        b.box(8, 0.5, 5.8, "#8f9440", x, -0.1, z);
        b.box(7.4, 0.3, 5.2, "#7cc3cc", x, 0.3, z);
        for (let k = 0; k < 5; k++)
          b.box(6.8, 0.75 + ((i + j) % 3) * 0.25, 0.5, color, x, 0.4, z - 2 + k, [0, 0, 0], 0.12);
      }
    // the institute
    const [x, z] = [12, -34];
    b.at(x, 0, z, 0, () =>
      g.at(x, 0, z, 0, () => {
        b.box(38, 6, 8, "#f6f2e6");
        b.box(39.4, 0.5, 9.4, "#27803f", 0, 6, 0);
        b.box(38.6, 0.5, 8.6, "#27803f", 0, 2.9, 0);
        for (let i = 0; i < 9; i++) for (const y of [0.9, 3.9]) g.box(2.8, 1.6, 0.12, C.glass, -16 + i * 4, y, 4.05);
        b.box(6, 8.4, 9, "#ffffff", 0, 0, 0.4);
        b.gable(7, 2, 10, "#27803f", 0, 8.4, 0.4, "#ffffff");
        g.box(2.4, 3, 0.12, C.glass, 0, 0, 4.96);
        // the sheaf of rice over the door
        b.cyl(0.5, 0.2, 2.4, 6, C.yellow, 0, 4, 5.2);
        for (const s of [-1, 0, 1]) b.ball(0.6, "#e6b93a", s * 0.8, 6.7 - Math.abs(s) * 0.4, 5.2, [0.8, 1.2, 0.8]);
      }),
    );
    // a stalk of rice as big as a coconut tree, heavy with grain
    b.at(-15, 0, -14, 0, () => {
      b.geo(new CylinderGeometry(3.4, 3.8, 1.2, 8), "#d8cdb6", { p: [0, 0.6, 0] });
      for (const [lean, high, side] of [
        [3.4, 15, 0],
        [-3.8, 13.4, 0.5],
        [1.6, 11.6, 1.6],
        [-1.4, 16.4, -1],
      ]) {
        const p = (k: number): Vec3 => [lean * k ** 2.2, 1 + high * Math.sin(k * 1.75), side * k];
        for (let k = 0; k < 7; k++) b.bar(p(k / 7), p((k + 1) / 7), 0.34 - k * 0.03, "#8bb53c");
        for (let k = 3; k < 8; k++) {
          const [px, py, pz] = p(Math.min(1.06, k / 7));
          for (let n = 0; n < 3; n++)
            b.ball(
              0.62,
              pick(["#e6b93a", "#f2cc55", "#d9a62e"]),
              px + rr(-0.6, 0.6),
              py - 0.6 - n * 0.7,
              pz + rr(-0.5, 0.5),
              [0.6, 1.1, 0.6],
            );
        }
      }
    });
    // the baths
    b.geo(new CylinderGeometry(5.4, 5.9, 0.9, 9), "#d8cdb6", { p: [-34, 0.45, -10] }, 0.08);
    b.geo(new CylinderGeometry(4.5, 4.5, 0.06, 9), "#46cfe0", { p: [-34, 0.95, -10] }, 0.05);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      b.at(-34 + Math.cos(a) * 5.6, 0.5, -10 + Math.sin(a) * 5.6, a, () => rock(b, rr(0.6, 1.1)));
    }
    homes(t, [
      [-44, -19, 0.2],
      [-32, -25, -0.1],
      [-21, -30, 0.1],
      [42, -30, -0.1],
    ]);
  },

  // A chisel standing in the block it's carving, next to what came out of the last one.
  paete(t) {
    const { b } = t;
    wharf(b, -14);
    const wood = ["#a8672f", "#b9763a", "#99592a"];
    // the carabao
    b.at(
      11.5,
      0,
      -19,
      -0.32,
      () => {
        b.box(19, 1.6, 9, "#8a5426", 0, 0, 0);
        b.box(18, 0.5, 8, "#c98a4a", 0, 1.6, 0);
        const w = (n: number) => wood[n % 3];
        b.geo(
          new CylinderGeometry(3, 3.3, 11, 7),
          w(0),
          { p: [1, 8, 0], r: [0, 0, Math.PI / 2], s: [1.05, 1, 0.92] },
          0.12,
        );
        b.ball(3.3, w(1), 6, 8.3, 0, [0.95, 1, 0.9], 1, 0.12);
        b.ball(3, w(2), -4.6, 8.5, 0, [0.9, 1, 0.92], 1, 0.12);
        for (const x of [-2.8, 5.6])
          for (const z of [-1.7, 1.7]) b.box(1.6, 5.4, 1.6, w(1), x, 1.9, z, [0, 0.2, 0], 0.1);
        // its head is low, with the horns swept back
        b.box(3.6, 2.7, 2.7, w(0), -8.4, 6.6, 0, [0, 0, 0.35], 0.1);
        b.box(1.7, 1.8, 2.2, "#8a5426", -10.3, 5.6, 0, [0, 0, 0.35], 0.08);
        for (const s of [-1, 1]) {
          b.bar([-7.6, 9, s * 1.1], [-7.6, 10, s * 3.6], 0.75, "#d8a866");
          b.bar([-7.6, 10, s * 3.6], [-5.4, 11.4, s * 4.8], 0.6, "#e6bd7d");
          b.bar([-5.4, 11.4, s * 4.8], [-3.4, 11.9, s * 4], 0.4, "#f0d09a");
          b.ball(0.3, "#2b1a10", -9.4, 8.2, s * 1.3);
          b.tri([-7, 8.8, s * 1.3], [-6, 8, s * 3], [-7.4, 7.7, s * 1.4], w(2));
        }
        b.bar([-7.2 + 13.8, 9, 0], [8.8, 5, 0.4], 0.3, "#8a5426");
      },
      0.9,
    );
    // the block, and the chisel in it with its mallet
    b.at(
      -5,
      0,
      -21,
      0.3,
      () => {
        b.box(9, 6.6, 7, "#b9763a", 0, 0, 0, [0, 0, 0], 0.1);
        b.box(9.2, 0.4, 7.2, "#d29a5a", 0, 6.4, 0);
        for (let i = 0; i < 4; i++) b.box(0.3, 5.4, 0.3, "#99592a", -3 + i * 2, 0.5, 3.45);
        const steel = "#c9d3d8";
        const turn: Vec3 = [0.16, 0, 0.3];
        const at = (x: number, y: number): Vec3 => [x - y * 0.29, 6 + y, y * 0.16];
        b.geo(
          new CylinderGeometry(1.05, 1.5, 6.4, 4),
          steel,
          { p: at(0, 2.6), r: [0.16, Math.PI / 4, 0.3], s: [1, 1, 0.42] },
          0.08,
        );
        b.geo(new CylinderGeometry(0.62, 0.8, 3, 7), steel, { p: at(0, 7), r: turn }, 0.08);
        b.geo(new CylinderGeometry(1.5, 1.25, 1, 8), C.yellow, { p: at(0, 8.9), r: turn });
        b.geo(new CylinderGeometry(1.35, 1.3, 7, 8), C.red, { p: at(0, 12.7), r: turn }, 0.05);
        b.geo(new CylinderGeometry(1.55, 1.45, 0.9, 8), C.yellow, { p: at(0, 16.4), r: turn });
      },
      0.84,
    );
    b.at(1, 0, -10.5, 0.6, () => {
      b.geo(new CylinderGeometry(1.7, 1.7, 4, 8), "#c98a4a", { p: [0, 1.7, 0], r: [0, 0, Math.PI / 2] }, 0.08);
      b.bar([0, 1.7, 1], [1.4, 0.5, 8], 0.7, "#8a5426");
    });
    // chips
    for (let i = 0; i < 26; i++)
      b.box(rr(0.5, 1.3), 0.16, rr(0.4, 0.9), pick(["#e6bd7d", "#d29a5a", "#f0d09a"]), rr(-18, 14), 0.02, rr(-15, -5), [
        0,
        rr(0, 3),
        0,
      ]);
    homes(t, [
      [-31, -14, 0.2],
      [-26, -27, 0.1],
      [28, -16, -0.2],
      [34, -28, -0.1],
      [0, -36, 0],
      [16, -38, 0.1],
      [-13, -37, -0.1],
    ]);
  },

  // The windmills stand on the hills behind, see `MILLS`. Down here there's a landing and a few houses.
  pililla(t) {
    const { b } = t;
    wharf(b, -10);
    homes(t, [
      [-28, -11, 0.2],
      [-19, -16, 0],
      [2, -13, -0.1],
      [13, -17, 0.1],
      [24, -12, -0.2],
      [-8, -27, 0.1],
      [33, -24, -0.1],
      [-36, -24, 0.2],
    ]);
  },

  // Metro Manila, one tower after another.
  muntinlupa(t) {
    const { b, g } = t;
    wharf(b, -14);
    const walls = ["#dfe8ee", "#8fb3c9", "#f1ece0", "#5f8aa8", "#c9d6df", "#e9d9bd", "#7d9db3"];
    const tower = (x: number, z: number, w: number, high: number, d: number, n: number) => {
      const color = walls[n % walls.length];
      b.box(w, high, d, color, x, 0, z, [0, 0, 0], 0.03);
      if (n % 3 === 0) b.box(w * 0.55, 3, d * 0.55, "#f4f6f7", x, high, z);
      if (n % 4 === 1) b.bar([x, high, z], [x, high + 7, z], 0.35, C.red);
      if (n % 5 === 2) b.hip(w, 4, d, "#2f9c95", x, high, z);
      const cells = Math.max(2, Math.round(w / 2.6));
      for (let y = 2.4; y < high - 2; y += 3.1)
        for (let c = 0; c < cells; c++) {
          if (rnd() < 0.16) continue;
          const [l, r] = [x - w / 2 + (w * (c + 0.16)) / cells, x - w / 2 + (w * (c + 0.84)) / cells];
          const f = z + d / 2 + 0.08;
          g.quad([l, y, f], [r, y, f], [r, y + 1.8, f], [l, y + 1.8, f], C.glass, 0.02);
        }
    };
    // the nearest are low, so that you can see all of them
    [-44, -30, -17, -4, 9, 23, 37, 50].forEach((x, i) =>
      tower(x, -26 - (i % 3) * 3, rr(8, 11), 8 + ((i * 7) % 5) * 2.6, 8, i),
    );
    [-58, -42, -26, -11, 4, 19, 33, 48, 64].forEach((x, i) =>
      tower(x, -46 - (i % 2) * 5, rr(9, 12), 17 + ((i * 11) % 7) * 2.9, 10, i + 3),
    );
    [-72, -50, -20, 12, 42, 74].forEach((x, i) => tower(x, -72, rr(10, 14), 28 + ((i * 5) % 6) * 3.4, 11, i + 6));
    homes(t, [
      [-31, -10, 0.1],
      [-22, -12, -0.1],
      [1, -11, 0.1],
      [11, -13, 0],
      [21, -10, -0.1],
      [32, -12, 0.1],
    ]);
  },
};
/** How high up each town's sign is, and how far to the side. */
const SIGNS: Record<string, [along: number, high: number, back: number]> = {
  talim: [4, 15, -6],
  losbanos: [10, 18, -26],
  paete: [2, 26, -20],
  pililla: [4, 14, -16],
  muntinlupa: [4, 15, -18],
};

// ── The windmills ──────────────────────────────────────────────────────────
/** Along the ridge behind Pililla, and how far round each one starts. */
const MILLS: [along: number, back: number][] = [
  [-124, -84],
  [-98, -122],
  [-70, -80],
  [-46, -126],
  [-20, -78],
  [6, -124],
  [30, -76],
  [56, -122],
  [82, -82],
  [108, -126],
  [134, -84],
];
const TALL = 24;
/** How big the blades are next to how they're drawn. */
const BLADE = 0.74;

function blades() {
  const b = new Build();
  b.ball(1.1, "#ffffff", 0, 0, 0.3, [1, 1, 1.2], 1, 0.02);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const p = (out: number, side: number, z = 0.4): Vec3 => [
      Math.sin(a) * out + Math.cos(a) * side,
      Math.cos(a) * out - Math.sin(a) * side,
      z,
    ];
    b.quad(p(0.6, -0.55), p(0.6, 0.55), p(4, 1.15), p(4, -0.6), "#ffffff", 0.02);
    b.tri(p(4, -0.6), p(4, 1.15), p(16.5, -0.1), "#f1f4f5", 0.02);
  }
  return b;
}

/** Houses, trees and coconuts all along the shore, and reeds in front. */
async function growth(painted: Tiles, glazed: Tiles, pace: () => Promise<unknown>) {
  const near = (x: number, z: number, r: number) => PORTS.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  const inTown = (x: number, z: number) =>
    PORTS.some((p) => {
      const [dx, dz] = [x - p.x, z - p.z];
      const along = dx * Math.cos(p.turn) - dz * Math.sin(p.turn);
      const back = dx * Math.sin(p.turn) + dz * Math.cos(p.turn);
      return Math.abs(along) < (p.id === "muntinlupa" ? 84 : 52) && back > (p.id === "muntinlupa" ? -84 : -44);
    });
  let planted = 0;
  for (let i = 0; i < 9000 && planted < 560; i++) {
    if (i % 8 === 0) await pace();
    const x = rr(AREA.from + 60, AREA.to - 40);
    const z = rr(AREA.back + 60, AREA.front - 40);
    if (covered(x, z, 26)) continue;
    const out = clear(x, z);
    if (out > -7 || out < -120 || inTown(x, z) || (out < -30 && noise(x * 0.03, z * 0.03) < 0.42)) continue;
    planted++;
    const b = painted.at(x, z);
    b.at(x, rise(x, z, out) - 0.1, z, 0, () =>
      b.alive(() => (out > -26 && rnd() > 0.4 ? palm(b, rr(7, 11), rr(-2, 2)) : tree(b, rr(0.9, 1.8))), bend),
    );
  }
  // villages, wherever there's shore and no town
  for (const shore of [LAKE, TALIM]) {
    for (let i = 1; i < shore.length - 1; i++) {
      await pace();
      const [ax, az] = shore[i];
      const [bx, bz] = shore[i + 1];
      for (let k = 0; k < 3; k++) {
        const u = rr(0.1, 0.9);
        const at = { x: ax + (bx - ax) * u, z: az + (bz - az) * u };
        const o = outward(at);
        const d = rr(9, 21);
        const [x, z] = [at.x - o.x * d, at.z - o.z * d];
        if (rnd() < 0.3 || near(x, z, 62) || covered(x, z, 26)) continue;
        const turn = Math.atan2(o.x, o.z) + rr(-0.25, 0.25);
        const y = rise(x, z) - 0.1;
        const [b, g] = [painted.at(x, z), glazed.at(x, z)];
        b.at(x, y, z, turn, () => g.at(x, y, z, turn, () => house(b, g)));
      }
      for (let k = 0; k < 2; k++) {
        const u = rr(0, 1);
        const at = { x: ax + (bx - ax) * u, z: az + (bz - az) * u };
        const o = outward(at);
        const [x, z] = [at.x + o.x * rr(3, 6), at.z + o.z * rr(3, 6)];
        if (near(x, z, 24)) continue;
        const b = painted.at(x, z);
        const clump = () => {
          for (let n = 0; n < 4; n++)
            b.ball(rr(0.4, 0.8), pick(HYACINTH), x + rr(-1.6, 1.6), -0.8, z + rr(-1.2, 1.2), [1.3, 0.4, 1]);
        };
        b.alive(clump, () => afloat());
        b.at(at.x - o.x * 5, -0.1, at.z - o.z * 5, 0, () =>
          rnd() > 0.4 ? bush(b, rr(0.8, 1.5)) : rock(b, rr(0.5, 1.1)),
        );
      }
    }
  }
}

type Given = {
  paint: Material;
  glass: Material;
  waterPaint: Material;
  /** Gets the graphics card ready for something it hasn't drawn the like of. */
  warm: (o: Object3D) => Promise<unknown>;
};
export type Lagoon = Awaited<ReturnType<typeof makeLagoon>>;

const STEAM = 7;
/** How much of a frame the building can have, in milliseconds. */
const SHARE = 7;
/** How many corners go to the graphics card at once. */
const LOAD = 24000;

/** Builds it on to `all`, which is already being drawn, so that each piece is ready before it's needed. */
export async function makeLagoon(all: Group, { paint, glass, waterPaint, warm }: Given) {
  reseed(SEED);
  const touch: Object3D[] = [];
  let since = performance.now();
  const frame = () =>
    new Promise<void>((done) =>
      requestAnimationFrame(() => {
        since = performance.now();
        done();
      }),
    );
  /** Leaves the rest of it for the next frame, once this one has had its share. */
  const pace = async () => {
    if (performance.now() - since > SHARE) await frame();
  };
  /** Puts a piece up, and draws it once wherever it is, so it isn't sent to the graphics card halfway there. */
  const put = async (...pieces: Object3D[]) => {
    const parts: Object3D[] = [];
    for (const o of pieces) {
      o.traverse((part) => {
        if (part.frustumCulled) parts.push(part);
        part.frustumCulled = false;
      });
      all.add(o);
    }
    await frame();
    for (const o of parts) o.frustumCulled = true;
  };

  /** Puts up as many tiles at a time as go in one load. */
  const putAll = async (meshes: Mesh[]) => {
    let load: Mesh[] = [];
    let n = 0;
    for (const m of meshes) {
      load.push(m);
      n += m.geometry.attributes.position.count;
      if (n < LOAD && m !== meshes[meshes.length - 1]) continue;
      await put(...load);
      load = [];
      n = 0;
    }
  };

  const step = 12;
  const earth = await lay(
    step,
    net(step, (x, z, out) => rise(x, z, out)),
    (x, z, out) => out < 14 && out > -DEEP && !covered(x + step, z, 27),
    landColor,
    0.08,
    pace,
  );
  const road = new Build();
  mainRoad(road, X1, X1 + 60);
  await putAll([road.mesh(paint), ...earth.map((b) => b.mesh(paint))]);

  const wide = 14;
  const sea = await lay(
    wide,
    net(wide, (x, z) => -1.05 + (noise(x * 0.6, z * 0.6) - 0.5) * 0.95 - (covered(x, z, 214) ? 0.7 : 0)),
    (x, z, out) => out > -20 && !covered(x, z, 196),
    (x, _y, z) =>
      noise(x * 0.05, z * 0.08) > 0.6 ? "#ffffff" : noise(x * 1.7, z * 2.3) > 0.83 ? "#f4ffff" : "#dfe8ee",
    0.09,
    pace,
  );
  const water = sea.map((b) => b.mesh(waterPaint, false));
  for (const m of water) {
    m.receiveShadow = true;
    m.userData.id = "water";
  }
  touch.push(...water);
  await putAll(water);

  for (const port of PORTS) {
    const t: Town = { b: new Build(), g: new Build(), port };
    const here = () => TOWNS[port.id](t);
    t.b.at(port.x, 0, port.z, port.turn, () => t.g.at(port.x, 0, port.z, port.turn, here));
    const town = new Group();
    town.userData.id = port.id;
    town.add(t.b.mesh(paint), t.g.mesh(glass));
    touch.push(town);
    await put(town);
  }

  // the windmills, which turn
  const pililla = PORTS.find((p) => p.id === "pililla")!;
  const posts = new Build();
  const heads = MILLS.map(([along, back], i) => {
    const { x, z } = spot(pililla, along, back);
    const y = rise(x, z) - 1;
    posts.at(x, y, z, pililla.turn, () => {
      posts.cyl(0.6, 1.25, TALL, 8, "#f4f6f7");
      posts.box(1.5, 1.5, 3.6, "#e4e9ec", 0, TALL - 0.5, 0.2);
    });
    return { x, y: y + TALL + 0.3, z, from: i * 1.7 };
  });
  const mills = new Group();
  mills.userData.id = "pililla";
  const bladePaint = new MeshLambertMaterial({ vertexColors: true, side: 2 });
  const spin = new InstancedMesh(blades().mesh(bladePaint).geometry, bladePaint, heads.length);
  spin.frustumCulled = false;
  mills.add(posts.mesh(paint), spin);
  touch.push(mills);

  const m = new Matrix4();
  const at = new Vector3();
  const q = new Quaternion();
  const turned = new Euler(0, 0, 0, "YXZ");
  const size = new Vector3(1, 1, 1);
  const out = new Vector3(Math.sin(pililla.turn), 0, Math.cos(pililla.turn)).multiplyScalar(2.2);
  const turnMills = (t: number) => {
    heads.forEach(({ x, y, z, from }, i) => {
      turned.set(0, pililla.turn, -(t * 1.15 + from));
      spin.setMatrixAt(i, m.compose(at.set(x, y, z).add(out), q.setFromEuler(turned), size.setScalar(BLADE)));
    });
    spin.instanceMatrix.needsUpdate = true;
  };
  turnMills(0);
  await warm(mills);
  await put(mills);

  const [painted, glazed] = [new Tiles(), new Tiles(340)];
  await growth(painted, glazed, pace);
  for (const [x, z] of FAR_PENS) fishPen(painted.at(x, z), x, z);
  for (const boat of FAR_BOATS) outrigger(painted.at(boat[0], boat[1]), ...boat);
  await putAll([...painted.builds.map((b) => b.mesh(paint)), ...glazed.builds.map((g) => g.mesh(glass))]);

  // over the baths
  const steamPaint = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.2, depthWrite: false });
  const steam = new InstancedMesh(new IcosahedronGeometry(1, 0), steamPaint, STEAM);
  steam.frustumCulled = false;
  const bath = spot(
    PORTS.find((p) => p.id === "losbanos")!,
    -34,
    -10,
  );
  const drawSteam = (t: number) => {
    for (let i = 0; i < STEAM; i++) {
      const u = (t * 0.16 + i * 0.381) % 1;
      const k = Math.sin(u * Math.PI) * (0.9 + (i % 4) * 0.28);
      at.set(
        bath.x + Math.cos(i * 2.4) * 2.6 + Math.sin(t * 0.5 + i) * u * 1.4,
        1.6 + u * 6.5,
        bath.z + Math.sin(i * 2.4) * 2.4,
      );
      steam.setMatrixAt(i, m.compose(at, q.identity(), size.set(k * 1.25, k, k)));
    }
    steam.instanceMatrix.needsUpdate = true;
  };
  drawSteam(1);
  await warm(steam);
  await put(steam);
  for (const o of touch) o.updateMatrixWorld(true);

  const signs: Record<string, Vec3> = {};
  for (const p of PORTS) {
    const [along, high, back] = SIGNS[p.id];
    const { x, z } = spot(p, along, back);
    signs[p.id] = [x, high, z];
  }

  return {
    touch,
    signAt: (id: string): Vec3 | null => signs[id] ?? null,
    light(p: Light) {
      const cloud: Color = steamPaint.color.set(p.cloud);
      bladePaint.emissive.copy(cloud).multiplyScalar(clamp(p.star) * 0.22);
    },
    /** Moves the windmills and the steam on, `t` seconds in. */
    tick(t: number) {
      turnMills(t);
      drawSteam(t);
    },
    dispose() {
      spin.dispose();
      steam.dispose();
    },
  };
}
