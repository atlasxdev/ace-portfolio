import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { type Catch, LANDMARKS } from "@/data/calamba";
import { coast, DOCK, type Fishing, FLY, headland, SHOW } from "./fishing";
import { Build, clamp, mix, noise, pick, reseed, rnd, rr, smooth, type Vec3 } from "./kit";
import { fishPen, ground, groundColor, height, HYACINTH, lake, mainRoad, roadZ } from "./land";
import type { Light } from "./light";
import { WEST, X0 } from "./road";
import { boards } from "./signpost";
import { banga, bush, C, house, type Mood, palm, person, rock, tree } from "./things";
import { afloat, bend } from "./wind";

export { Fishing } from "./fishing";

/**
 * Calamba past the start of the road, and the bangka you can take out on the
 * lake. It's only downloaded and built once somebody looks at the town from
 * above, and it's only drawn while they do.
 */

const SEED = 4061;
/** Where Makiling stands. Its foot is as wide as the whole of the new land. */
const PEAK: Vec3 = [-268, -7, -152];
const PANSOL = LANDMARKS.find((l) => l.id === "pansol")!.at;

// ── The land ───────────────────────────────────────────────────────────────
/** How high the ground is. It meets the town's at `X0`, and its west end comes out round the lake. */
function lie(x: number, z: number) {
  const d = z - roadZ(x);
  const out = d - headland(x);
  if (out > 7) return -smooth(7, 15, out) * 4.2 + (noise(x * 0.07, z * 0.07) - 0.5) * 0.5;
  if (d < 7) return height(x, z);
  return -0.02 + smooth(9, 26, d) * smooth(0, 24, 7 - out) * (3 + 6 * noise(x * 0.05, z * 0.05));
}

function tint(x: number, y: number, z: number) {
  const d = z - roadZ(x);
  if (d < 5.5 || d - headland(x) > 5.5) return groundColor(x, y, z);
  return noise(x * 0.05 + 3, z * 0.05) > 0.5 ? "#7fb648" : "#94c452";
}

/** A pool of hot water with stones round it. */
function pool(b: Build, x: number, z: number, r: number, y = 0.3) {
  b.geo(new CylinderGeometry(r, r + 0.35, 0.8, 9), "#d8cdb6", { p: [x, y + 0.4, z] }, 0.08);
  b.geo(new CylinderGeometry(r - 0.75, r - 0.75, 0.06, 9), "#46cfe0", { p: [x, y + 0.8, z] }, 0.05);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    if (i % 3)
      b.at(x + Math.cos(a) * (r + 0.1), y + 0.5, z + Math.sin(a) * (r + 0.1), a, () => rock(b, rr(0.45, 0.75)));
  }
}

/** Somebody in it up to the shoulders, some of them in a rubber ring. */
function swimmer(b: Build, x: number, y: number, z: number, ring?: string) {
  b.box(0.55, 0.35, 0.36, "#c98f63", x, y, z);
  b.ball(0.29, "#c98f63", x, y + 0.6, z, [1, 1.1, 1], 1, 0.03);
  b.box(0.46, 0.2, 0.46, "#1d1a1c", x, y + 0.74, z - 0.03);
  if (ring) b.geo(new CylinderGeometry(0.85, 0.85, 0.26, 9), ring, { p: [x, y + 0.08, z] }, 0.08);
}

/** A nipa hut on posts, open at the sides. */
function nipa(b: Build, w = 5, d = 4) {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) b.cyl(0.12, 0.14, 2.9, 5, "#a5793f", (x * w) / 2.3, 0, (z * d) / 2.3);
  b.box(w, 0.2, d, "#c99b58", 0, 0.7, 0);
  b.box(w * 0.7, 0.14, d * 0.4, "#8f6a38", 0, 1.4, 0);
  b.hip(w + 1.6, 2.1, d + 1.6, "#b28a4c", 0, 2.8, 0);
  b.hip(w + 0.2, 1.4, d + 0.2, "#c79f5e", 0, 3.7, 0);
}

function parasol(b: Build, color: string) {
  b.cyl(0.07, 0.07, 2.6, 5, "#f4eee0");
  b.geo(new ConeGeometry(1.7, 0.8, 8), color, { p: [0, 2.8, 0] }, 0.09);
  b.box(1.9, 0.16, 0.7, "#fffaf0", 1.6, 0.4, 0.4);
}

