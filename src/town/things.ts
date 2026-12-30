// Everything standing in the town. Each function draws at the builder's current origin, facing +z.
// `b` is the painted builder, `g` the glass one (its faces light up at night).
import * as THREE from "three";
import { rr, pick, rnd, type Build, type Maker, type Vec3 } from "./kit";

export const C = {
  red: "#e0382b",
  yellow: "#ffc22e",
  blue: "#2352c9",
  white: "#fbfaf4",
  chrome: "#c9d3d8",
  dark: "#22303a",
  trunk: "#8a6a4a",
  leaf: "#3f9a4b",
  leaf2: "#74b63c",
  glass: "#ffffff",
  dirt: "#c99a5e",
};

export function palm(b: Build, h = 8, lean = 1.6) {
  let x = 0;
  let y = 0;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const nx = lean * ((i + 1) / n) ** 1.6;
    const ny = (h * (i + 1)) / n;
    b.geo(
      new THREE.CylinderGeometry(0.2 - i * 0.02, 0.27 - i * 0.02, Math.hypot(nx - x, ny - y) + 0.1, 5),
      C.trunk,
      { p: [(x + nx) / 2, (y + ny) / 2, 0], r: [0, 0, -Math.atan2(nx - x, ny - y)] },
      0.12,
    );
    x = nx;
    y = ny;
  }
  const k = 8;
  const off = rr(0, 1);
  for (let i = 0; i < k; i++) {
    const a = off + (i / k) * Math.PI * 2;
    const L = rr(2.9, 3.7);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const w = 0.55;
    const col = i % 2 ? C.leaf : C.leaf2;
    const P = (t: number, up: number, side: number): Vec3 => [x + c * t * L - s * side, y + up, s * t * L + c * side];
    const o = P(0, 0.05, 0);
    const m = P(0.5, 0.75, 0);
    const l = P(0.45, 0.25, w);
    const r = P(0.45, 0.25, -w);
    const e = P(1, -0.75 - rr(0, 0.5), 0);
    b.tri(o, l, m, col, 0.12);
    b.tri(o, m, r, col, 0.12);
    b.tri(l, e, m, col, 0.12);
    b.tri(m, e, r, col, 0.12);
  }
  b.ball(0.32, "#6b8f2e", x + 0.25, y - 0.3, 0.2);
  b.ball(0.32, "#7aa035", x - 0.25, y - 0.32, 0.1);
}
export function tree(b: Build, s = 1) {
  b.cyl(0.2 * s, 0.32 * s, 2 * s, 5, C.trunk);
  const c = pick(["#3b8f4c", "#4da24a", "#2f7f4a", "#69ac3f"]);
  b.ball(1.7 * s, c, 0, 3 * s, 0, [1, 0.85, 1]);
  b.ball(1.15 * s, c, 1.1 * s, 2.5 * s, 0.4 * s);
  b.ball(1.1 * s, c, -1.05 * s, 2.6 * s, -0.2 * s);
}
export function bush(b: Build, s = 1) {
  b.ball(0.7 * s, pick(["#4da24a", "#74b63c", "#3b8f4c"]), 0, 0.35 * s, 0, [1.2, 0.8, 1]);
}
export function rock(b: Build, s = 1) {
  b.ball(s, pick(["#9aa39b", "#878f8b", "#aeb3a6"]), 0, s * 0.35, 0, [1.2, 0.75, 1]);
}

export function person(b: Build, shirt: string, pants: string, skin = "#c98f63", hair = "#1d1a1c") {
  b.box(0.34, 0.8, 0.3, pants, 0, 0, 0);
  b.box(0.52, 0.72, 0.34, shirt, 0, 0.78, 0);
  b.ball(0.26, skin, 0, 1.74, 0, [1, 1.1, 1], 1, 0.03);
  b.geo(new THREE.CylinderGeometry(0.2, 0.29, 0.24, 7), hair, { p: [0, 1.94, -0.03] });
}
/** Ace on his rock, as in the hero photo: grey long sleeve, black trousers, white shoes. */
export function ace(b: Build) {
  const skin = "#c98f63";
  const shirt = "#5d6b7a";
  const pant = "#23242b";
  const shoe = "#f6f5f0";
  b.box(0.95, 0.42, 0.7, pant, 0, 0, 0);
  b.geo(new THREE.CylinderGeometry(0.4, 0.5, 1.25, 7), shirt, {
    p: [0, 0.95, -0.05],
    r: [0.08, 0, 0],
    s: [1.1, 1, 0.75],
  });
  b.box(0.26, 0.3, 0.26, skin, 0, 1.5, 0);
  b.geo(new THREE.CylinderGeometry(0.4, 0.3, 0.72, 7), "#d9a077", { p: [0, 2.06, 0.05] }, 0.03);
  b.geo(new THREE.CylinderGeometry(0.33, 0.45, 0.34, 7), "#17151a", { p: [0, 2.53, -0.02] });
  b.geo(new THREE.BoxGeometry(0.62, 0.17, 0.16), "#17151a", { p: [0.06, 2.4, 0.38], r: [0, 0, 0.12] });
  b.box(0.8, 0.6, 0.3, "#17151a", 0, 1.9, -0.28);
  for (const s of [-1, 1]) {
    b.bar([s * 0.26, 0.25, 0.15], [s * 0.42, 0.42, 1.15], 0.36, pant);
    b.bar([s * 0.42, 0.45, 1.12], [s * 0.36, -0.95, 1.3], 0.3, pant);
    b.box(0.32, 0.24, 0.62, shoe, s * 0.36, -1.2, 1.42);
    b.bar([s * 0.5, 1.42, 0], [s * 0.72, 0.85, 0.35], 0.24, shirt);
    b.bar([s * 0.72, 0.85, 0.35], [s * 0.4, 0.58, 0.85], 0.2, shirt);
    b.ball(0.13, skin, s * 0.38, 0.56, 0.92, [1, 1, 1], 0, 0.03);
  }
}

