// The barangays: the welcome arches, and every place that isn't a project.
// Same rules as things.ts: draw at the builder's origin, facing +z, about 24 wide at most.
import * as THREE from "three";
import { clamp, rr, pick, type Build, type Maker, type Vec3 } from "./kit";
import { trace } from "./letters";
import { SIGN } from "./sign";
import { C, bush, rock, person, web } from "./things";
import { STEP, lamina, cup, code } from "./studio";

const PAVE = "#dcd3c0";
const WOOD = "#d9a25a";
const WOOD2 = "#c98f49";
const CREAM = "#fff6e2";
const INKY = "#0d2f3a";
/** A picture on a board: one cell of a sheet in public/town/art/. */
const pic = (
  b: Build,
  sheet: string,
  [c, r, cols, rows]: [number, number, number, number],
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  clear = false,
) => {
  (b.pics ||= []).push({
    sheet,
    c,
    r,
    cols,
    rows,
    w,
    h,
    clear,
    m: b.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)),
  });
};

// ── Letters and arches ─────────────────────────────────────────────────────
const shapes: Record<string, THREE.Shape[]> = {};
const outline = (c: string) => (shapes[c] ||= trace(SIGN[c].p));
/** Clash Display letters standing off a board, centred on x, no wider than `max`. */
function word(
  b: Build,
  text: string,
  cap: number,
  color: string,
  x: number,
  y: number,
  z: number,
  max = 99,
  deep = 0.2,
) {
  const track = -0.02;
  const w = [...text].reduce((a, c) => a + SIGN[c].w + track, -track);
  const s = Math.min(cap, max / w);
  let at = x - (w * s) / 2;
  for (const c of text) {
    b.geo(
      new THREE.ExtrudeGeometry(outline(c), { depth: deep / s, curveSegments: 3, bevelEnabled: false }),
      color,
      { p: [at, y + (cap - s) / 2, z], s: [s, s, s] },
      0.015,
    );
    at += (SIGN[c].w + track) * s;
  }
}
const pot = (b: Build, x: number, y: number, z: number, s = 1) =>
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.geo(
        new THREE.LatheGeometry(
          [
            [0.34, 0],
            [0.7, 0.34],
            [0.8, 0.8],
            [0.62, 1.2],
            [0.42, 1.36],
            [0.6, 1.56],
          ].map(([q, h]) => new THREE.Vector2(q, h)),
          9,
        ),
        "#c26a3a",
        {},
        0.1,
      );
    },
    s,
  );
/** The welcome arch at the mouth of a barangay's street. */
export function arch(b: Build, g: Build, name: string, color: string) {
  const P = 6;
  const top = (x: number) => 10.1 + 1.7 * (1 - (x / P) ** 2);
  const dark = "#" + new THREE.Color(color).multiplyScalar(0.62).getHexString();
  for (const s of [-1, 1]) {
    b.box(2.3, 0.9, 2.3, CREAM, s * P, 0, 0);
    b.box(1.5, 7.2, 1.5, color, s * P, 0.9, 0);
    b.box(1.9, 0.4, 1.9, CREAM, s * P, 6.5, 0);
    b.box(1.5, 3.3, 1.5, color, s * P, 6.9, 0);
    b.box(2, 0.4, 2, CREAM, s * P, 10.1, 0);
    pot(b, s * P, 10.5, 0, 0.95);
    for (let i = 0; i < 4; i++) {
      const y = 1.3 + i * 1.3;
      const x = s * P;
      b.tri([x - 0.55, y, 0.77], [x + 0.55, y, 0.77], [x, y + 1.05, 0.77], i % 2 ? CREAM : C.yellow, 0.02);
    }
  }
  const n = 10;
  const x0 = -P + 0.75;
  const st = (2 * P - 1.5) / n;
  const z = 0.45;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * st;
    const c = a + st;
    const ya = top(a);
    const yc = top(c);
    b.quad([a, 6.6, z], [c, 6.6, z], [c, yc, z], [a, ya, z], color, 0.03);
    b.quad([c, 6.6, -z], [a, 6.6, -z], [a, ya, -z], [c, yc, -z], color, 0.03);
    b.quad([a, 6.6, -z], [c, 6.6, -z], [c, 6.6, z], [a, 6.6, z], dark, 0.03);
    b.bar([a, ya + 0.12, 0], [c, yc + 0.12, 0], 0.42, C.yellow);
    g.ball(0.17, C.glass, a + st / 2, (ya + yc) / 2 + 0.42, z, [1, 1, 1], 0, 0);
  }
  b.box(2 * P - 1.5, 0.28, 1.1, CREAM, 0, 6.45, 0);
  // the eight rays, as on the flag
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    b.bar(
      [Math.cos(a) * 0.6, 12.9 + Math.sin(a) * 0.6, 0],
      [Math.cos(a) * 1.35, 12.9 + Math.sin(a) * 1.35, 0],
      0.24,
      C.yellow,
    );
  }
  b.geo(new THREE.CylinderGeometry(0.66, 0.66, 0.4, 8), C.yellow, { p: [0, 12.9, 0], r: [Math.PI / 2, 0, 0] });
  b.box(0.3, 0.5, 0.3, CREAM, 0, 11.6, 0);
  word(b, "Barangay", 0.82, "#ffe9a8", 0, 9.45, z, 6);
  word(b, name, 1.55, "#ffffff", 0, 7.25, z, 9.4);
}
const bunting = (b: Build, a: Vec3, c: Vec3, n: number, sag: number) => {
  const at = (t: number): Vec3 => [
    a[0] + (c[0] - a[0]) * t,
    a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
    a[2] + (c[2] - a[2]) * t,
  ];
  const col = [C.yellow, "#ffffff", "#2f9c95", "#ff8a2c", "#3a9bd6", C.red];
  for (let i = 0; i < n; i++) {
    const p = at(i / n);
    const q = at((i + 1) / n);
    const m = at((i + 0.5) / n);
    b.bar(p, q, 0.06, "#3a3f4a");
    b.tri(
      [p[0] + 0.08, p[1], p[2] + 0.02],
      [q[0] - 0.08, q[1], q[2] + 0.02],
      [m[0], m[1] - 1, m[2] + 0.05],
      col[i % 6],
      0.02,
    );
  }
};