/** Pansol: three pools stepping up the hill, a slide, and huts to eat in. The water's warm, so it steams. */
const POOLS: [x: number, z: number, r: number, y: number][] = [
  [-13, 3, 6.4, 0.3],
  [3.5, 2.4, 7.4, 0.3],
  [15.5, -8.6, 5, 1.6],
];
function pansol(b: Build, g: Build) {
  b.box(52, 0.35, 19, "#dcd0b4", 1, 0, 1);
  b.box(24, 1.5, 11, "#cbbd9e", 15, 0.2, -10);
  b.box(24.6, 0.24, 11.4, "#e6dbc2", 15, 1.6, -10);
  for (const [x, z, r, y] of POOLS) pool(b, x, z, r, y);
  // the water comes down the rocks from the top one
  for (let i = 0; i < 6; i++) b.at(8.6 + rr(-1, 1), 0.3 + i * 0.32, -4.6 - i * 0.45, i, () => rock(b, rr(0.7, 1.1)));
  b.quad([7.6, 1.1, -3.4], [9.8, 1.1, -3.4], [10.4, 2.5, -6], [8.6, 2.5, -6], "#8fe4ee", 0.04);
  // the slide, off a tower into the biggest pool
  for (const x of [-1, 1])
    for (const z of [-1, 1]) b.cyl(0.16, 0.2, 7.4, 5, "#f4eee0", -5.4 + x * 1.1, 0.3, -7.4 + z * 1.1);
  b.box(3, 0.24, 3, C.yellow, -5.4, 6.2, -7.4);
  b.hip(3.8, 1.5, 3.8, C.red, -5.4, 9.2, -7.4);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) b.cyl(0.09, 0.09, 3, 4, "#f4eee0", -5.4 + x * 1.1, 6.3, -7.4 + z * 1.1);
  for (let i = 0; i < 6; i++) b.box(1.5, 0.14, 0.4, "#a5793f", -7.6, 0.8 + i * 0.95, -6.4 - i * 0.16);
  const chute: Vec3[] = [
    [-4.4, 6.4, -6],
    [-2.6, 4.9, -4.4],
    [-1.4, 3.2, -3],
    [0.2, 2.1, -1.6],
    [1.6, 1.4, -0.4],
  ];
  chute.slice(1).forEach((to, i) => {
    const [x, y, z] = chute[i];
    const [u, v, w] = to;
    b.quad([x - 0.9, y, z + 0.4], [u - 0.9, v, w + 0.4], [u + 0.9, v, w - 0.6], [x + 0.9, y, z - 0.6], "#2f8fe0", 0.04);
    b.bar([x - 0.9, y + 0.35, z + 0.4], [u - 0.9, v + 0.35, w + 0.4], 0.3, C.yellow);
    b.bar([x + 0.9, y + 0.35, z - 0.6], [u + 0.9, v + 0.35, w - 0.6], 0.3, C.yellow);
  });
  swimmer(b, -14.6, 1, 4.4, C.red);
  swimmer(b, -11.4, 1, 1.6);
  swimmer(b, 5.6, 1, 4.6, C.yellow);
  swimmer(b, 2.2, 1, 5.4);
  swimmer(b, 7.4, 1, 1.4);
  swimmer(b, 14.4, 2.3, -7.4);
  b.at(-20.6, 0.3, -6, 0.1, () => nipa(b));
  b.at(-13, 0.3, -8.4, -0.1, () => nipa(b, 4.4, 3.8));
  b.at(23.4, 0.3, 3.4, 0.2, () => nipa(b, 5.4, 4.4));
  b.at(-21.6, 0.3, 3.4, 0.4, () => parasol(b, C.red));
  b.at(13.4, 0.3, 6.6, -0.2, () => parasol(b, C.yellow));
  b.at(22.6, 1.8, -7.6, 0.3, () => parasol(b, "#2f9c95"));
  b.at(-7.4, 0.3, 8, 0.5, () => person(b, "#fffaf0", "#2f9c95"));
  b.at(12, 0.3, 8.4, -0.4, () => person(b, C.red, "#33415a"));
  // the resort behind it
  const resort = () => {
    b.box(22, 5.6, 6.4, "#f3e6cb");
    b.box(22.6, 0.4, 7, "#fffaf0", 0, 2.7, 0);
    b.box(23, 0.5, 7.4, "#c7683a", 0, 5.6, 0);
    for (let i = 0; i < 6; i++)
      for (const y of [0.9, 3.7]) {
        const x = -9 + i * 3.6;
        g.box(1.7, 1.3, 0.12, C.glass, x, y, 3.24);
        b.box(2.1, 0.12, 0.7, "#a5562e", x, y - 0.3, 3.4);
      }
  };
  b.at(-4, 0.2, -19, 0, () => g.at(-4, 0.2, -19, 0, resort));
}

/** The way down to the bangka. */
function landing(b: Build) {
  const x = DOCK.x - 7;
  const from = roadZ(x) + 6;
  for (let z = from; z < DOCK.z + 3; z += 1.15)
    b.box(3, 0.16, 0.95, pick(["#c99b58", "#b98848", "#d7ab68"]), x, 0.42, z);
  for (let z = from + 5; z < DOCK.z + 3; z += 5)
    for (const s of [-1, 1]) b.cyl(0.16, 0.2, 4.4, 5, "#8f6a38", x + s * 1.5, -2.8, z);
  b.at(x - 5, -0.1, from + 1.4, 0, () => nipa(b, 4.6, 3.4));
}