type Arm = "up" | "chin";
/** What a mood changes. Everything left out stays as it is at rest. */
type Look = {
  /** How far the lid floats up, and how it leans. */
  lid?: number;
  tilt?: number;
  /** The whole pot, leaning over. */
  lean?: number;
  /** Stretched or squashed. */
  y?: number;
  w?: number;
  armL?: Arm;
  armR?: Arm;
  eyes?: "arc" | "shut" | "squeeze" | "cross";
  mouth?: "open" | "flat";
  /** Where the eyes are looking. */
  look?: [number, number];
  clay?: string;
  bubbles?: boolean;
  zzz?: boolean;
  steam?: boolean;
  rice?: boolean;
};
const MOODS = {
  idle: {},
  hello: { lid: 0.12, tilt: 0.12, armR: "up" },
  happy: { lid: 0.75, tilt: -0.3, armL: "up", armR: "up", eyes: "arc", mouth: "open" },
  think: { lid: 0.42, tilt: 0.16, look: [0.09, 0.12], bubbles: true, armR: "chin" },
  sleep: { tilt: 0.08, lean: 0.12, eyes: "shut", zzz: true, y: 0.9, w: 1.07 },
  down: { y: 1.34, w: 0.8, lid: 0.6, armL: "up", armR: "up", mouth: "open" },
  up: { y: 0.66, w: 1.24, eyes: "squeeze", mouth: "flat" },
  annoyed: { lid: 0.3, tilt: 0.24, eyes: "cross", mouth: "flat", steam: true, clay: "#d9542f" },
  fed: { rice: true, w: 1.13, eyes: "arc" },
} satisfies Record<string, Look>;
export type Mood = keyof typeof MOODS;

/**
 * Ag, redrawn: a little banga with a silver lid (Ag is silver). About 2.7 tall, standing at the origin.
 * Same square eyes as the pixel Ag; the handles are arms; the lid shows the mood.
 */
export function banga(b: Build, mood: Mood = "idle") {
  const M: Look = MOODS[mood];
  const clay = M.clay || "#e0834a";
  const deep = "#a9532c";
  const w = M.w || 1;
  const H = M.y || 1;
  const ink = "#1b1c22";
  const cream = "#ffe9c4";
  const silver = "#97a8b8";
  const keep = b.m.clone();
  if (M.lean) b.m.multiply(new THREE.Matrix4().makeRotationZ(M.lean));
  const Y = (y: number) => 0.22 + y * H;
  const seg = 10;
  for (const s of [-1, 1]) b.box(0.42, 0.3, 0.56, deep, s * 0.42 * w, 0, 0.1);
  const pts = [
    [0.6, 0],
    [1.02, 0.28],
    [1.28, 0.78],
    [1.26, 1.24],
    [1.0, 1.66],
    [0.76, 1.86],
    [0.74, 1.98],
    [0.98, 2.14],
    [0.92, 2.24],
    [0.66, 2.1],
  ].map(([r, y]) => new THREE.Vector2(r * w, y * H));
  b.geo(new THREE.LatheGeometry(pts, seg, Math.PI / seg), clay, { p: [0, 0.22, 0] }, 0.1);
  b.geo(new THREE.CylinderGeometry(0.72 * w, 0.72 * w, 0.06, seg), "#4d2616", { p: [0, Y(2.08), 0] });
  // jeepney triangles round the belly
  for (let i = 0; i < seg * 2; i++) {
    const a = (i / (seg * 2)) * Math.PI * 2;
    const d = 0.155;
    const r0 = 1.11 * w;
    const r1 = 1.26 * w;
    const P = (t: number, r: number, y: number): Vec3 => [Math.sin(t) * r, Y(y), Math.cos(t) * r];
    b.tri(P(a - d, r0 + 0.07, 0.4), P(a + d, r0 + 0.07, 0.4), P(a, r1 + 0.03, 0.72), [cream, "#ffc22e"][i % 2], 0.03);
  }
  // face
  const z = 1.24 * w;
  const ey = 1.12;
  const L = M.look || [0, 0];
  for (const s of [-1, 1]) {
    const x = s * 0.43 * w;
    const y = Y(ey);
    const a: Vec3 = [x - 0.2, y - 0.02, z];
    const c: Vec3 = [x, y + 0.17, z + 0.04];
    const e: Vec3 = [x + 0.2, y - 0.02, z];
    if (M.eyes === "arc") {
      b.bar(a, c, 0.11, ink);
      b.bar(c, e, 0.11, ink);
    } else if (M.eyes === "shut") b.box(0.42, 0.09, 0.14, ink, x, y, z - 0.03);
    else if (M.eyes === "squeeze") {
      b.bar([x - s * 0.17, y + 0.13, z + 0.02], [x + s * -0.0 + s * 0.14, y, z + 0.02], 0.1, ink);
      b.bar([x + s * 0.14 - s * 0.28, y - 0.13, z + 0.02], [x + s * 0.14 - s * 0.02, y, z + 0.02], 0.1, ink);
    } else {
      b.box(0.36, 0.4 * Math.min(1.15, H), 0.16, ink, x + L[0], y - 0.16 + L[1], z - 0.04);
      b.box(0.13, 0.13, 0.06, "#ffffff", x + L[0] - 0.07, y + 0.06 + L[1], z + 0.05);
      if (M.eyes === "cross") b.bar([x - s * 0.26, y + 0.2, z + 0.1], [x + s * 0.24, y + 0.4, z + 0.04], 0.11, ink);
    }
    b.box(0.22, 0.12, 0.06, "#f2a08a", s * 0.83 * w, Y(0.86), z * 0.8, [0, s * 0.62, 0]);
  }
  if (M.mouth === "open")
    b.geo(new THREE.CylinderGeometry(0.17, 0.12, 0.1, 6), "#5a1f1a", {
      p: [0, Y(0.82), z + 0.01],
      r: [Math.PI / 2, 0, 0],
    });
  else if (M.mouth === "flat") b.box(0.34, 0.08, 0.1, ink, 0, Y(0.8), z - 0.03);
  else {
    b.bar([-0.14, Y(0.87), z], [0, Y(0.87) - 0.09, z + 0.03], 0.08, ink);
    b.bar([0, Y(0.87) - 0.09, z + 0.03], [0.14, Y(0.87), z], 0.08, ink);
  }
  // the handles
  for (const s of [-1, 1]) {
    const k = s < 0 ? M.armL : M.armR;
    const a: Vec3 = [s * 1.18 * w, Y(1.3), 0];
    // the elbow and the hand: on the hip, unless the mood puts them somewhere
    let B: Vec3 = [s * 1.6 * w, Y(1.02), 0.05];
    let D: Vec3 = [s * 1.26 * w, Y(0.6), 0.12];
    if (k === "up") {
      B = [s * 1.62 * w, Y(1.62), 0.1];
      D = [s * 1.72 * w, Y(2.12), 0.15];
    } else if (k === "chin") {
      B = [s * 1.45 * w, Y(0.82), 0.75];
      D = [s * 0.36 * w, Y(0.62), z + 0.2];
    }
    b.bar(a, B, 0.25, deep);
    b.bar(B, D, 0.23, deep);
    b.ball(0.18, deep, ...D, [1, 1, 1], 0, 0.05);
  }
  // the silver lid, or a heap of rice
  if (M.rice) {
    b.geo(new THREE.ConeGeometry(0.86 * w, 0.62, 9), "#fffdf4", { p: [0, Y(2.12) + 0.28, 0] }, 0.05);
    for (const [x, y, q] of [
      [0.3, 0.3, 0.35],
      [-0.25, 0.42, 0.25],
      [0.02, 0.62, 0],
    ])
      b.ball(0.13, "#ffffff", x, Y(2.12) + y, q);
    b.bar([0.5, Y(2.2), 0.1], [1.05, Y(2.2) + 0.95, -0.1], 0.11, silver);
    b.geo(new THREE.CylinderGeometry(0.75, 0.75, 0.09, 9), silver, { p: [-1.75, 0.62, 0.35], r: [0, 0, 1.15] });
    b.ball(0.15, "#aab6c0", -1.92, 0.7, 0.35);
  } else {
    const ly = Y(2.2) + 0.09 + (M.lid || 0);
    const t = M.tilt || 0;
    b.geo(
      new THREE.CylinderGeometry(0.6 * w, 0.95 * w, 0.24, 9),
      silver,
      { p: [t * -0.4, ly + 0.12, 0], r: [0, 0, t] },
      0.09,
    );
    b.geo(
      new THREE.CylinderGeometry(0.1, 0.62 * w, 0.17, 9),
      "#b9c7d3",
      { p: [t * -0.62, ly + 0.32, 0], r: [0, 0, t] },
      0.07,
    );
    b.ball(0.2, "#ffc22e", t * -0.85, ly + 0.5, 0, [1, 1, 1], 0, 0.1);
  }
  b.m = keep;
  if (M.bubbles)
    for (const [x, y, r] of [
      [0.75, 3.0, 0.15],
      [1.1, 3.38, 0.2],
      [1.55, 3.85, 0.29],
    ])
      b.ball(r, "#ffffff", x, y, 0.1, [1, 1, 1], 0, 0.06);
  if (M.steam)
    for (const s of [-1, 1])
      for (const [x, y, r] of [
        [1.12, 2.62, 0.2],
        [1.45, 2.92, 0.26],
        [1.86, 3.15, 0.2],
      ])
        b.ball(r, "#ffffff", s * x, y, 0, [1.2, 0.9, 1], 0, 0.05);
  if (M.zzz)
    for (const [x, y, k] of [
      [0.95, 2.75, 0.32],
      [1.42, 3.25, 0.46],
    ]) {
      b.bar([x, y + k, 0.2], [x + k, y + k, 0.2], 0.1, "#ffffff");
      b.bar([x + k, y + k, 0.2], [x, y, 0.2], 0.1, "#ffffff");
      b.bar([x, y, 0.2], [x + k, y, 0.2], 0.1, "#ffffff");
    }
}