// ── How I work: one house, five visits ─────────────────────────────────────
/** The empty lot, pegged out. */
export const plot = (b: Build) => {
  b.geo(new THREE.CylinderGeometry(8.4, 8.7, 0.3, 9), C.dirt, { p: [0, 0.12, 0], s: [1.05, 1, 0.64] }, 0.06);
  for (const [x, z] of [
    [-7, 3.6],
    [7, 3.6],
    [7, -3.8],
    [-7, -3.8],
  ]) {
    b.box(0.24, 1.2, 0.24, "#e9d3a8", x, 0.1, z);
    b.box(0.28, 0.26, 0.28, C.red, x, 1.2, z);
  }
};
/** The house to come, chalked in the air where the finished one will stand. */
export const housePlan = (b: Build) => {
  const chalk = (from: Vec3, to: Vec3) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const dashes = Math.max(1, Math.round((long + 0.45) / 1.1));
    const on = (k: number) => from.map((v, i) => v + (to[i] - v) * clamp(k)) as Vec3;
    for (let i = 0; i < dashes; i++) b.bar(on((i * 1.1) / long), on((i * 1.1 + 0.65) / long), 0.15, CREAM);
  };
  const front = (x: number, y: number, w: number, h: number) => {
    chalk([x - w / 2, y, 2.2], [x - w / 2, y + h, 2.2]);
    chalk([x - w / 2, y + h, 2.2], [x + w / 2, y + h, 2.2]);
    chalk([x + w / 2, y + h, 2.2], [x + w / 2, y, 2.2]);
    chalk([x + w / 2, y, 2.2], [x - w / 2, y, 2.2]);
  };
  front(0, 0.7, 9, 4.4);
  front(0.1, 0.7, 1.5, 2.8);
  for (const x of [-2.5, 2.7]) front(x, 2.2, 1.8, 1.6);
  for (const x of [-5.3, 5.3]) {
    chalk([x, 5.1, 2.9], [x, 8.2, -0.8]);
    chalk([x, 8.2, -0.8], [x, 5.1, -4.5]);
  }
  chalk([-5.3, 5.1, 2.9], [5.3, 5.1, 2.9]);
  chalk([-5.3, 8.2, -0.8], [5.3, 8.2, -0.8]);
  for (const x of [-4.5, 4.5]) {
    chalk([x, 0.7, -3.7], [x, 5.1, -3.7]);
    chalk([x, 0.7, 2.2], [x, 0.7, -3.7]);
  }
};
const slab = (b: Build) => b.box(9.6, 0.5, 6.4, "#c9ccc4", 0, 0.2, -0.8);
const frame = (b: Build) => {
  for (const x of [-4.4, 0, 4.4]) for (const z of [-3.6, 2]) b.box(0.36, 4.4, 0.36, WOOD, x, 0.7, z);
  for (const z of [-3.6, 2]) b.box(9.2, 0.34, 0.34, WOOD, 0, 5, z);
  for (const x of [-4.4, 0, 4.4]) {
    b.box(0.34, 0.34, 5.6, WOOD2, x, 5, -0.8);
    b.bar([x, 5.2, 2.3], [x, 7.9, -0.8], 0.3, WOOD);
    b.bar([x, 5.2, -3.9], [x, 7.9, -0.8], 0.3, WOOD);
  }
  b.box(9.4, 0.34, 0.34, WOOD2, 0, 7.8, -0.8);
};
const plan = (b: Build, w: number, h: number) => {
  b.box(w, h, 0.2, "#2f62c9");
  const l = (x: number, y: number, a: number, c: number) => b.box(a, c, 0.06, "#dce9ff", x, y, 0.12);
  l(0, h * 0.18, w * 0.7, 0.1);
  l(0, h * 0.62, w * 0.7, 0.1);
  l(-w * 0.35, h * 0.18, 0.1, h * 0.45);
  l(w * 0.35, h * 0.18, 0.1, h * 0.45);
  l(w * 0.08, h * 0.18, 0.1, h * 0.3);
  b.bar([-w * 0.42, h * 0.62, 0.13], [0, h * 0.88, 0.13], 0.1, "#dce9ff");
  b.bar([w * 0.42, h * 0.62, 0.13], [0, h * 0.88, 0.13], 0.1, "#dce9ff");
};
const worker = (b: Build, x: number, y: number, z: number, r: number, c: string, s = 1.25) =>
  b.at(x, y, z, r, () => person(b, c, "#33415a", "#c98f63", C.yellow), s);