function growth(b: Build) {
  const put = (x: number, z: number, plant: () => void) => b.at(x, lie(x, z) - 0.05, z, 0, () => b.alive(plant, bend));
  const inPansol = (x: number, z: number) => Math.abs(x - PANSOL[0]) < 31 && z > PANSOL[1] - 26;
  // up the foot of the mountain, thick enough to look like a forest
  for (let i = 0; i < 230; i++) {
    const x = rr(WEST + 6, X0 - 4);
    const z = roadZ(x) + rr(-96, -12);
    if (inPansol(x, z) || (z > -30 && rnd() > 0.35)) continue;
    put(x, z, () => (z > -34 && rnd() > 0.5 ? palm(b, rr(7, 11), rr(-2, 2)) : tree(b, rr(0.9, 1.7))));
  }
  // out along the west end, coconuts to the water's edge
  for (let i = 0; i < 95; i++) {
    const x = rr(WEST + 4, -372);
    const z = roadZ(x) + rr(9, 6 + headland(x));
    if (z > roadZ(x) + 4 + headland(x)) continue;
    put(x, z, () => (rnd() > 0.45 ? palm(b, rr(7, 11.5), rr(-2, 2)) : tree(b, rr(0.8, 1.4))));
  }
  for (let i = 0; i < 70; i++) {
    const x = rr(-340, X0);
    const z = roadZ(x) + (rnd() > 0.5 ? rr(5, 7.4) : rr(-8, -5.6));
    put(x, z, () => (rnd() > 0.35 ? bush(b, rr(0.6, 1.2)) : rock(b, rr(0.4, 0.9))));
  }
  for (const [x, d, h, lean] of [
    [-178, -14, 10, 1.6],
    [-238, -9, 11, -1.8],
    [-243, -14, 9, 1.4],
    [-150, -9, 10, 2],
  ])
    put(x, roadZ(x) + d, () => palm(b, h, lean));
}

/** What floats at this end of the lake. */
function floats(b: Build) {
  fishPen(b, -128, 58);
  fishPen(b, -262, 62);
  for (let i = 0; i < 26; i++) {
    const x = rr(-340, X0);
    const z = coast(x) + rr(-5, 1);
    const clump = () => {
      for (let k = 0; k < 4; k++)
        b.ball(rr(0.35, 0.7), pick(HYACINTH), x + rr(-1.4, 1.4), -0.8, z + rr(-0.9, 0.9), [1.3, 0.4, 1]);
    };
    b.alive(clump, () => afloat());
  }
}

// ── The bangka ─────────────────────────────────────────────────────────────
function bangka(b: Build, g: Build) {
  const long = 5.4;
  const wide = 1.15;
  const high = 1.05;
  const white = "#fffaf0";
  for (const s of [-1, 1]) {
    const mid = s * wide * 0.72;
    b.quad([-3.6, 0, 0], [3.6, 0, 0], [3.8, 0.5, mid], [-3.8, 0.5, mid], C.red);
    b.quad([-3.8, 0.5, mid], [3.8, 0.5, mid], [4, high, s * wide], [-4, high, s * wide], white, 0.02);
    b.tri([3.6, 0, 0], [long, high + 0.7, 0], [3.8, 0.5, mid], C.red);
    b.tri([3.8, 0.5, mid], [long, high + 0.7, 0], [4, high, s * wide], C.yellow);
    b.tri([-3.6, 0, 0], [-3.8, 0.5, mid], [-long, high + 0.5, 0], C.red);
    b.tri([-3.8, 0.5, mid], [-4, high, s * wide], [-long, high + 0.5, 0], C.yellow);
    b.bar([-4, high, s * wide], [4, high, s * wide], 0.14, C.blue);
    // triangles along the side, like the jeepney's
    for (let i = 0; i < 9; i++) {
      const x = -3.5 + i * 0.8;
      const z = s * (wide * 0.93 + 0.05);
      b.tri(
        [x, 0.6, s * (wide * 0.76 + 0.06)],
        [x + 0.56, 0.6, s * (wide * 0.76 + 0.06)],
        [x + 0.28, 0.98, z],
        [C.blue, C.yellow, C.red][i % 3],
        0.02,
      );
    }
    // the bamboo either side
    b.bar([-3.9, 0.16, s * 3.7], [3.9, 0.16, s * 3.7], 0.24, "#e9d3a8");
    for (const x of [-2.4, 2.4]) {
      b.bar([x, high + 0.1, 0], [x, high + 0.35, s * 2.2], 0.16, "#d9b878");
      b.bar([x, high + 0.35, s * 2.2], [x, 0.24, s * 3.7], 0.16, "#d9b878");
    }
  }
  b.box(7.4, 0.12, 1.9, "#b9824a", 0, 0.52, 0);
  b.box(0.7, 0.16, 1.9, "#d9a25a", -2.6, 0.95, 0);
  // the bucket the fish go in, and a lantern for after dark
  b.geo(new CylinderGeometry(0.62, 0.48, 0.8, 8), "#2f8fe0", { p: [-1.5, 1, 0.1] });
  b.geo(new CylinderGeometry(0.5, 0.5, 0.05, 8), "#8fe4ee", { p: [-1.5, 1.36, 0.1] });
  b.bar([-4.3, 1, 0], [-4.5, 4, 0], 0.12, "#8f6a38");
  b.tri([-4.5, 4, 0], [-4.42, 2.8, 0], [-6, 3.5, 0], C.red, 0.02);
  g.box(0.42, 0.56, 0.42, C.glass, -4, 2.2, 0.1);
  b.box(0.54, 0.12, 0.54, "#2b3238", -4, 2.76, 0.1);
}

