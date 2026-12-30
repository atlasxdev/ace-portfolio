// Experience: a city that has grown since the first job. A building for each job, more floors on it for each
// promotion, and a landmark for each thing done there. What's in it, and where, is in src/data/career.ts.
import * as THREE from "three";
import type { Floors, Landmark } from "@/data/career";
import type { Build, Maker } from "./kit";
import { bush, C, person, tree } from "./things";

const PAVE = "#dcd3c0";
const KERB = "#efe6d2";
const TAR = "#5d6673";
const CREAM = "#fff6e2";
const INK = "#0d2f3a";
const RED = "#d23a2a";
const SUN = "#ffc22e";

/** The height of a floor. */
export const FLOOR = 2.7;
/** How high the ground is that they all stand on. */
export const GROUND = 0.3;

/** A window, with its sill. */
const pane = (b: Build, g: Build, x: number, y: number, z: number, w = 1.3, h = 1.35) => {
  g.box(w, h, 0.12, C.glass, x, y, z);
  b.box(w + 0.3, 0.16, 0.26, CREAM, x, y - 0.16, z + 0.04);
};

/** Some floors of a job's building. The first have the door in them, and any more are a promotion. */
export const floorsOf =
  ({ up, floors, across: w, wall }: Floors): Maker =>
  (b, g) => {
    const d = w * 0.72;
    const more = up > 0;
    const color = more ? "#" + new THREE.Color(wall).lerp(new THREE.Color("#8fd0ff"), 0.42).getHexString() : wall;
    for (let i = 0; i < floors; i++) {
      const y = i * FLOOR;
      b.box(w, FLOOR, d, color, 0, y, 0);
      b.box(w + 0.5, 0.32, d + 0.5, more ? SUN : CREAM, 0, y + FLOOR - 0.32, 0);
      const n = Math.round(w / 2.6);
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * (w / n);
        if (more || i || Math.abs(x) > 1.6) pane(b, g, x, y + 0.7, d / 2 + 0.03);
      }
      for (const z of [-0.26, 0.26]) g.box(0.12, 1.35, 1.4, C.glass, -w / 2 - 0.03, y + 0.7, z * d);
      for (const z of [-0.26, 0.26]) g.box(0.12, 1.35, 1.4, C.glass, w / 2 + 0.03, y + 0.7, z * d);
    }
    const top = floors * FLOOR;
    // a low wall round the roof, which the next floors cover
    for (const s of [-1, 1]) {
      b.box(w + 0.5, 0.6, 0.3, CREAM, 0, top, s * (d / 2 + 0.1));
      b.box(0.3, 0.6, d + 0.5, CREAM, s * (w / 2 + 0.1), top, 0);
    }
    if (!more) {
      g.box(2.2, 2, 0.14, C.glass, 0, 0, d / 2 + 0.04);
      b.box(3.4, 0.3, 1.7, SUN, 0, 2.05, d / 2 + 0.8);
      for (const s of [-1, 1]) b.box(0.16, 2, 0.16, CREAM, s * 1.4, 0, d / 2 + 1.4);
      return;
    }
    // what's on the roof: a water tank, an aerial, and a flag for having got there
    b.cyl(1.1, 1.1, 1.7, 9, "#9fb3bd", w * 0.26, top + 0.5, -d * 0.18);
    b.cyl(0.2, 1.2, 0.5, 9, "#7f959f", w * 0.26, top + 2.2, -d * 0.18);
    for (const x of [-0.8, 0.8]) b.box(0.2, 0.6, 0.2, INK, w * 0.26 + x, top, -d * 0.18);
    b.bar([-w * 0.28, top, 0], [-w * 0.28, top + 3, 0], 0.2, CREAM);
    b.tri([-w * 0.28, top + 3, 0], [-w * 0.28, top + 1.5, 0], [-w * 0.28 + 2.3, top + 2.25, 0], RED);
    b.tri([-w * 0.28, top + 1.5, 0], [-w * 0.28, top + 3, 0], [-w * 0.28 + 2.3, top + 2.25, 0], RED);
  };

/** The plot a landmark stands on, in its own colour. */
const plot = (b: Build, color: string) => {
  b.box(10, 0.2, 8.6, KERB, 0, 0, 0);
  b.box(9.4, 0.08, 8, color, 0, 0.18, 0);
};
/** Somebody outside. */
const someone = (b: Build, x: number, z: number, r: number, shirt: string, pants = "#24386f") =>
  b.at(x, 0.26, z, r, () => person(b, shirt, pants), 1.05);