const WORK: Maker[] = [
  // Discover: the owner, the call, the notes
  (b, g) => {
    plot(b);
    b.box(5, 0.24, 2.4, WOOD, 0, 2, 0);
    for (const x of [-2.1, 2.1]) for (const z of [-0.9, 0.9]) b.box(0.24, 1.8, 0.24, WOOD2, x, 0.2, z);
    b.box(1.9, 0.12, 1.3, C.chrome, 0.2, 2.24, 0.1);
    b.at(0.2, 2.3, -0.5, 0, () => {
      b.box(1.9, 1.35, 0.12, "#2b3238");
      g.at(0.2, 2.3, -0.5, 0, () => g.box(1.65, 1.1, 0.06, C.glass, 0, 0.12, 0.08));
    });
    b.box(1.1, 0.06, 0.8, "#ffffff", -1.6, 2.24, 0.3, [0, 0.3, 0]);
    b.cyl(0.24, 0.2, 0.42, 7, C.red, 1.9, 2.24, 0.4);
    b.at(-4, 0.2, 0.3, 0.9, () => person(b, "#2f9c95", "#33415a"), 1.35);
    b.at(4, 0.2, 0.3, -0.9, () => person(b, "#5d6b7a", "#23242b"), 1.35);
    for (const [x, y, w, c, t] of [
      [-3.6, 4.1, 3.4, "#ffffff", 1],
      [3.7, 4.9, 2.9, C.yellow, -1],
    ] as const) {
      b.box(w, 1.7, 0.3, c, x, y, 0);
      b.tri([x - t * 0.6, y, 0.1], [x + t * 0.2, y, 0.1], [x - t * 0.7, y - 0.8, 0.1], c, 0);
      for (let i = 0; i < 3; i++)
        b.box(w * [0.7, 0.55, 0.62][i], 0.18, 0.06, INKY, x - w * [0.05, 0.12, 0.08][i], y + 1.15 - i * 0.42, 0.18);
    }
  },
  // Prepare: rules, tools and materials, before anything is built
  (b) => {
    plot(b);
    slab(b);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        b.box(4.2, 0.24, 0.46, i % 2 ? WOOD : "#e3b36f", -4.2 + rr(-0.1, 0.1), 0.7 + i * 0.26, -1.4 + j * 0.52);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4 - i; j++) b.box(0.95, 0.52, 0.55, "#a9b0b0", 0.4 + j + i * 0.5, 0.7 + i * 0.54, -1.6);
    b.at(4.6, 0.7, 0.4, -0.25, () => {
      for (const s of [-1, 1]) b.bar([s * 0.9, 0, 0.5], [s * 0.3, 4.6, -0.1], 0.18, WOOD2);
      b.at(0, 1.6, 0.35, 0, () => {
        b.box(2.9, 3, 0.2, "#fffdf6");
        for (let i = 0; i < 4; i++) {
          b.box(0.34, 0.34, 0.06, "#2f9c55", -1, 2.3 - i * 0.62, 0.12);
          b.box(1.5, 0.18, 0.06, "#7f929b", 0.2, 2.38 - i * 0.62, 0.12);
        }
      });
    });
    b.box(1.8, 0.8, 0.9, C.red, -0.6, 0.7, 1.6);
    b.box(1.2, 0.16, 0.2, C.chrome, -0.6, 1.7, 1.6);
    worker(b, 1.6, 0.7, 1.4, -0.2, "#5d6b7a");
  },
  // Design: the plan and the frame
  (b) => {
    plot(b);
    slab(b);
    frame(b);
    b.at(-0.2, 0.5, 3.5, 0.06, () => {
      for (const s of [-1, 1]) b.bar([s * 2.3, -0.3, 0], [s * 2, 4, -0.2], 0.2, WOOD2);
      b.at(0, 1.1, 0.15, 0, () => plan(b, 4.6, 3.2));
    });
    worker(b, 4.4, 0.2, 3.6, -0.7, "#5d6b7a");
  },
  // Build: walls and roof going on, first the dull parts
  (b, g) => {
    plot(b);
    slab(b);
    frame(b);
    b.box(9, 4.3, 0.3, "#f3e3c0", 0, 0.7, -3.5);
    b.box(0.3, 4.3, 5.4, "#f3e3c0", -4.5, 0.7, -0.8);
    b.box(4.4, 4.3, 0.3, "#f3e3c0", -2.3, 0.7, 2);
    g.box(1.8, 1.5, 0.12, C.glass, -2.3, 2.4, 2.18);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4 - (i > 2 ? 2 : 0); j++)
        b.box(1, 0.5, 0.36, (i + j) & 1 ? "#c9bda0" : "#d8ccb0", 0.7 + j * 1.05 + (i % 2) * 0.2, 0.7 + i * 0.54, 2);
    b.quad([-5, 5, 2.7], [0.4, 5, 2.7], [0.4, 8.1, -0.8], [-5, 8.1, -0.8], "#cf3b2c", 0.04);
    b.quad([-5, 5, -4.3], [-5, 8.1, -0.8], [0.4, 8.1, -0.8], [0.4, 5, -4.3], "#cf3b2c", 0.04);
    for (const s of [-1, 1]) b.bar([5.9 + s * 0.4, 0.2, 3.2], [5 + s * 0.4, 6.4, 0.8], 0.15, WOOD2);
    for (let i = 1; i < 7; i++)
      b.bar(
        [5.5 - i * 0.13, 0.2 + i * 0.88, 3.2 - i * 0.34],
        [6.3 - i * 0.13, 0.2 + i * 0.88, 3.2 - i * 0.34],
        0.11,
        WOOD,
      );
    worker(b, 1.6, 0.7, 3.2, Math.PI, C.yellow);
    worker(b, 1.4, 5.2, 0.6, 0.5, "#ff8a2c", 1.1);
    b.cyl(0.9, 1.2, 1.2, 8, "#8a979e", -5.4, 0.5, 3.6, [0.5, 0, 0.4]);
  },
  // Review: finished, checked, signed off
  (b, g) => {
    plot(b);
    slab(b);
    b.box(9, 4.5, 5.8, "#f3e3c0", 0, 0.7, -0.8);
    b.gable(10.6, 3.1, 7.4, "#cf3b2c", 0, 5.1, -0.8, "#f3e3c0");
    g.box(1.8, 1.6, 0.12, C.glass, -2.5, 2.2, 2.16);
    g.box(1.8, 1.6, 0.12, C.glass, 2.7, 2.2, 2.16);
    for (const x of [-2.5, 2.7]) b.box(2.1, 0.2, 0.4, CREAM, x, 2, 2.2);
    b.box(1.5, 2.8, 0.16, "#2f9c95", 0.1, 0.7, 2.16);
    b.cyl(0.08, 0.1, 9.6, 5, C.chrome, -5.8, 0.2, 1.6);
    b.quad([-5.7, 9.6, 1.6], [-5.7, 7.9, 1.6], [-2.9, 8.2, 1.7], [-3.1, 9.5, 1.7], C.yellow);
    b.at(5.2, 0.2, 3, -0.4, () => {
      b.box(2.7, 3.7, 0.24, "#b9763c");
      b.box(2.3, 3.1, 0.08, "#ffffff", 0, 0.2, 0.15);
      b.box(1, 0.4, 0.3, C.chrome, 0, 3.4, 0.1);
      for (let i = 0; i < 4; i++) {
        b.bar([-0.85, 2.72 - i * 0.68, 0.24], [-0.65, 2.52 - i * 0.68, 0.24], 0.14, "#2f9c55");
        b.bar([-0.65, 2.52 - i * 0.68, 0.24], [-0.3, 2.96 - i * 0.68, 0.24], 0.14, "#2f9c55");
        b.box(1, 0.16, 0.06, "#7f929b", 0.45, 2.6 - i * 0.68, 0.2);
      }
    });
    b.at(3, 0.2, 3.7, 0.3, () => person(b, "#5d6b7a", "#23242b"), 1.3);
    b.at(-3.6, 0.2, 3.7, 0, () => bush(b, 0.8));
  },
];