/** Where the rod's end is, from Ag's feet. */
const TIP: Vec3 = [3.1, 5.1, 0.7];
function rod(b: Build) {
  b.bar([1.35, 1.7, 0.5], [2.2, 3.5, 0.6], 0.15, "#8f6a38");
  b.bar([2.2, 3.5, 0.6], TIP, 0.09, "#d9b878");
}

// ── What bites ─────────────────────────────────────────────────────────────
/** They all face along x, about 3 long. */
const FISHES: Record<Catch, (b: Build) => void> = {
  tilapia(b) {
    const body = "#8c9a86";
    b.ball(0.95, body, 0, 0, 0, [1.35, 0.95, 0.42], 1, 0.12);
    b.ball(0.7, "#d9d3bd", 0.1, -0.24, 0, [1.3, 0.8, 0.5], 1, 0.06);
    b.tri([-1.05, 0, 0], [-1.85, 0.7, 0], [-1.85, -0.6, 0], "#5f6d63");
    b.tri([0.5, 0.75, 0], [-0.9, 0.55, 0], [-0.6, 1.25, 0], "#6f7d72");
    b.tri([0.1, -0.75, 0], [-0.8, -0.5, 0], [-0.5, -1.1, 0], "#6f7d72");
    for (const x of [-0.5, 0, 0.45]) b.box(0.14, 1.1, 0.84 - Math.abs(x) * 0.3, "#5f6d63", x, -0.45, 0);
    for (const s of [-1, 1]) b.ball(0.13, "#1b1c22", 0.92, 0.18, s * 0.27, [1, 1, 0.6]);
  },
  bangus(b) {
    const silver = "#c9d6df";
    b.geo(
      new CylinderGeometry(0.32, 0.52, 1.5, 7),
      silver,
      { p: [-0.5, 0, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 0.55] },
      0.1,
    );
    b.geo(
      new ConeGeometry(0.52, 1.3, 7),
      "#dfe8ee",
      { p: [0.9, 0, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.55] },
      0.08,
    );
    b.box(2, 0.14, 0.3, "#5b7a94", 0, 0.36, 0);
    b.tri([-1.2, 0, 0], [-2.2, 0.95, 0], [-1.55, 0, 0], "#8aa2b4");
    b.tri([-1.2, 0, 0], [-1.55, 0, 0], [-2.2, -0.95, 0], "#8aa2b4");
    b.tri([0.2, 0.42, 0], [-0.5, 0.36, 0], [-0.3, 0.95, 0], "#8aa2b4");
    for (const s of [-1, 1]) b.ball(0.13, "#1b1c22", 1, 0.1, s * 0.2, [1, 1, 0.6]);
  },
  kanduli(b) {
    const skin = "#7c6f62";
    b.geo(new ConeGeometry(0.52, 2.3, 7), skin, { p: [-0.5, 0, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 0.75] }, 0.1);
    b.ball(0.62, "#8a7c6d", 0.72, 0, 0, [1.05, 0.78, 0.95], 1, 0.08);
    b.box(1.7, 0.16, 0.56, "#e4d8c4", 0.1, -0.44, 0);
    b.tri([-1.4, 0, 0], [-2.2, 0.6, 0], [-1.95, -0.5, 0], "#5d5249");
    b.tri([0.3, 0.42, 0], [-0.4, 0.3, 0], [-0.15, 1.05, 0], "#5d5249");
    for (const s of [-1, 1]) {
      b.ball(0.11, "#1b1c22", 1.05, 0.16, s * 0.4, [1, 1, 0.7]);
      b.bar([1.2, -0.12, s * 0.25], [2, -0.5, s * 0.75], 0.07, "#4b413a");
      b.bar([1.1, -0.22, s * 0.2], [1.5, -0.8, s * 0.45], 0.06, "#4b413a");
    }
  },
  bottle(b) {
    b.geo(new CylinderGeometry(0.6, 0.6, 1.8, 8), "#8fd6b4", { p: [-0.4, 0, 0], r: [0, 0, Math.PI / 2] }, 0.08);
    b.geo(new CylinderGeometry(0.24, 0.6, 0.55, 8), "#a9e3c8", { p: [0.76, 0, 0], r: [0, 0, -Math.PI / 2] }, 0.08);
    b.geo(new CylinderGeometry(0.24, 0.24, 0.5, 8), "#a9e3c8", { p: [1.2, 0, 0], r: [0, 0, -Math.PI / 2] }, 0.06);
    b.geo(new CylinderGeometry(0.21, 0.25, 0.42, 7), "#b9824a", { p: [1.56, 0, 0], r: [0, 0, -Math.PI / 2] });
    b.box(1.2, 0.62, 0.06, "#fff6dc", -0.4, -0.3, 0.6);
    b.bar([-0.8, 0.08, 0.66], [0, 0.08, 0.66], 0.07, C.red);
    b.bar([-0.8, -0.12, 0.66], [-0.2, -0.12, 0.66], 0.07, C.red);
  },
};