export const LANDMARKS: Record<Landmark, Maker> = {
  // a school: families enrol there
  school: (b, g) => {
    plot(b, "#8cc653");
    b.box(8.4, 3.4, 4, "#fbe9c6", 0, 0.26, -1);
    b.gable(9.2, 1.9, 5, RED, 0, 3.66, -1, "#fbe9c6");
    b.box(2.7, 5, 4.6, "#fff3d8", 0, 0.26, -0.8);
    b.gable(3.4, 1.7, 5.3, "#b52c1f", 0, 5.26, -0.8, "#fff3d8");
    b.geo(new THREE.CylinderGeometry(0.7, 0.7, 0.16, 10), "#ffffff", { p: [0, 4.3, 1.56], r: [Math.PI / 2, 0, 0] });
    b.box(0.12, 0.5, 0.08, INK, 0, 4.3, 1.68);
    b.box(0.4, 0.12, 0.08, INK, 0.16, 4.26, 1.68);
    b.box(1.3, 1.9, 0.14, "#8a4b2a", 0, 0.26, 1.56);
    for (const x of [-3.1, -1.9, 1.9, 3.1]) pane(b, g, x, 1.5, 1.05, 0.8, 1.2);
    b.bar([3.7, 0.26, 2.6], [3.7, 5.2, 2.6], 0.16, CREAM);
    b.box(1.5, 0.45, 0.08, "#1b4aad", 2.9, 4.7, 2.6);
    b.box(1.5, 0.45, 0.08, RED, 2.9, 4.25, 2.6);
    someone(b, -1.7, 2.7, 0.5, "#56c7e3");
    b.at(-2.5, 0.26, 2.9, 0.4, () => person(b, SUN, "#5b4a86"), 0.72);
  },
  // an office that's hiring, with a briefcase on it
  hiring: (b, g) => {
    plot(b, "#56b7b0");
    b.box(7.6, 4.8, 4.2, "#1f827b", 0, 0.26, -1.2);
    b.box(8.1, 0.32, 4.7, CREAM, 0, 5.06, -1.2);
    b.box(8, 0.24, 4.5, CREAM, 0, 2.6, -1.2);
    for (const x of [-2.7, 0, 2.7]) pane(b, g, x, 3.3, 0.95, 1.6, 1.2);
    for (const x of [-2.7, 2.7]) pane(b, g, x, 0.95, 0.95, 1.6, 1.2);
    g.box(1.7, 1.9, 0.14, C.glass, 0, 0.26, 0.96);
    b.box(3.9, 2.5, 1.4, "#8a4b2a", 0, 5.4, -1);
    b.box(4, 0.3, 1.5, "#6d3820", 0, 6.7, -1);
    b.box(0.7, 0.7, 0.2, SUN, 0, 6.5, -0.2);
    for (const x of [-0.8, 0.8]) b.box(0.26, 0.8, 0.4, "#5a2d18", x, 7.9, -1);
    b.box(1.86, 0.26, 0.4, "#5a2d18", 0, 8.5, -1);
    // the ones who've applied
    someone(b, 1.6, 2, 3.4, "#e5573f");
    someone(b, 2.7, 2.2, 3.3, "#ffffff", "#33415a");
    someone(b, 3.8, 2.3, 3.5, SUN, "#5b4a86");
  },
  // a file under a magnifier, ticked
  checks: (b, g) => {
    plot(b, "#9b7fd6");
    b.box(7.4, 3, 4, "#6b45b8", 0, 0.26, -1.4);
    b.box(7.9, 0.32, 4.5, CREAM, 0, 3.26, -1.4);
    for (const x of [-2.6, 2.6]) pane(b, g, x, 1.1, 0.65, 1.4, 1.3);
    g.box(1.6, 1.9, 0.14, C.glass, 0, 0.26, 0.66);
    b.at(-0.9, 3.5, -1.2, 0.08, () => {
      b.box(4.2, 5, 0.4, "#ffffff", 0, 0, 0, [-0.1, 0, 0]);
      for (const [y, w] of [
        [4, 2.8],
        [3.2, 2],
        [2.4, 2.6],
      ])
        b.box(w, 0.26, 0.1, "#9fb0b0", (w - 3.2) / 2, y, 0.26 - y * 0.1 + 0.24);
      b.bar([-1.4, 1.2, 0.5], [-0.8, 0.6, 0.52], 0.34, "#2f9a4a");
      b.bar([-0.8, 0.6, 0.52], [0.5, 1.9, 0.42], 0.34, "#2f9a4a");
    });
    b.geo(new THREE.TorusGeometry(1.45, 0.32, 5, 14), INK, { p: [1.7, 6.5, 0.1] });
    g.geo(new THREE.CylinderGeometry(1.3, 1.3, 0.1, 14), C.glass, { p: [1.7, 6.5, 0.1], r: [Math.PI / 2, 0, 0] });
    b.bar([2.7, 5.4, 0.1], [4, 3.9, 0.1], 0.56, RED);
    someone(b, -2.6, 2.4, 0.4, "#8cc653");
  },
  // a filing cabinet as big as a house, with a drawer open
  records: (b) => {
    plot(b, "#e2a24b");
    const GREEN = "#2f8f55";
    b.box(6.4, 8.4, 4.4, "#27774a", 0, 0.26, -1.2);
    b.box(6.8, 0.36, 4.8, CREAM, 0, 8.66, -1.2);
    for (const [i, out] of [0, 0, 2.2].entries()) {
      const y = 0.66 + i * 2.7;
      b.box(5.7, 2.3, 0.3 + out, GREEN, 0, y, 1.1 + out / 2);
      b.box(2, 0.7, 0.1, "#ffffff", 0, y + 1.25, 1.3 + out);
      b.box(2.4, 0.3, 0.4, "#d8dee0", 0, y + 0.55, 1.4 + out);
      if (!out) continue;
      // what's in it
      for (let k = 0; k < 4; k++)
        b.box(4.9, 1.5, 0.22, ["#ffffff", SUN, "#ffffff", "#8fd0ff"][k], 0, y + 1.7, 0.9 + k * 0.52, [-0.12, 0, 0]);
    }
    someone(b, 3.9, 2.4, 3.6, "#d8488a");
  },
  // a shop, with what it sells in the window
  shop: (b, g) => {
    plot(b, "#e88a6a");
    b.box(8, 4.4, 4.2, "#ffe9c4", 0, 0.26, -1.2);
    b.box(8.4, 1.5, 0.4, RED, 0, 4.3, 1);
    b.box(8.6, 0.3, 4.7, "#b52c1f", 0, 4.66, -1.2);
    // a shirt over the door
    b.box(1.5, 1.8, 0.3, "#ffffff", 0, 5.6, 0.4);
    for (const s of [-1, 1]) b.box(0.8, 0.8, 0.3, "#ffffff", s * 1, 6.5, 0.4, [0, 0, s * -0.5]);
    b.box(0.5, 0.5, 0.1, "#1b4aad", 0.35, 6.4, 0.58);
    for (let i = 0; i < 8; i++)
      b.box(1.02, 0.2, 1.9, i % 2 ? "#ffffff" : RED, -3.57 + i * 1.02, 3.2, 1.7, [0.34, 0, 0]);
    g.box(3.4, 2, 0.14, C.glass, -1.8, 0.8, 0.96);
    g.box(1.5, 2.3, 0.14, C.glass, 2.2, 0.26, 0.96);
    for (const [x, c] of [
      [-2.7, "#1b4aad"],
      [-1.7, "#ffffff"],
      [-0.8, SUN],
    ] as const)
      b.box(0.7, 1, 0.12, c, x, 1.2, 1.06);
    // orders ready to go
    b.box(1.5, 1.2, 1.3, "#d3a467", -3.1, 0.26, 2.7);
    b.box(1.1, 0.9, 1, "#c08f52", -2.9, 1.46, 2.6);
    someone(b, 3.4, 2.6, 3.3, "#56c7e3");
  },
};