// ── The palengke: a stall for each group of tools ──────────────────────────
const STALL = ["#cf3b2c", "#2352c9", "#2f9c95", "#e08a1e", "#7a4fc0", "#2f8f4a", "#1f6f8a", "#c4552f", "#3a7bd0"];
const market =
  (n: number): Maker =>
  (b, g) => {
    b.box(28, 0.3, 10, PAVE, 0, 0, 0.6);
    for (let i = 0; i < 3; i++) {
      const k = n * 3 + i;
      const x = (i - 1) * 9.1;
      const c = STALL[k];
      b.at(x, 0, 0, 0, () =>
        g.at(x, 0, 0, 0, () => {
          b.box(8.2, 5, 0.3, "#f4e6c8", 0, 0.3, -3);
          for (const s of [-1, 1]) {
            b.box(0.3, 6.2, 0.3, WOOD2, s * 4, 0.3, 2);
            b.box(0.3, 9.6, 0.3, WOOD2, s * 4, 0.3, -2.4);
          }
          b.box(7.6, 1.5, 1.6, c, 0, 0.3, 1.2);
          b.box(8, 0.2, 2, CREAM, 0, 1.8, 1.2);
          for (let j = 0; j < 7; j++)
            b.tri(
              [-3.6 + j * 1.05, 0.6, 2.02],
              [-2.7 + j * 1.05, 0.6, 2.02],
              [-3.15 + j * 1.05, 1.5, 2.02],
              j % 2 ? CREAM : C.yellow,
              0.02,
            );
          // the goods, one crate each
          for (let j = 0; j < 4; j++) {
            const q = -2.8 + j * 1.87;
            const d = ["#e5573f", "#ffc22e", "#4c9a3c", "#ff8a2c", "#8a5bd0", "#5cb3e6"][(j + k) % 6];
            b.box(1.5, 0.5, 1.4, WOOD, q, 2, 1.2, [0.12, 0, 0]);
            for (let m = 0; m < 5; m++)
              if (k % 2)
                b.box(0.46, 0.46, 0.46, d, q - 0.45 + (m % 3) * 0.45, 2.45 + (m > 2 ? 0.3 : 0), 1 + (m % 2) * 0.4, [
                  rr(0, 1),
                  rr(0, 1),
                  0,
                ]);
              else b.ball(0.32, d, q - 0.45 + (m % 3) * 0.45, 2.7 + (m > 2 ? 0.28 : 0), 1 + (m % 2) * 0.4);
          }
          b.at(
            [-1.2, 1, -0.4][i],
            0.3,
            -0.8,
            0,
            () => person(b, pick(["#ffffff", C.yellow, "#57b36a", "#f08a2c"]), "#33415a"),
            1.35,
          );
          for (let j = 0; j < 8; j++) {
            const q = -4.3 + j * 1.075;
            const s = j % 2 ? CREAM : c;
            b.quad([q, 5, 3.6], [q + 1.075, 5, 3.6], [q + 1.075, 6.5, -0.2], [q, 6.5, -0.2], s, 0.03);
            b.tri([q, 5, 3.6], [q + 0.54, 4.5, 3.6], [q + 1.075, 5, 3.6], s, 0.03);
          }
          b.box(8.5, 3.9, 0.4, c, 0, 6.5, -0.5);
          b.box(8, 3.4, 0.1, "#ffffff", 0, 6.75, -0.25, [0, 0, 0], 0);
          pic(b, "stalls.png", [k % 3, Math.floor(k / 3), 3, 3], 7.9, 3.29, 0, 8.45, -0.17);
          for (const s of [-1, 1]) g.ball(0.2, C.glass, s * 3, 4.6, 2.8, [1, 1, 1], 0, 0);
        }),
      );
    }
    b.at(
      -6.2,
      0.3,
      4.6,
      2.6,
      () => {
        person(b, "#3a9bd6", "#4a4f63");
        b.box(0.7, 0.55, 0.4, WOOD, 0.5, 0.4, 0.1);
      },
      1.15,
    );
    b.at(4.6, 0.3, 4.8, -2.8, () => person(b, C.red, "#33415a"), 1.15);
  };