const WHITE = new Color("#ffffff");
/** On the signpost at the end of the road, from the top. */
const BOARD_WORDS: [lines: string[], color: string][] = [
  [["Have a system", "that needs building?"], "#ffffff"],
  [["Write to me"], "#0d2f3a"],
  [["Schedule a call"], "#ffffff"],
  [["Send an email"], "#0d2f3a"],
  [["LinkedIn"], "#ffffff"],
  [["GitHub"], "#ffffff"],
];
const MOODS = ["hello", "blink", "happy", "down", "fed", "annoyed"] satisfies Mood[];
/** The line and the wake: how many pieces each is made of. */
const LINE = 9;
const FOAM = 20;
const DROPS = 10;
const STEAM = 15;
/** How high the water is, more or less, and the same long waves the shader has. */
const LEVEL = -0.9;
const swell = (x: number, z: number, t: number) =>
  Math.sin(x * 0.16 + t * 0.9) * 0.1 + Math.sin(x * 0.07 - z * 0.21 + t * 0.7) * 0.12;

// ── Words ──────────────────────────────────────────────────────────────────
/** Letters on a board, `w` by `h`. On the road the page's own words lie there, and from above they'd be too small. */
function letters(w: number, h: number, lines: string[], color: string) {
  const canvas = document.createElement("canvas");
  const [across, down] = [(canvas.width = Math.round(w * 36)), (canvas.height = Math.round(h * 36))];
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const g = canvas.getContext("2d")!;
  const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
  const size = Math.min((down * 0.74) / lines.length, 150);
  g.font = `600 ${size}px ${font}`;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((line, i) =>
    g.fillText(line, across / 2, down / 2 + (i - (lines.length - 1) / 2) * size * 1.08 + size * 0.04, across * 0.88),
  );
  const o = new Mesh(new PlaneGeometry(w, h), new MeshLambertMaterial({ map, transparent: true }));
  o.renderOrder = 3;
  return { o, map };
}

type Given = {
  paint: Material;
  glass: Material;
  waterPaint: Material;
  makiling: Mesh;
  /** Where the plaza is, and the two things there and at Contact with boards to write on. */
  home: Vec3;
  tarp: Object3D;
  signpost: Object3D;
};
export type Beyond = Awaited<ReturnType<typeof makeBeyond>>;