/** Where the jeepney's wheels go: x and z. */
export const WHEELS: [number, number][] = [
  [-2, 1],
  [-2, -1],
  [2.15, 1],
  [2.15, -1],
];
/** One wheel, centred on its axle. */
export function wheel(b: Build) {
  b.geo(new THREE.CylinderGeometry(0.58, 0.58, 0.42, 10), "#23272b", { r: [Math.PI / 2, 0, 0] }, 0.1);
  b.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.46, 6), C.chrome, { r: [Math.PI / 2, 0, 0] });
  b.box(0.5, 0.1, 0.48, "#8a979e", 0, -0.05, 0);
}
/** A web page as a board: w × h, standing at the origin. */
export function web(b: Build, w: number, h: number, bar: string, pic: string, red = false) {
  b.box(w, h, 0.3, "#fffdf6");
  b.box(w, 0.62, 0.38, bar, 0, h - 0.62, 0);
  for (let i = 0; i < 3; i++)
    b.box(0.2, 0.2, 0.44, ["#ffffff", C.yellow, "#ffffff"][i], -w / 2 + 0.4 + i * 0.36, h - 0.42, 0);
  b.box(w - 0.8, h * 0.36, 0.38, pic, 0, h * 0.44, 0);
  b.box(w * 0.55, 0.24, 0.38, "#7f929b", -w * 0.12, h * 0.31, 0);
  b.box(w * 0.4, 0.2, 0.38, "#b6c3c8", -w * 0.195, h * 0.22, 0);
  b.box(w * 0.3, 0.42, 0.4, red ? C.red : C.yellow, -w * 0.24, h * 0.07, 0);
}
export function jeepney(b: Build, g: Build, wheels = true) {
  b.box(6.3, 0.3, 2, "#2b3238", 0, 0.5, 0);
  b.box(4.3, 1.05, 2.2, C.red, -1, 0.75, 0);
  b.box(4.34, 0.16, 2.26, C.yellow, -1, 1.68, 0);
  b.box(4.34, 0.12, 2.26, C.blue, -1, 0.78, 0);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = -2.85 + i * 0.6;
      const z = s * 1.13;
      const c = [C.yellow, C.white, C.blue][i % 3];
      const A: Vec3 = [x, 0.98, z];
      const B: Vec3 = [x + 0.52, 0.98, z];
      const D: Vec3 = [x + 0.26, 1.56, z];
      if (s > 0) b.tri(A, B, D, c, 0.02);
      else b.tri(B, A, D, c, 0.02);
    }
  for (const s of [-1, 1])
    for (const x of [-3.05, -2.05, -1.05, -0.05, 0.95]) b.box(0.13, 1.05, 0.13, C.chrome, x, 1.8, s * 1.02);
  (
    [
      [-2.55, "#3a9bd6"],
      [-1.55, "#ffffff"],
      [-0.55, "#f08a2c"],
      [0.45, "#57b36a"],
    ] as const
  ).forEach(([x, c], i) => {
    b.box(0.5, 0.75, 0.4, c, x, 1.5, i % 2 ? 0.5 : -0.4);
    b.ball(0.25, "#c98f63", x, 2.42, i % 2 ? 0.5 : -0.4, [1, 1.1, 1], 0, 0.03);
    b.box(0.42, 0.16, 0.42, "#1d1a1c", x, 2.55, i % 2 ? 0.48 : -0.42);
  });
  b.box(4.7, 0.2, 2.45, C.yellow, -0.95, 2.84, 0);
  b.box(4.74, 0.1, 2.5, C.red, -0.95, 2.8, 0);
  b.geo(new THREE.BoxGeometry(0.9, 0.1, 2.3), C.red, { p: [1.7, 2.82, 0], r: [0, 0, -0.28] });
  g.geo(new THREE.BoxGeometry(0.08, 1, 1.9), C.glass, { p: [1.28, 2.25, 0], r: [0, 0, 0.18] });
  // hood, grille, lights
  b.geo(new THREE.CylinderGeometry(0.82, 1.12, 0.95, 4, 1), C.chrome, {
    p: [2.2, 1.22, 0],
    r: [0, Math.PI / 4, 0],
    s: [1.05, 1, 1.05],
  });
  b.box(0.1, 0.6, 1.1, "#39444b", 3, 0.85, 0);
  for (let i = 0; i < 4; i++) b.box(0.06, 0.56, 0.08, C.white, 3.06, 0.87, -0.4 + i * 0.27);
  b.box(0.3, 0.24, 2.3, C.chrome, 3.15, 0.45, 0);
  b.geo(new THREE.ConeGeometry(0.14, 0.55, 4), C.chrome, { p: [2.6, 1.95, 0] });
  for (const s of [-1, 1]) {
    g.geo(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 8), C.glass, { p: [3.02, 1.2, s * 0.78], r: [0, 0, Math.PI / 2] });
    b.box(1.25, 0.16, 0.5, C.blue, 2.15, 1.05, s * 1.02);
  }
  if (wheels)
    for (const x of [-2, 2.15])
      for (const s of [-1, 1]) {
        b.geo(
          new THREE.CylinderGeometry(0.58, 0.58, 0.42, 10),
          "#23272b",
          { p: [x, 0.58, s * 1], r: [Math.PI / 2, 0, 0] },
          0.1,
        );
        b.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.46, 6), C.chrome, {
          p: [x, 0.58, s * 1],
          r: [Math.PI / 2, 0, 0],
        });
      }
  for (const s of [-1, 1]) b.box(3.4, 0.08, 0.08, C.chrome, -1.3, 3.3, s * 1);
  for (const x of [-2.95, -1.3, 0.35]) for (const s of [-1, 1]) b.box(0.08, 0.32, 0.08, C.chrome, x, 3.02, s * 1);
  b.box(1, 0.55, 1.1, "#c98a4a", -2.35, 3.04, 0);
  b.box(0.8, 0.4, 0.8, "#3a9bd6", -2.3, 3.59, 0.05, [0, 0.3, 0]);
}