/** What stands at each of these stops. */
export const TOWN2: Record<string, Maker> = {
  // Student Information System: the records office, with a report card on the roof.
  records(b, g) {
    b.box(17, 0.3, 10.5, PAVE, 0, 0, 0.5);
    b.box(12.5, 5.6, 6, "#a9c4ee", 0, 0.3, -1);
    b.box(13.1, 0.6, 6.6, CREAM, 0, 5.9, -1);
    for (const x of [-4.6, -2.4, 2.4, 4.6]) {
      g.box(1.5, 2.2, 0.14, C.glass, x, 1.9, 2.05);
      b.box(1.8, 0.2, 0.36, CREAM, x, 1.7, 2.1);
    }
    b.box(2, 3.1, 0.18, "#24386f", 0, 0.3, 2.05);
    b.box(3.6, 0.3, 1.8, CREAM, 0, 3.7, 2.8);
    for (const x of [-1.5, 1.5]) b.box(0.26, 3.4, 0.26, CREAM, x, 0.3, 3.5);
    b.at(0.2, 6.5, -0.8, 0.07, () => {
      b.box(7.4, 8.6, 0.4, "#fffdf6");
      b.box(7.4, 1.5, 0.48, "#24386f", 0, 7.1, 0);
      b.geo(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 8), C.yellow, { p: [-2.9, 7.85, 0], r: [Math.PI / 2, 0, 0] });
      b.box(3.6, 0.36, 0.56, "#ffffff", -0.1, 7.7, 0);
      ["#3a9bd6", "#2f9c55", C.yellow, "#ff8a2c", "#3a9bd6"].forEach((c, i) => {
        const y = 5.9 - i * 1.05;
        b.box(1.9, 0.3, 0.46, "#7f929b", -2.3, y + 0.16, 0);
        for (let j = 0; j < 4; j++) b.box(0.82, 0.68, 0.46, j === 3 ? c : "#dfe8ec", -0.5 + j * 1.04, y, 0);
        b.box(6.6, 0.06, 0.44, "#c9d5da", 0, y - 0.2, 0);
      });
      b.box(2.6, 0.22, 0.46, "#7f929b", -1.9, 0.6, 0);
    });
    b.at(-6.9, 0.3, 3.4, 0.3, () => {
      for (let i = 0; i < 3; i++) {
        b.box(1.5, 1.05, 1.4, "#7d93b8", 0, i * 1.08, 0);
        b.box(0.5, 0.14, 0.14, CREAM, 0, i * 1.08 + 0.6, 0.75);
      }
    });
    b.at(
      5.6,
      0.3,
      4,
      -0.4,
      () => {
        person(b, "#ffffff", "#24386f");
        b.box(0.5, 0.65, 0.1, "#fffdf6", 0.36, 0.9, 0.35);
      },
      1.2,
    );
    b.at(4.1, 0.3, 4.6, 0.2, () => person(b, "#f08a2c", "#33415a"), 1.2);
  },
  depot: (b, g) => b.at(0, 0.2, 0, 0, () => g.at(0, 0.2, 0, 0, () => lamina(b, g), 0.86), 0.86),
  // Recognition: the fiesta stage.
  awards(b) {
    b.box(23, 1.3, 8, "#b8332c", 3, 0, -0.5);
    b.box(23.6, 0.35, 8.6, CREAM, 3, 1.3, -0.5);
    for (let i = 0; i < 14; i++)
      b.tri(
        [-8.4 + i * 1.65, 1.3, 3.6],
        [-6.8 + i * 1.65, 1.3, 3.6],
        [-7.6 + i * 1.65, 0.25, 3.6],
        i % 2 ? "#ffffff" : C.yellow,
        0.02,
      );
    for (let i = 0; i < 3; i++) b.box(3.4, 0.4 + i * 0.42, 0.8, PAVE, 3.2, 0, 5.4 - i * 0.7);
    b.at(-2.6, 1.6, -0.6, 0.12, () => cup(b), 0.6);
    b.at(8.6, 1.6, -0.6, -0.1, () => code(b), 0.6);
    for (const x of [-8.2, 14.2]) {
      b.cyl(0.14, 0.18, 14, 6, C.chrome, x, 0, -3.4);
      b.ball(0.35, C.yellow, x, 14.2, -3.4);
    }
    bunting(b, [-8.2, 13.6, -3.4], [14.2, 13.6, -3.4], 18, 2);
    bunting(b, [-8.2, 12, -3.3], [14.2, 12, -3.3], 18, 2.6);
    for (const [x, r, c] of [
      [-5, 2.7, "#3a9bd6"],
      [-0.4, 3.3, C.yellow],
      [6.8, 3, "#57b36a"],
      [10.6, 2.8, "#f08a2c"],
      [12.2, 3.4, "#ffffff"],
    ] as const)
      b.at(
        x,
        0.05,
        5.6,
        r,
        () => {
          person(b, c, "#33415a");
          for (const s of [-1, 1]) b.bar([s * 0.28, 1.3, 0], [s * 0.42, 2.3, 0.1], 0.17, c);
        },
        1.1,
      );
  },
  ...Object.fromEntries(WORK.map((f, i) => ["w" + i, f])),
  m0: market(0),
  m1: market(1),
  m2: market(2),
  // Certifications: pegged out to dry beside the house.
  line(b, g) {
    b.box(24, 0.2, 10, "#a5cf5c", 3.4, 0, 0);
    b.box(9, 4.4, 4.6, "#bcd6e4", 5.4, 0.1, -4.4);
    b.gable(10.4, 2.7, 6, "#4b6fa8", 5.4, 4.5, -4.4, "#bcd6e4");
    b.box(4.6, 3.6, 4, "#f1c9a8", -4.4, 0.1, -4.6);
    b.gable(5.6, 2, 5, "#c7683a", -4.4, 3.7, -4.6, "#f1c9a8");
    const y = (x: number) => 8.7 - (1 - ((x - 5.4) / 11.4) ** 2) * 0.9;
    const L = -6;
    const R = 16.8;
    for (const x of [L, R]) {
      b.box(0.36, 8.9, 0.36, WOOD2, x, 0, 1.4);
      b.box(1.6, 0.26, 0.26, WOOD2, x, 8.3, 1.4);
      b.box(0.9, 0.4, 0.9, PAVE, x, 0, 1.4);
    }
    for (let i = 0; i < 20; i++) {
      const a = L + ((R - L) * i) / 20;
      const c = L + ((R - L) * (i + 1)) / 20;
      b.bar([a, y(a), 1.4], [c, y(c), 1.4], 0.08, "#3a3f4a");
    }
    [C.red, "#ffffff", "#3a6fd0", C.yellow, "#ffffff", "#2f9c95", "#f08a3c", "#ffffff", "#6a3fd0"].forEach((c, i) => {
      const x = -4.4 + i * 2.35;
      b.at(x, y(x) + 0.05, 1.5, [-0.12, 0.1, -0.05, 0.14, -0.1][i % 5], () => {
        if (i % 3 === 1) {
          b.box(1.9, 2.9, 0.1, c, 0, -2.9, 0);
        } else {
          b.box(1.3, 1.9, 0.14, c, 0, -1.9, 0);
          for (const d of [-1, 1]) b.box(0.62, 0.72, 0.14, c, d * 0.82, -0.8, 0, [0, 0, d * 0.35]);
        }
      });
    });
    b.at(-1.6, 0.1, 3.8, 2.6, () => person(b, C.yellow, "#33415a"), 1.2);
    b.geo(new THREE.CylinderGeometry(0.9, 0.7, 0.6, 9), "#3a9bd6", { p: [0.2, 0.45, 3.8] });
    for (const [x, z] of [
      [-8, 4],
      [10, 3.8],
      [14.6, -3],
    ])
      b.at(x, 0.1, z, 0, () => bush(b, 0.9));
  },
  // Education: the campus, and the training programme next door.
  campus(b, g) {
    b.box(25, 0.3, 11, PAVE, 3.6, 0, 0.5);
    b.box(13, 6, 6, "#f7efdc", 0.4, 0.3, -1.4);
    b.box(14, 0.6, 7.6, CREAM, 0.4, 6.3, -0.8);
    for (const x of [-5, -2.3, 0.4, 3.1, 5.8]) {
      b.cyl(0.42, 0.5, 5.6, 8, "#ffffff", x, 0.7, 2.4);
      b.box(1.2, 0.4, 1.2, "#e6dcc4", x, 0.3, 2.4);
    }
    for (const x of [-3.7, -1, 1.8, 4.4]) g.box(1.3, 2.6, 0.12, C.glass, x, 1.9, 1.66);
    b.box(1.7, 3.2, 0.16, "#7a4b2c", 0.4, 0.3, 1.68);
    b.gable(14, 2.2, 7.6, "#2f7a4c", 0.4, 6.9, -0.8, "#f7efdc");
    b.at(0.4, 9, -0.6, 0, () => {
      b.geo(new THREE.CylinderGeometry(2.1, 2.3, 1.7, 8), "#1c2f5e", { p: [0, 0.6, 0] });
      b.geo(new THREE.BoxGeometry(6, 0.34, 6), "#24407c", { p: [0, 1.6, 0], r: [0.08, Math.PI / 4, 0.05] });
      b.ball(0.32, C.yellow, 0, 1.95, 0);
      b.bar([0, 1.95, 0], [2.7, 1.7, 1.9], 0.16, C.yellow);
      b.bar([2.7, 1.7, 1.9], [2.75, -0.5, 1.95], 0.16, C.yellow);
      b.cyl(0.14, 0.38, 1, 6, C.yellow, 2.75, -1.4, 1.95);
    });
    b.box(6, 4.4, 5, "#8a6fd8", 12.4, 0.3, -1.2);
    b.box(6.6, 0.5, 5.6, CREAM, 12.4, 4.7, -1.2);
    g.box(2, 1.8, 0.12, C.glass, 11.2, 1.5, 1.36);
    b.box(1.4, 2.8, 0.14, "#33236e", 13.7, 0.3, 1.36);
    b.at(12.4, 5.6, -0.8, -0.1, () => web(b, 4.8, 4.2, "#6a3fd0", "#b8f0e2"));
    for (const x of [11, 13.8]) b.box(0.2, 0.6, 0.2, C.chrome, x, 5.1, -0.8);
    for (const [x, c, r] of [
      [-3.4, "#5d6b7a", 0.3],
      [-2.2, "#ffffff", -0.3],
      [8.4, C.yellow, -0.2],
    ] as const)
      b.at(
        x,
        0.3,
        4.6,
        r,
        () => {
          person(b, c, "#23242b");
          b.box(0.4, 0.5, 0.2, C.red, 0, 0.88, -0.28);
        },
        1.2,
      );
  },
  ...Object.fromEntries(
    STEP.map((f, i): [string, Maker] => [
      "j" + i,
      (b, g) => {
        b.geo(new THREE.CylinderGeometry(9.2, 9.5, 0.4, 9), PAVE, { p: [0, 0.1, 0], s: [1, 1, 0.62] });
        b.at(0, 0.05, -0.4, 0, () => f(b, g), 0.98);
        for (const [x, z] of [
          [-8.6, 2.2],
          [8.4, 2.6],
        ])
          b.at(x, 0.1, z, 0, () => bush(b, 0.8));
      },
    ]),
  ),
  // The blog: a newsstand.
  news(b, g) {
    b.box(20, 0.3, 10.5, PAVE, 1, 0, 0.5);
    b.box(10.6, 4.6, 4.4, "#1f6f8a", 1, 0.3, -1.6);
    b.box(11.2, 0.5, 5, CREAM, 1, 4.9, -1.6);
    b.box(9.4, 1.4, 1.4, "#175468", 1, 0.3, 1.2);
    b.box(9.8, 0.2, 1.8, CREAM, 1, 1.7, 1.2);
    g.box(8.6, 1.9, 0.12, C.glass, 1, 2.3, 0.66);
    for (let i = 0; i < 10; i++) {
      const x = -4.6 + i * 1.12;
      b.quad([x, 4.1, 3.2], [x + 1.12, 4.1, 3.2], [x + 1.12, 5.2, 0.6], [x, 5.2, 0.6], i % 2 ? CREAM : C.yellow, 0.03);
    }
    for (let i = 0; i < 6; i++) {
      b.box(1.2, 0.14, 0.9, "#fffdf6", -2.9 + i * 1.55, 1.9, 1.3, [0, rr(-0.2, 0.2), 0]);
      b.box(1.2, 0.14, 0.9, "#e9eef0", -2.9 + i * 1.55, 2.04, 1.3, [0, rr(-0.2, 0.2), 0]);
    }
    b.at(1.6, 0.3, 0.1, 0, () => person(b, "#ffffff", "#33415a"), 1.45);
    // the front page
    b.at(1, 5.3, -1, 0.06, () => {
      b.box(8.4, 7.4, 0.5, "#fffdf6");
      b.geo(new THREE.BoxGeometry(8.4, 0.5, 1.2), "#efe9da", { p: [0, 0.1, 0.5] });
      word(b, "Blog", 1.5, INKY, 0, 5.45, 0.24, 6, 0.12);
      b.box(7.4, 0.12, 0.56, INKY, 0, 5.1, 0);
      b.box(7.4, 0.06, 0.56, INKY, 0, 7.1, 0);
      b.box(3.9, 2.4, 0.56, "#8fd0e6", -1.75, 2.4, 0);
      b.tri([-3.6, 2.45, 0.3], [-0.4, 2.45, 0.3], [-1.9, 4.3, 0.3], "#4da24a", 0.02);
      b.box(0.8, 0.8, 0.6, C.yellow, -0.6, 3.8, 0);
      for (let i = 0; i < 6; i++)
        b.box(2.9 - (i % 3) * 0.4, 0.16, 0.56, "#93a4ab", 2.2 - (i % 3) * 0.2, 4.6 - i * 0.4, 0);
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) b.box(3.4, 0.14, 0.56, "#c3ced2", s * 1.95, 1.9 - i * 0.36, 0);
    });
    // the posts, on racks out front
    [
      [-6.6, 0.32],
      [8.6, -0.32],
    ].forEach(([x, r], s) =>
      b.at(x, 0.3, 2.6, r, () => {
        b.box(3.9, 5.2, 0.3, WOOD);
        for (let i = 0; i < (s ? 2 : 3); i++) {
          const k = s * 3 + i;
          const y = s ? 2.75 - i * 2.4 : 3.55 - i * 1.68;
          const h = s ? 2.2 : 1.5;
          b.box(h * 1.5 + 0.2, h + 0.1, 0.16, "#ffffff", 0, y, 0.2, [0, 0, 0], 0);
          pic(b, "posts.jpg", [k, 0, 5, 1], h * 1.5, h, 0, y + h / 2 + 0.05, 0.3);
        }
      }),
    );
    b.at(5.2, 0.3, 4.8, 2.7, () => person(b, C.red, "#33415a"), 1.2);
  },
  // Book a call: the waiting shed.
  shed(b, g) {
    b.box(18, 0.35, 8, PAVE, 0, 0, 1);
    b.box(11, 4.6, 0.3, "#f4e6c8", 0, 0.35, -2.4);
    b.box(11, 1.4, 0.36, "#2f9c95", 0, 0.35, -2.4);
    for (const s of [-1, 1]) for (const z of [-2.2, 2.6]) b.box(0.44, 5.2, 0.44, "#2f9c95", s * 5.4, 0.35, z);
    b.geo(new THREE.BoxGeometry(13, 0.4, 7), C.red, { p: [0, 5.85, 0.2], r: [0.09, 0, 0] });
    b.box(13, 0.7, 0.24, C.yellow, 0, 5.05, 3.7);
    b.box(9.4, 0.26, 1.2, WOOD, 0, 1.4, -1.4);
    for (const x of [-4, 0, 4]) b.box(0.3, 1.1, 1, WOOD2, x, 0.35, -1.4);
    b.at(0.2, 6.1, 0, 0.05, () => {
      b.box(7, 6.4, 0.5, "#fffdf6");
      b.box(7, 1.5, 0.6, C.red, 0, 4.9, 0);
      for (const x of [-2, 2]) b.box(0.34, 1, 0.8, C.chrome, x, 5.9, 0);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++)
          b.box(
            0.96,
            0.84,
            0.6,
            i === 3 && j === 1 ? C.yellow : (i + j * 5) % 7 === 2 ? "#8fd0e6" : "#dfe8ec",
            -2.5 + i * 1.25,
            0.4 + j * 1.08,
            0,
          );
    });
    b.at(6.9, 0.35, 2.4, -0.1, () => {
      b.cyl(0.13, 0.16, 7.2, 6, C.chrome);
      b.geo(new THREE.CylinderGeometry(1.35, 1.35, 0.4, 12), CREAM, { p: [0, 7.6, 0], r: [Math.PI / 2, 0, 0] });
      b.geo(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 12), "#24386f", { p: [0, 7.6, -0.02], r: [Math.PI / 2, 0, 0] });
      b.bar([0, 7.6, 0.26], [0, 8.5, 0.26], 0.16, INKY);
      b.bar([0, 7.6, 0.26], [0.62, 7.4, 0.26], 0.16, C.red);
    });
    b.at(-2.4, 0.95, -1.2, 0, () => person(b, "#5d6b7a", "#23242b"), 1.25);
    b.at(-7, 0.35, 3, 0.2, () => {
      b.box(1.5, 1.2, 1.2, WOOD);
      b.box(1, 0.8, 0.9, "#3a9bd6", 0, 1.2, 0);
    });
    for (const s of [-1, 1]) g.ball(0.22, C.glass, s * 3, 4.7, 2.6, [1, 1, 1], 0, 0);
  },
  // Not found: road closed.
  closed(b, g) {
    b.box(16, 0.3, 9, PAVE, 0, 0, 0.5);
    for (const x of [-4.6, 4.6]) {
      b.box(0.4, 4.6, 0.4, CREAM, x, 0.3, 2.4);
      b.box(1.6, 0.3, 1.6, "#8a979e", x, 0.3, 2.4);
      g.ball(0.45, C.glass, x, 5.3, 2.4, [1, 1, 1], 0, 0);
    }
    for (const y of [1.8, 3.4])
      for (let i = 0; i < 9; i++) b.box(1.24, 0.9, 0.3, i % 2 ? "#ffffff" : C.red, -4.96 + i * 1.24, y, 2.4);
    for (const x of [-7, 0, 7]) {
      b.box(1.4, 0.16, 1.4, "#e0641f", x, 0.3, 4.4);
      b.geo(new THREE.ConeGeometry(0.58, 1.8, 7), "#f07a2c", { p: [x, 1.35, 4.4] });
    }
    b.geo(new THREE.ConeGeometry(4.4, 3.2, 8), C.dirt, { p: [2, 1.6, -2.4] }, 0.1);
    b.at(-4, 0.3, -2, 0, () => rock(b, 1.6));
  },
};