/** Builds it a piece at a time, with a frame between, so the camera doesn't stop on its way up. */
export async function makeBeyond({ paint, glass, waterPaint, makiling, home, tarp, signpost }: Given) {
  reseed(SEED);
  const all = new Group();
  const touch: Object3D[] = [];
  const own = <T extends Object3D>(id: string, o: T) => {
    o.userData.id = id;
    touch.push(o);
    return o;
  };
  const wait = () => new Promise((done) => requestAnimationFrame(done));

  all.add(ground(paint, { from: WEST, to: X0, back: -260, front: 130, lie, tint }));
  await wait();
  const water = own("water", lake(waterPaint, WEST, X0));
  const road = new Build();
  mainRoad(road, X0 - 328, X0);
  all.add(water, road.slices(paint));
  await wait();
  const plants = new Build();
  growth(plants);
  floats(plants);
  all.add(plants.slices(paint));
  await wait();

  const b = new Build();
  const g = new Build();
  b.at(PANSOL[0], -0.02, PANSOL[1] + 3, 0, () => g.at(PANSOL[0], -0.02, PANSOL[1] + 3, 0, () => pansol(b, g)));
  const springs = own("pansol", new Group());
  springs.add(b.mesh(paint), g.mesh(glass));
  const pier = new Build();
  landing(pier);
  const huts = new Build();
  const lights = new Build();
  for (const [x, z, turn] of [
    [-300, -13, 0.1],
    [-311, -14, -0.2],
    [-322, -12, 0.15],
    [-372, 22, 0.6],
    [-384, 44, 0.8],
    [-160, -12, -0.1],
  ]) {
    const y = lie(x, z) - 0.1;
    huts.at(x, y, z, turn, () => lights.at(x, y, z, turn, () => house(huts, lights)));
  }
  const mountain = own("makiling", new Mesh(makiling.geometry, paint));
  const hat = new Build();
  for (const [x, y, z, r] of [
    [-13, 53, 14, 7],
    [-3, 55, 17, 9],
    [9, 54, 16, 8],
    [19, 52, 13, 6],
    [2, 58, 8, 8],
  ])
    hat.ball(r, "#ffffff", x, y, z, [1.5, 0.5, 1], 0, 0.03);
  const cloudPaint = new MeshLambertMaterial({ vertexColors: true });
  const cloud = hat.mesh(cloudPaint, false);
  mountain.add(cloud);
  all.add(springs, pier.mesh(paint), huts.mesh(paint), lights.mesh(glass), mountain);
  await wait();

  // what the boards say, for as long as the page's own words aren't on them
  const says = [
    { on: tarp, at: { x: -25.2, y: 11.1, z: 0.96 }, ...letters(22.6, 10, ["I’m Ace,", "from Calamba"], "#0d2f3a") },
    ...boards().map(({ from, to, y, tall }, i) => {
      const [lines, color] = BOARD_WORDS[i];
      return {
        on: signpost,
        at: { x: (from + to) / 2, y: y + tall / 2, z: 0.12 },
        ...letters(to - from - 3, tall, lines, color),
      };
    }),
  ];
  for (const { on, at: place, o } of says) {
    o.position.set(place.x, place.y, place.z);
    o.visible = false;
    on.add(o);
  }

  // ── The bangka ───────────────────────────────────────────────────────────
  const boatPaint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const agPaint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const hull = new Build();
  const lantern = new Build();
  bangka(hull, lantern);
  const boat = own("bangka", new Group());
  boat.rotation.order = "YXZ";
  boat.scale.setScalar(1.12);
  const ag = new Group();
  ag.position.set(1, 0.62, 0);
  const faces = MOODS.map((mood) => {
    const pot = new Build();
    banga(pot, mood);
    const o = pot.mesh(agPaint);
    ag.add(o);
    return { mood, o };
  });
  const pole = new Build();
  rod(pole);
  ag.add(pole.mesh(boatPaint));
  boat.add(hull.mesh(boatPaint), lantern.mesh(glass), ag);
  all.add(boat);
  await wait();

  // ── What moves ───────────────────────────────────────────────────────────
  const white = (opacity: number) =>
    new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity, depthWrite: false, side: DoubleSide });
  const many = (geometry: BufferGeometry, material: Material, n: number) => {
    const m = new InstancedMesh(geometry, material, n);
    m.frustumCulled = false;
    m.count = 0;
    all.add(m);
    return m;
  };
  const steamPaint = white(0.2);
  const steam = many(new IcosahedronGeometry(1, 0), steamPaint, STEAM);
  const foamPaint = white(0.5);
  const foam = many(new CircleGeometry(1, 7).rotateX(-Math.PI / 2), foamPaint, FOAM);
  const dropPaint = white(0.9);
  const drops = many(new IcosahedronGeometry(0.24, 0), dropPaint, DROPS);

  const ringShape = new RingGeometry(0.86, 1, 18).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 12 }, () => {
    const m = new Mesh(ringShape, white(0));
    m.renderOrder = 4;
    all.add(m);
    return m;
  });
  const swim = (kind: Catch) => {
    const f = new Build();
    FISHES[kind](f);
    const o = f.mesh(boatPaint);
    o.visible = false;
    all.add(o);
    return o;
  };
  const fishes = { tilapia: swim("tilapia"), bangus: swim("bangus"), kanduli: swim("kanduli"), bottle: swim("bottle") };
  /** The ones that jump where they're biting. */
  const jumpers = Array.from({ length: 4 }, (_, i) => {
    const o = new Mesh(fishes[(["tilapia", "bangus", "kanduli", "bangus"] as const)[i]].geometry, boatPaint);
    o.castShadow = true;
    all.add(o);
    return o;
  });

  const bob = new Build();
  bob.ball(0.62, C.red, 0, 0, 0, [1, 0.9, 1], 1, 0.04);
  bob.geo(new CylinderGeometry(0.58, 0.63, 0.32, 9), "#fffaf0", { p: [0, 0.18, 0] });
  bob.cyl(0.1, 0.1, 1.3, 5, C.yellow, 0, 0.3, 0);
  const float = bob.mesh(boatPaint);
  float.visible = false;
  const lineShape = new BufferGeometry();
  const threads = new Float32BufferAttribute(new Float32Array(LINE * 6 * 3), 3);
  lineShape.setAttribute("position", threads);
  const line = new Mesh(lineShape, new MeshBasicMaterial({ color: "#ffffff", side: DoubleSide }));
  line.frustumCulled = false;
  line.visible = false;
  all.add(float, line);

  const m = new Matrix4();
  const at = new Vector3();
  const q = new Quaternion();
  const size = new Vector3();
  const tip = new Vector3();
  const end = new Vector3();
  const trail: { x: number; z: number; t: number }[] = [];
  let ticks = 0;
  let before = 0;
  let foamed = 0;

  const drawSteam = () => {
    steam.count = STEAM;
    for (let i = 0; i < STEAM; i++) {
      const [x, z, r, y] = POOLS[i % 3];
      const u = (ticks * 0.16 + i * 0.381) % 1;
      const a = i * 2.4;
      const k = Math.sin(u * Math.PI) * (0.9 + (i % 4) * 0.28);
      at.set(
        PANSOL[0] + x + Math.cos(a) * r * 0.55 + Math.sin(ticks * 0.5 + i) * u * 1.4,
        y + 1.2 + u * 6.5,
        PANSOL[1] + 3 + z + Math.sin(a) * r * 0.5,
      );
      steam.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(tip.set(0, 1, 0), i + u), size.set(k * 1.25, k, k)));
    }
    steam.instanceMatrix.needsUpdate = true;
  };

  /** Rings where the fish are, and one of them out of the water now and then. */
  const drawSpots = (sea: Fishing, still: boolean) => {
    rings.forEach((ring, i) => {
      const spot = sea.spots[i % 4];
      const u = still ? 0.3 + Math.floor(i / 4) * 0.26 : (ticks * 0.36 + Math.floor(i / 4) / 3 + (i % 4) * 0.21) % 1;
      const fresh = clamp((sea.t - spot.born) / 0.8);
      ring.position.set(spot.x, LEVEL + 0.55 + Math.floor(i / 4) * 0.02, spot.z);
      ring.scale.setScalar(1.2 + u * 6);
      (ring.material as MeshBasicMaterial).opacity = 0.85 * (1 - u) * fresh;
    });
    jumpers.forEach((o, i) => {
      const spot = sea.spots[i];
      const every = 2.7 + i * 0.4;
      const n = Math.floor(ticks / every + i * 0.37);
      const u = ((ticks / every + i * 0.37) % 1) * (every / 0.95);
      // not while there's a line out for them
      o.visible = !still && u < 1 && !(sea.float && Math.hypot(sea.float.x - spot.x, sea.float.z - spot.z) < 2);
      if (!o.visible) return;
      const way = n % 2 ? 1 : -1;
      const off = Math.sin(n * 5.3) * 2.2;
      o.position.set(
        spot.x + way * (u - 0.5) * 4.6 + off,
        LEVEL - 0.7 + Math.sin(u * Math.PI) * 4.2,
        spot.z + off * 0.6,
      );
      o.rotation.set(0, way > 0 ? 0 : Math.PI, Math.cos(u * Math.PI) * 1.05);
      o.scale.setScalar(0.92);
    });
  };

  const drawBoat = (sea: Fishing, still: boolean) => {
    const { x, z, face, lean, speed } = sea.boat;
    const wave = still ? 0 : 1;
    const y = LEVEL + 0.12 + wave * (swell(x, z, ticks) + Math.sin(ticks * 1.3) * 0.07);
    boat.position.set(x, y, z);
    boat.rotation.set(
      lean + wave * Math.sin(ticks * 0.9) * 0.035,
      face,
      clamp(speed / 27) * 0.05 + wave * Math.sin(ticks * 1.15 + 1) * 0.02,
    );

    // Ag looks at you, and at the float when there's one out
    const { float: out, mood, up } = sea;
    const by = out ? clamp(Math.atan2(out.x - x, out.z - z), -0.75, 0.75) : 0;
    ag.rotation.y = -face + by * 0.8 + clamp(speed / 27) * 0.25 * Math.cos(face);
    const biting = Boolean(out?.under);
    const blink = !still && ticks % 3.9 < 0.13;
    const is = up || mood?.is === "happy" ? "happy" : biting ? "down" : (mood?.is ?? (blink ? "blink" : "hello"));
    for (const { mood, o } of faces) o.visible = mood === is;
    const spring = still ? 0 : biting ? Math.sin(ticks * 26) * 0.05 : up ? Math.abs(Math.sin(ticks * 9)) * 0.13 : 0;
    ag.scale.set(1 - spring * 0.5, 1 + spring, 1 - spring * 0.5);
    ag.position.y = 0.62 + (up && !still ? Math.abs(Math.sin(ticks * 9)) * 0.5 : 0);

    // the water it leaves behind
    if (speed > 5 && !still && ticks - foamed > 0.09) {
      foamed = ticks;
      const s = trail.length % 2 ? 1 : -1;
      const back = -5.4;
      trail.push({
        x: x + Math.cos(face) * back + Math.sin(face) * s * 1.1,
        z: z - Math.sin(face) * back + Math.cos(face) * s * 1.1,
        t: ticks,
      });
      if (trail.length > FOAM) trail.shift();
    }
    let n = 0;
    q.identity();
    for (const f of trail) {
      const u = (ticks - f.t) / 1.5;
      if (u >= 1) continue;
      at.set(f.x, LEVEL + 0.42 + n * 0.004, f.z);
      foam.setMatrixAt(n++, m.compose(at, q, size.setScalar(Math.sin(Math.sqrt(u) * Math.PI) * 1.25)));
    }
    foam.count = n;
    foam.instanceMatrix.needsUpdate = true;
  };

  const drawLine = (sea: Fishing, still: boolean) => {
    const { float: out, up } = sea;
    boat.updateMatrixWorld(true);
    ag.localToWorld(tip.set(...TIP));
    float.visible = Boolean(out);
    line.visible = Boolean(out ?? up);
    if (out) {
      const u = still ? 1 : clamp((sea.t - out.at) / FLY);
      const bobbing = still ? 0 : swell(out.x, out.z, ticks) + Math.sin(ticks * 2.6) * 0.1;
      const under = out.under
        ? clamp((sea.t - out.under) / 0.1) * (1.15 + (still ? 0 : Math.sin(ticks * 21) * 0.16))
        : 0;
      float.position.set(
        mix(tip.x, out.x, u),
        mix(tip.y, LEVEL + 0.35 + bobbing, u) + Math.sin(u * Math.PI) * 4 - under - sea.dip() * 0.55,
        mix(tip.z, out.z, u),
      );
      float.rotation.z = (1 - u) * 5 + (out.under ? 0.5 : 0);
      end.copy(float.position).setY(float.position.y + 1.2);
    } else if (up) fishes[up.kind].localToWorld(end.set(1.5, 0, 0));
    if (!line.visible) return;
    const slack = out && !out.under && sea.t - out.at > FLY ? 1.5 : 0.12;
    const p = (i: number): Vec3 => {
      const k = i / LINE;
      return [mix(tip.x, end.x, k), mix(tip.y, end.y, k) - Math.sin(k * Math.PI) * slack, mix(tip.z, end.z, k)];
    };
    for (let i = 0; i < LINE; i++) {
      const [a, c] = [p(i), p(i + 1)];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const [nx, ny] = [(-(c[1] - a[1]) / l) * 0.045, ((c[0] - a[0]) / l) * 0.045];
      const corners: Vec3[] = [
        [a[0] - nx, a[1] - ny, a[2]],
        [c[0] - nx, c[1] - ny, c[2]],
        [c[0] + nx, c[1] + ny, c[2]],
        [a[0] - nx, a[1] - ny, a[2]],
        [c[0] + nx, c[1] + ny, c[2]],
        [a[0] + nx, a[1] + ny, a[2]],
      ];
      corners.forEach((v, j) => threads.setXYZ(i * 6 + j, ...v));
    }
    threads.needsUpdate = true;
  };

  /** Up out of the water, held where you can see it, and into the bucket. */
  const drawCatch = (sea: Fishing, still: boolean) => {
    const { up, boat: at } = sea;
    for (const [kind, o] of Object.entries(fishes)) o.visible = up?.kind === kind;
    drops.count = 0;
    if (!up) return;
    const o = fishes[up.kind];
    const t = sea.t - up.at;
    const rise = still ? 1 : clamp(t / 0.42);
    const fall = still ? 0 : clamp((t - (SHOW - 0.34)) / 0.34);
    const e = 1 - (1 - rise) ** 2;
    const top = 8.2;
    o.position.set(
      mix(mix(up.from.x, at.x + 1.4, e), at.x - 1.5, fall),
      mix(mix(LEVEL, top, e) + Math.sin(rise * Math.PI) * 1.4, 1, fall * fall),
      mix(mix(up.from.z, at.z + 1.5, e), at.z, fall),
    );
    o.rotation.set(0, still ? 0 : Math.sin(t * 5) * 0.35, still ? 0.12 : Math.sin(t * 24) * 0.16 * (1 - fall) + 0.12);
    o.scale.setScalar(mix(mix(0.9, 1.75, rise), 0.7, fall));
    if (still || t > 0.75) return;
    drops.count = DROPS;
    const u = t / 0.75;
    for (let i = 0; i < DROPS; i++) {
      const a = (i / DROPS) * Math.PI * 2;
      const far = (1.2 + (i % 3) * 0.7) * u * 2;
      tip.set(
        up.from.x + Math.cos(a) * far,
        LEVEL + Math.sin(u * Math.PI) * (2.4 + (i % 4) * 0.7),
        up.from.z + Math.sin(a) * far,
      );
      drops.setMatrixAt(i, m.compose(tip, q.identity(), size.setScalar(1.5 * (1 - u))));
    }
    drops.instanceMatrix.needsUpdate = true;
  };

  all.visible = false;
  for (const o of touch) o.updateMatrixWorld(true);

  const signs: Record<string, Vec3> = {
    claypot: [home[0] - 10.5, 12, home[2] + 1],
    shrine: [home[0] + 16, 13, home[2] - 2],
    lake: [-84, 0.5, 42],
    pansol: [PANSOL[0], 11, PANSOL[1]],
    makiling: [PEAK[0] + 4, 34, PEAK[2] + 46],
  };

  return {
    /** Puts all of it up, or takes it away. */
    show(on: boolean) {
      if (all.visible === on) return;
      all.visible = on;
      for (const { o } of says) o.visible = on;
    },
    all,
    /** What can be tapped. */
    touch,
    /** Where the sign of each place goes, and the bangka's. */
    signAt: (id: string): Vec3 | null =>
      id === "bangka" ? [boat.position.x, boat.position.y + 6.6, boat.position.z] : (signs[id] ?? null),
    /** How much further left Makiling is than the middle of the view, once you've sailed a long way past it. */
    follow(x: number, aboard: number) {
      const far = Math.max(0, x - PEAK[0] - 150) * 0.96 * aboard;
      // from down on the water it stands further back, so that you can see the top of it
      mountain.position.set(PEAK[0] + far, PEAK[1], mix(PEAK[2], -330, aboard));
      mountain.scale.setScalar(mix(1, 0.84, aboard));
      signs.makiling = [mountain.position.x + 4, mix(34, 40, aboard), mountain.position.z + 46];
    },
    light(p: Light) {
      agPaint.emissive.set(p.ag);
      boatPaint.emissive.set(p.cloud).multiplyScalar(p.star * 0.16);
      cloudPaint.emissive.set(p.cloud).multiplyScalar(p.cloudE);
      cloudPaint.color.set(p.cloud);
      for (const w of [steamPaint, foamPaint, dropPaint]) w.color.set(p.cloud);
      // the rings have to be found in the dark, so they stay lighter than the foam
      for (const r of rings) (r.material as MeshBasicMaterial).color.set(p.cloud).lerp(WHITE, 0.5);
    },
    /** Moves everything on to now. */
    tick(now: number, sea: Fishing | null, { still = false, paused = false }) {
      const dt = before && !paused ? clamp((now - before) / 1000, 0, 0.1) : 0;
      before = now;
      ticks += dt;
      drawSteam();
      if (!sea) return;
      drawCatch(sea, still);
      drawBoat(sea, still);
      drawLine(sea, still);
      drawSpots(sea, still);
    },
    dispose() {
      for (const o of [steam, foam, drops]) o.dispose();
      for (const { map } of says) map.dispose();
    },
  };
}