/** The ground it all stands on, with streets through it. */
export function city(b: Build) {
  b.box(66, GROUND, 32, PAVE, 9, 0, -9.4);
  // one street up beside the tower, and one between the rows
  b.box(3.8, 0.05, 32, TAR, 5.6, GROUND, -9.4);
  b.box(34.6, 0.05, 3.6, TAR, 24.7, GROUND, -8.6);
  for (let i = 0; i < 9; i++) b.box(0.22, 0.03, 1.5, CREAM, 5.6, GROUND + 0.05, -23.6 + i * 3.5);
  for (let i = 0; i < 9; i++) b.box(1.6, 0.03, 0.2, CREAM, 10 + i * 3.6, GROUND + 0.05, -8.6);
  for (const [x, z, s] of [
    [-20.5, -13, 1.25],
    [-8.6, -13.6, 1.4],
    [-20.8, -1.5, 1.05],
    [23, -13.2, 1.15],
    [35.4, -14.4, 1.4],
    [36.8, -20, 1.2],
    [8.6, -21.6, 1.1],
  ])
    b.at(x, GROUND, z, 0, () => tree(b, s));
  for (const [x, z] of [
    [-9, -2],
    [3, -1.4],
    [16.5, 3],
    [28.5, 3.4],
  ])
    b.at(x, GROUND, z, 0, () => bush(b, 1));
  // a car on its way somewhere
  b.at(19, GROUND + 0.05, -9.3, 0, () => {
    b.box(3, 0.8, 1.4, SUN, 0, 0.3, 0);
    b.box(1.7, 0.7, 1.24, "#2b3a44", -0.1, 1.1, 0);
    b.box(1.5, 0.14, 1.3, SUN, -0.1, 1.76, 0);
    for (const x of [-0.9, 0.9]) b.box(0.6, 0.6, 1.5, "#22282e", x, 0, 0);
  });
}