export function house(b: Build, g: Build) {
  const w = rr(4, 6.5);
  const h = rr(2.5, 3.6);
  const d = rr(4, 5.5);
  const wall = pick(["#f3e3c0", "#f1c9a8", "#cfe0d8", "#e9e6dc", "#f0b48c", "#bcd6e4"]);
  const roof = pick(["#b9472f", "#3f7f86", "#8a959b", "#c7683a", "#4b6fa8", "#a83c3c"]);
  b.box(w, h, d, wall);
  b.gable(w + 1, rr(1.3, 2.1), d + 1.1, roof, 0, h, 0, wall);
  b.box(0.9, 1.7, 0.12, "#7a5334", -w * 0.22, 0, d / 2 + 0.02);
  g.box(1.1, 0.9, 0.12, C.glass, w * 0.2, 1.2, d / 2 + 0.02);
  if (rnd() > 0.5) g.box(0.12, 0.9, 1.1, C.glass, w / 2 + 0.02, 1.2, 0);
  if (rnd() > 0.6) b.cyl(0.45, 0.45, 1.1, 7, "#3b8fd0", w * 0.3, h + 0.7, -d * 0.15);
}

/** What stands at each stop. */
export const LOTS: Record<string, Maker> = {
  // Home: the plaza. The banga, the Rizal monument, and the house he was born in.
  home(b, g) {
    const stone = "#e8e0cf";
    b.geo(new THREE.CylinderGeometry(7, 7.2, 0.35, 10), "#dccfb4", { p: [-8, 0.12, 1] });
    b.box(26, 0.3, 11.5, "#dcd3c0", 6, 0, 0.6);
    // the banga
    b.geo(new THREE.CylinderGeometry(3.3, 3.8, 0.7, 10), stone, { p: [-8, 0.6, 1] });
    b.geo(new THREE.CylinderGeometry(2.5, 2.9, 0.6, 10), stone, { p: [-8, 1.2, 1] });
    const pot = [
      [1.5, 0],
      [2.9, 0.9],
      [3.75, 2.3],
      [3.85, 3.5],
      [3.2, 4.9],
      [2.1, 5.9],
      [1.75, 6.5],
      [2.05, 7.1],
      [2.65, 7.5],
      [2.45, 7.75],
      [1.7, 7.3],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    b.geo(new THREE.LatheGeometry(pot, 11), "#c26a3a", { p: [-8, 1.45, 1] }, 0.12);
    b.geo(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 11), "#5a2e1c", { p: [-8, 8.8, 1] });
    for (const [y, r] of [
      [2.55, 3.8],
      [4.15, 3.68],
    ])
      for (let i = 0; i < 22; i++) {
        const t = (i / 22) * Math.PI * 2;
        b.geo(
          new THREE.BoxGeometry(0.62, 0.3, 0.16),
          i % 2 ? "#8f4526" : "#e39a5f",
          { p: [-8 + Math.sin(t) * r, 1.45 + y, 1 + Math.cos(t) * r], r: [0, t, 0] },
          0.04,
        );
      }
    // the monument
    for (let i = 0; i < 4; i++)
      b.box(6 - i * 0.9, 0.42, 5 - i * 0.8, i % 2 ? "#d9d0bd" : stone, 1.6, 0.25 + i * 0.42, 0.6);
    b.box(2, 3.4, 1.8, "#f4eee0", 1.6, 1.9, 0.6);
    b.box(2.4, 0.35, 2.2, stone, 1.6, 5.2, 0.6);
    b.box(1.2, 0.8, 0.1, "#7a5b34", 1.6, 3.2, 1.52);
    b.at(
      1.6,
      5.55,
      0.6,
      0.1,
      () => {
        const z = "#9a7648";
        const y = "#b89058";
        for (const s of [-1, 1]) {
          b.box(0.36, 1.5, 0.42, z, s * 0.24, 0, 0);
          b.box(0.42, 0.2, 0.7, z, s * 0.25, 0, 0.12);
        }
        b.geo(new THREE.CylinderGeometry(0.52, 0.78, 2, 7), y, { p: [0, 2, -0.02], s: [1, 1, 0.72] });
        b.geo(new THREE.CylinderGeometry(0.4, 0.56, 0.6, 7), y, { p: [0, 3.2, 0], s: [1.15, 1, 0.75] });
        b.tri([-0.24, 3.45, 0.42], [0, 2.6, 0.5], [0.24, 3.45, 0.42], "#c9b48e", 0.02);
        b.box(0.3, 0.25, 0.3, z, 0, 3.45, 0);
        b.ball(0.4, y, 0, 4.02, 0, [0.95, 1.15, 0.95], 1, 0.05);
        b.geo(new THREE.CylinderGeometry(0.32, 0.44, 0.3, 7), z, { p: [0.03, 4.38, -0.04] });
        b.bar([-0.6, 3.3, 0], [-0.82, 2.2, 0.1], 0.3, y);
        b.bar([0.6, 3.3, 0], [0.86, 2.45, 0.2], 0.3, y);
        b.bar([0.86, 2.45, 0.2], [0.4, 2.55, 0.72], 0.24, y);
        b.box(0.62, 0.8, 0.2, "#e8dcc0", 0.32, 2.35, 0.78, [0, 0.1, 0.1]);
      },
      1.12,
    );
    // the house
    const H = 13.4;
    const hz = -2.4;
    const green = "#8fc7a0";
    b.box(12, 3.4, 6.6, "#f3ecdc", H, 0.3, hz);
    b.box(12.9, 3.6, 7.4, green, H, 3.7, hz);
    b.box(13.1, 0.24, 7.6, "#6b4327", H, 3.6, hz);
    b.box(13.1, 0.22, 7.6, "#6b4327", H, 7.2, hz);
    b.hip(14.8, 3.3, 9.2, "#b5432c", H, 7.4, hz);
    for (let i = 0; i < 5; i++) {
      const x = H - 4.9 + i * 2.45;
      g.box(1.75, 1.8, 0.12, C.glass, x, 4.9, hz + 3.74);
      for (const k of [-0.45, 0, 0.45]) b.box(0.07, 1.8, 0.1, "#fdfaf0", x + k, 4.9, hz + 3.82);
      b.box(1.75, 0.07, 0.1, "#fdfaf0", x, 5.8, hz + 3.82);
      b.box(1.9, 0.6, 0.14, "#6b4327", x, 4.2, hz + 3.76);
      if (i !== 2) {
        g.box(1.2, 1.5, 0.12, C.glass, x, 1.3, hz + 3.34);
        b.box(1.4, 0.14, 0.2, "#6b4327", x, 1.1, hz + 3.36);
      }
    }
    b.box(1.9, 2.6, 0.18, "#6b4327", H, 0.3, hz + 3.34);
    b.at(-3.2, 0.3, 4.6, -0.4, () => person(b, "#3a9bd6", "#33415a"));
    b.at(-2.3, 0.3, 4.9, -0.2, () => person(b, C.red, "#4a4f63"));
    b.at(6, 0.3, 4.3, 0.5, () => person(b, C.yellow, "#33415a"));
  },
  // The admissions portal and the student system: one school.
  school(b, g) {
    const wall = "#f6e6bd";
    const trim = "#ffffff";
    const navy = "#234a9a";
    b.box(20, 0.35, 11, "#dcd3c0", 0, 0, 0.5);
    b.box(18, 7, 6, wall, 0, 0.3, -1);
    b.box(18.3, 0.3, 6.3, trim, 0, 3.7, -1);
    b.hip(19.6, 2.7, 7.6, navy, 0, 7.3, -1);
    for (let f = 0; f < 2; f++)
      for (let i = 0; i < 6; i++) {
        const x = [-7.5, -5.4, -3.3, 3.3, 5.4, 7.5][i];
        g.box(1.35, 1.5, 0.14, C.glass, x, 1.5 + f * 3.4, 2.04);
        b.box(1.6, 0.18, 0.3, trim, x, 1.3 + f * 3.4, 2.08);
      }
    b.box(4, 8.1, 1.4, "#fff3d2", 0, 0.3, 2.3);
    b.gable(4.8, 1.7, 2, navy, 0, 8.4, 2.3, "#fff3d2");
    b.geo(new THREE.CylinderGeometry(0.95, 0.95, 0.2, 10), C.yellow, { p: [0, 6.7, 3.05], r: [Math.PI / 2, 0, 0] });
    b.geo(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 5), navy, { p: [0, 6.7, 3.07], r: [Math.PI / 2, 0, 0] });
    b.box(1.8, 2.7, 0.14, "#7a4b2c", 0, 0.35, 3.05);
    g.box(2.4, 1, 0.14, C.glass, 0, 4, 3.04);
    b.box(3.4, 0.2, 1.6, "#cfc4ac", 0, 0.35, 3.8);
    b.cyl(0.09, 0.11, 10, 6, C.chrome, 7.8, 0.3, 4.6);
    b.box(2.1, 1.25, 0.06, C.yellow, 6.7, 8.8, 4.6);
    b.box(2.1, 0.42, 0.08, navy, 6.7, 9.2, 4.6);
    for (const [x, z, s] of [
      [-3.6, 5, 0],
      [-2.5, 5.4, 0.4],
      [-4.7, 5.5, -0.3],
      [3.2, 5.2, 0.2],
    ])
      b.at(x, 0.05, z, s, () => {
        person(b, "#ffffff", navy);
        b.box(0.4, 0.5, 0.2, pick([C.red, C.yellow, "#3a9bd6"]), 0, 0.88, -0.28);
      });
  },
  // HAPI: the uniform shop.
  store(b, g) {
    const wall = "#2f9c95";
    b.box(14, 0.3, 10, "#dcd3c0", 0, 0, 0.5);
    b.box(11, 5.4, 6.5, wall, 0, 0.3, -1);
    b.box(11.5, 0.7, 7, "#f7f3e6", 0, 5.6, -1);
    g.box(6.2, 2.7, 0.14, C.glass, -1.8, 0.9, 2.3);
    b.box(1.7, 3, 0.16, "#f7f3e6", 3.6, 0.3, 2.3);
    g.box(1.2, 1.6, 0.2, C.glass, 3.6, 1.3, 2.32);
    for (let i = 0; i < 10; i++) {
      const x = -5.5 + i * 1.1;
      const c = i % 2 ? C.white : C.red;
      b.quad([x, 3.85, 4.4], [x + 1.1, 3.85, 4.4], [x + 1.1, 4.9, 2.3], [x, 4.9, 2.3], c);
      b.tri([x, 3.85, 4.4], [x + 0.55, 3.4, 4.4], [x + 1.1, 3.85, 4.4], c);
    }
    const shirt = (x: number, y: number, z: number, s: number, c: string, c2: string) =>
      b.at(
        x,
        y,
        z,
        0,
        () => {
          b.box(1.2, 1.5, 0.5, c);
          b.geo(new THREE.BoxGeometry(0.75, 0.55, 0.46), c, { p: [0.82, 1.18, 0], r: [0, 0, -0.55] });
          b.geo(new THREE.BoxGeometry(0.75, 0.55, 0.46), c, { p: [-0.82, 1.18, 0], r: [0, 0, 0.55] });
          b.tri([-0.28, 1.5, 0.27], [0, 1.05, 0.27], [0.28, 1.5, 0.27], c2, 0.02);
          b.box(0.32, 0.36, 0.06, c2, 0.3, 0.75, 0.26);
        },
        s,
      );
    shirt(0, 6.3, -0.8, 2.3, C.white, "#234a9a");
    shirt(-3.6, 1.2, 2.6, 0.95, "#ffffff", C.red);
    shirt(-1.8, 1.2, 2.6, 0.95, C.yellow, C.blue);
    shirt(0, 1.2, 2.6, 0.95, "#5cb3e6", C.white);
    b.at(4.9, 0.05, 5, -0.5, () => person(b, "#f08a2c", "#4a4f63"));
    b.box(0.9, 0.8, 0.7, "#c98a4a", 5.9, 0.3, 4.4);
    b.box(0.7, 0.6, 0.6, "#d79d5c", 5.8, 1.1, 4.4, [0, 0.3, 0]);
  },
  // Recruitment automation: papers in on a belt, sorted.
  hiring(b, g) {
    const wall = "#f08f5e";
    b.box(17, 0.3, 10, "#dcd3c0", 0.5, 0, 0.5);
    b.box(8.5, 6.6, 6, wall, -3, 0.3, -1);
    b.box(9, 0.6, 6.5, "#fff3e2", -3, 6.8, -1);
    for (const x of [-5.6, -3, -0.4]) {
      g.box(1.6, 1.3, 0.14, C.glass, x, 4.5, 2.05);
    }
    g.box(1.6, 1.3, 0.14, C.glass, -5.6, 1.6, 2.05);
    b.box(1.7, 2.8, 0.16, "#274b61", -3, 0.3, 2.05);
    // clipboard on the roof
    b.at(-3, 7.4, -0.6, 0.1, () => {
      b.box(3.3, 4.2, 0.35, "#b9763c");
      b.box(2.8, 3.5, 0.1, C.white, 0, 0.25, 0.22);
      b.box(1.3, 0.5, 0.4, C.chrome, 0, 3.85, 0.1);
      b.bar([-0.8, 1.9, 0.34], [-0.2, 1.2, 0.34], 0.34, "#2f9c55");
      b.bar([-0.2, 1.2, 0.34], [0.95, 2.8, 0.34], 0.34, "#2f9c55");
    });
    // belt
    b.box(8.4, 0.35, 1.7, "#39444b", 5, 1.6, 1.2);
    b.box(8.6, 0.16, 0.18, C.yellow, 5, 1.95, 2.05);
    b.box(8.6, 0.16, 0.18, C.yellow, 5, 1.95, 0.35);
    for (const x of [2, 5, 8.4]) for (const z of [0.6, 1.8]) b.box(0.25, 1.6, 0.25, C.chrome, x, 0.1, z);
    b.box(1.9, 2.3, 0.2, "#274b61", 1.3, 1.6, 1.2, [0, Math.PI / 2, 0]);
    for (const [x, c] of [
      [2.6, 0.1],
      [4.5, -0.15],
      [6.5, 0.2],
      [8.3, 0],
    ]) {
      b.box(1.05, 0.1, 1.25, C.white, x, 2, 1.2, [0, c, 0]);
      b.box(0.36, 0.05, 0.4, "#3a9bd6", x - 0.2, 2.1, 1, [0, c, 0]);
      b.box(0.75, 0.04, 0.12, "#9aa6ad", x, 2.1, 1.5, [0, c, 0]);
    }
    (
      [
        ["#2f9c55", 7.2],
        [C.yellow, 9.1],
      ] as const
    ).forEach(([c, x]) => {
      b.box(1.5, 1.2, 1.3, c, x, 0.3, 3.6);
      b.box(0.9, 0.7, 0.08, C.white, x, 1.2, 3.5, [-0.15, 0, 0.1]);
    });
    b.at(4.4, 0.05, 4, 0.6, () => person(b, "#ffffff", "#274b61"));
  },
  // Marginalia: a study house under an open book.
  study(b, g) {
    b.box(15, 0.3, 10.5, "#dcd3c0", 0, 0, 0.5);
    b.box(9.5, 4.8, 6, "#fbf4df", 0, 0.3, -0.8);
    g.box(2.4, 2.2, 0.14, C.glass, -2.6, 1.5, 2.24);
    g.box(2.4, 2.2, 0.14, C.glass, 2.6, 1.5, 2.24);
    for (const x of [-2.6, 2.6]) {
      b.box(0.14, 2.2, 0.2, "#ffffff", x, 1.5, 2.26);
      b.box(2.7, 0.2, 0.4, "#1f49c7", x, 1.25, 2.3);
    }
    b.box(1.5, 2.9, 0.16, "#1f49c7", 0, 0.3, 2.26);
    b.ball(0.1, C.yellow, 0.5, 1.7, 2.4);
    // the book: spine up, covers as the roof
    const a = 0.56;
    const L = 7.6;
    for (const s of [-1, 1]) {
      const c = Math.cos(a);
      const k = Math.sin(a);
      const cx = s * (L / 2) * c;
      const cy = 9 - (L / 2) * k;
      b.geo(new THREE.BoxGeometry(L, 0.32, 8.6), "#1f49c7", { p: [cx, cy, -0.6], r: [0, 0, -s * a] });
      b.geo(
        new THREE.BoxGeometry(L - 0.5, 0.75, 8),
        "#fffdf4",
        { p: [cx - s * 0.32 * k, cy - 0.52 * c, -0.6], r: [0, 0, -s * a] },
        0.02,
      );
      for (let i = 0; i < 3; i++)
        b.geo(
          new THREE.BoxGeometry(L - 0.55, 0.05, 8.06),
          "#cfc7ad",
          { p: [cx - s * (0.2 + i * 0.13) * k, cy - (0.32 + i * 0.2) * c, -0.6], r: [0, 0, -s * a] },
          0.02,
        );
      b.geo(new THREE.BoxGeometry(3.6, 0.06, 0.5), "#ffffff", {
        p: [cx + s * 0.2 * k, cy + 0.18 * c, 1.4],
        r: [0, 0, -s * a],
      });
      b.geo(new THREE.BoxGeometry(2.4, 0.06, 0.5), "#ffffff", {
        p: [cx + s * 0.2 * k, cy + 0.18 * c, 0.2],
        r: [0, 0, -s * a],
      });
    }
    b.geo(new THREE.CylinderGeometry(0.34, 0.34, 8.7, 6), "#17389e", { p: [0, 9.05, -0.6], r: [Math.PI / 2, 0, 0] });
    b.box(0.5, 2, 0.08, C.red, 0, 6.7, 3.85);
    b.tri([-0.25, 6.7, 3.88], [0, 7.05, 3.9], [0.25, 6.7, 3.88], "#fffdf4");
    // pencil
    b.at(6.6, 0.3, 2.6, 0, () => {
      b.cyl(0.5, 0.5, 0.8, 6, "#ec8f9b");
      b.cyl(0.54, 0.54, 0.45, 6, C.chrome, 0, 0.8);
      b.cyl(0.5, 0.5, 5.4, 6, C.yellow, 0, 1.25);
      b.cyl(0.16, 0.5, 1, 6, "#e8c48f", 0, 6.65);
      b.cyl(0, 0.16, 0.35, 6, "#22303a", 0, 7.65);
    });
    b.box(1.5, 0.28, 1.1, C.red, -6, 0.3, 3.2, [0, 0.3, 0]);
    b.box(1.4, 0.26, 1, C.white, -6, 0.58, 3.2, [0, 0.1, 0]);
    b.box(1.45, 0.3, 1.05, "#2f9c95", -5.95, 0.84, 3.2, [0, -0.25, 0]);
    b.at(-4.4, 0.05, 4.7, 0.3, () => person(b, C.yellow, "#33415a"));
  },
  // The meal assistant: a carinderia with a bowl of sinigang on top.
  carinderia(b, g) {
    b.box(14, 0.3, 10, "#dcd3c0", 0, 0, 0.5);
    b.box(10, 4.6, 0.4, "#f7d774", 0, 0.3, -3.6);
    b.box(0.4, 4.6, 5, "#f2c95a", -4.9, 0.3, -1.2);
    b.box(0.4, 4.6, 5, "#f2c95a", 4.9, 0.3, -1.2);
    for (const x of [-4.9, 4.9]) b.box(0.35, 4.4, 0.35, "#8a5a36", x, 0.3, 3);
    b.geo(new THREE.BoxGeometry(11.4, 0.3, 8.4), "#3f8f5a", { p: [0, 5.05, -0.4], r: [0.1, 0, 0] });
    for (let i = 0; i < 11; i++)
      b.geo(new THREE.BoxGeometry(0.14, 0.12, 8.4), "#2f7547", { p: [-5.2 + i * 1.04, 5.26, -0.4], r: [0.1, 0, 0] });
    g.box(6, 1.6, 0.12, C.glass, 0, 2.4, -3.36);
    b.box(8.6, 1.5, 1.2, "#c4552f", 0, 0.3, 1.2);
    b.box(9, 0.2, 1.6, "#f7f3e6", 0, 1.8, 1.2);
    (
      [
        [-3.2, "#c23b22"],
        [-1.1, "#e2a62d"],
        [1, "#6a8f2e"],
        [3.1, "#8c5426"],
      ] as const
    ).forEach(([x, c]) => {
      b.cyl(0.8, 0.65, 0.75, 9, C.chrome, x, 2, 1.2);
      b.cyl(0.68, 0.68, 0.12, 9, c, x, 2.7, 1.2);
      b.box(0.35, 0.12, 0.2, C.dark, x + 0.9, 2.45, 1.2);
      b.box(0.35, 0.12, 0.2, C.dark, x - 0.9, 2.45, 1.2);
    });
    b.at(-1.9, 0.3, -0.5, 0, () => person(b, "#ffffff", "#c4552f"));
    for (const x of [-3.4, -1.1, 1.2, 3.5]) {
      b.cyl(0.45, 0.45, 0.16, 7, C.blue, x, 1, 3.6);
      b.cyl(0.08, 0.3, 0.8, 5, C.chrome, x, 0.25, 3.6);
    }
    b.at(1.2, 1.1, 3.6, Math.PI, () => {
      b.box(0.52, 0.78, 0.34, C.red);
      b.ball(0.27, "#c98f63", 0, 1.02, 0, [1, 1.1, 1], 1, 0.03);
      b.cyl(0.2, 0.3, 0.24, 7, "#1d1a1c", 0, 1.12, -0.03);
    });
    // the bowl
    b.at(0, 5.5, -0.6, 0.2, () => {
      b.cyl(1.3, 1.5, 0.5, 10, "#f7f3e6");
      b.cyl(3.2, 1.35, 2, 10, "#f7f3e6", 0, 0.4);
      b.cyl(3.24, 3.05, 0.4, 10, C.blue, 0, 1.75);
      b.cyl(2.9, 2.9, 0.2, 10, "#d98b34", 0, 2.2);
      for (const [x, z, c, s] of [
        [-1.2, 0.9, "#4c9a3c", 0.6],
        [0.9, 1.1, "#e5573f", 0.62],
        [1.3, -0.7, "#f3dcc0", 0.75],
        [-0.6, -0.9, "#e9c9a4", 0.8],
        [0, 0.3, "#5fae45", 0.55],
        [-1.8, -0.3, "#e5573f", 0.45],
      ] as const)
        b.ball(s, c, x, 2.5, z, [1.1, 0.8, 1]);
      b.bar([1.7, 2.4, 0.2], [4.2, 5.2, -0.4], 0.26, C.chrome);
    });
  },
  // The Fathom MCP server: a relay mast.
  tower(b, g) {
    b.box(13, 0.3, 10, "#c7cbbd", 0, 0, 0.5);
    b.box(5.2, 3.6, 4.6, "#dfe5e6", -3, 0.3, -0.6);
    b.box(5.7, 0.4, 5.1, "#37606f", -3, 3.9, -0.6);
    b.box(1.2, 2.3, 0.14, "#37606f", -4, 0.3, 1.74);
    g.box(1.8, 1.2, 0.14, C.glass, -2, 1.5, 1.74);
    b.box(1.3, 1, 1, "#9fb0b5", -1, 4.3, -1);
    const H = 17;
    const r = (y: number) => 1.9 - 1.5 * (y / H);
    const red = C.red;
    const wh = C.white;
    const cs = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
    const X = 3;
    const Z = -1;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const y0 = (i * H) / n;
      const y1 = ((i + 1) * H) / n;
      const c = i % 2 ? wh : red;
      cs.forEach(([a, d], k) => {
        const [e, f] = cs[(k + 1) % 4];
        const P = (p: number, q: number, y: number): Vec3 => [X + p * r(y), 0.3 + y, Z + q * r(y)];
        b.bar(P(a, d, y0), P(a, d, y1), 0.22, c);
        b.bar(P(a, d, y0), P(e, f, y1), 0.12, c);
        b.bar(P(a, d, y1), P(e, f, y1), 0.12, c);
      });
    }
    b.cyl(0.08, 0.08, 2.4, 5, C.chrome, X, H + 0.2, Z);
    b.beacon = [X, H + 2.8, Z];
    const dish = (x: number, y: number, z: number, ry: number, s: number) =>
      b.at(
        x,
        y,
        z,
        ry,
        () => {
          b.geo(new THREE.CylinderGeometry(1.2, 0.35, 0.6, 9, 1), "#f4f6f5", {
            p: [0, 0, 0.3],
            r: [Math.PI / 2, 0, 0],
          });
          b.geo(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 9), "#b8c6ca", {
            p: [0, 0, 0.62],
            r: [Math.PI / 2, 0, 0],
          });
          b.bar([0, 0, 0.6], [0, 0, 1.4], 0.1, C.dark);
        },
        s,
      );
    dish(X + 0.2, 11.3, Z + 0.9, 0.5, 1.35);
    dish(X - 0.9, 8, Z + 1.1, -0.7, 1.1);
    dish(X + 1.2, 14, Z + 0.4, 1, 0.8);
    dish(-3.6, 5.4, -0.4, -0.3, 1.1);
    b.at(-0.2, 0.05, 4.2, -0.3, () => person(b, C.yellow, "#37606f"));
  },
  // HFSE's websites: a sign shop, painting web pages.
  sign(b, g) {
    b.box(15, 0.3, 10.5, "#dcd3c0", 0, 0, 0.5);
    b.box(11, 4.4, 6, "#6f8fe0", 0, 0.3, -1);
    b.box(11.6, 0.55, 6.6, "#fff3e2", 0, 4.7, -1);
    g.box(3.6, 2.1, 0.14, C.glass, -3, 1.3, 2.05);
    b.box(3.9, 0.2, 0.4, "#fff3e2", -3, 1.05, 2.1);
    b.box(1.7, 2.9, 0.16, "#24386f", 0.4, 0.3, 2.05);
    g.box(2.4, 2.1, 0.14, C.glass, 3.7, 1.3, 2.05);
    for (const x of [-4.6, -0.6, 2.6, 5]) b.box(0.24, 1, 0.24, C.chrome, x, 5.2, -0.6);
    b.at(-2.6, 5.9, -0.5, 0.05, () => web(b, 6.2, 5, "#234a9a", "#8fd0e6"));
    b.at(3.8, 5.9, -0.3, -0.12, () => web(b, 3.4, 6.2, "#2f9c55", "#f08f5e", true));
    for (const s of [-1, 1]) b.bar([6.2 + s * 0.45, 0.3, 3.4], [6.2 + s * 0.45, 8.2, 0.4], 0.16, "#d9a25a");
    for (let i = 1; i < 9; i++)
      b.bar([5.75, 0.3 + i * 0.87, 3.4 - i * 0.33], [6.65, 0.3 + i * 0.87, 3.4 - i * 0.33], 0.12, "#c98f49");
    b.at(6.2, 5, 2.1, Math.PI * 0.9, () => person(b, C.yellow, "#33415a"));
    b.bar([5.9, 6.3, 1.9], [5.3, 7.3, 0.5], 0.12, C.dark);
    (
      [
        [-6, C.red],
        [-5.1, C.yellow],
        [-5.6, "#2f9c55"],
      ] as const
    ).forEach(([x, c], i) => {
      b.cyl(0.42, 0.42, 0.7, 8, C.chrome, x, 0.3, 3.6 + (i === 2 ? 0.8 : 0));
      b.cyl(0.36, 0.36, 0.06, 8, c, x, 1, 3.6 + (i === 2 ? 0.8 : 0));
    });
  },
  // Contact: the lot nobody has built on yet.
  lot(b, g) {
    b.geo(new THREE.CylinderGeometry(9.3, 9.6, 0.35, 9), C.dirt, { p: [0, 0.12, 0], s: [1.1, 1, 0.7] }, 0.07);
    const st = [
      [-7, 4],
      [7, 4],
      [7, -4.4],
      [-7, -4.4],
    ];
    st.forEach(([x, z], i) => {
      b.box(0.24, 1.6, 0.24, "#e9d3a8", x, 0.1, z);
      b.box(0.3, 0.3, 0.3, C.red, x, 1.55, z);
      const [u, w] = st[(i + 1) % 4];
      b.bar([x, 1.2, z], [u, 1.2, w], 0.07, C.white);
    });
    // the first frame, already up
    for (const x of [-4.4, 0, 4.4]) for (const z of [-3.6, 0.8]) b.box(0.34, 5, 0.34, "#d9a25a", x, 0.2, z);
    for (const z of [-3.6, 0.8]) b.box(9.5, 0.34, 0.34, "#d9a25a", 0, 5.1, z);
    for (const x of [-4.4, 0, 4.4]) {
      b.box(0.34, 0.34, 4.8, "#c98f49", x, 5.1, -1.4);
      b.bar([x, 5.3, 0.8], [x, 7.4, -1.4], 0.3, "#d9a25a");
      b.bar([x, 5.3, -3.6], [x, 7.4, -1.4], 0.3, "#d9a25a");
    }
    b.box(9.5, 0.34, 0.34, "#c98f49", 0, 7.3, -1.4);
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const y = 5 - Math.sin(t * Math.PI * 2) ** 2 * 0.7;
      g.ball(0.17, C.glass, -4.4 + t * 8.8, y - 0.1, 1.05, [1, 1, 1], 0, 0);
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        b.box(3.6, 0.22, 0.42, i % 2 ? "#d9a25a" : "#e3b36f", -5 + rr(-0.1, 0.1), 0.3 + i * 0.24, 2.3 + j * 0.46);
    b.geo(new THREE.ConeGeometry(1.8, 1.5, 7), "#e6cf98", { p: [5, 1, 1.8] });
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3 - i; j++) b.box(0.9, 0.5, 0.5, "#a9b0b0", 2 + j * 0.95 + i * 0.48, 0.3 + i * 0.52, 2.8);
    b.at(-0.6, 0.3, 3.1, 0.25, () => person(b, "#5d6b7a", "#23242b", "#c98f63", C.yellow), 1.25);
  },
};
