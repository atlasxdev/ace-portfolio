// The town cinema, where the projects are showing: a poster each, on a wall that page text can lie on.
import * as THREE from "three";
import type { Build } from "./kit";
import { word } from "./places";
import { POSTERS_ACROSS, PROJECTS, stillOf } from "./road";
import { bush, C, person } from "./things";

const PAVE = "#dcd3c0";
const CREAM = "#fff6e2";
const WALL = "#f2dfb8";
const TEAL = "#1f6f78";
const RED = "#c62d1f";
const DARK = "#14323b";

/** How much of the wall a poster takes up, frame and all. */
const ACROSS = 12.4;
const DOWN = 10.6;
/** The foot of the lower row. */
const FOOT = 2.7;

/** A picture the browser would load anyway, at the size the wall needs. */
const small = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=384&q=75`;

export function cinema(b: Build, g: Build) {
  const wide = POSTERS_ACROSS * ACROSS;
  const half = wide / 2;
  const top = FOOT + DOWN * 2;

  b.box(wide + 9, 0.3, 13, PAVE, 0, 0, 1);
  b.box(wide + 3.4, top + 5, 9, WALL, 0, 0.3, -5.4);
  // stepped up in the middle, the way they built them in the thirties
  b.box(wide * 0.7, 2, 8, WALL, 0, top + 5.3, -5.6);
  b.box(wide * 0.42, 1.8, 7, WALL, 0, top + 7.3, -5.8);
  for (const [w, y] of [
    [wide + 4.2, top + 5.1],
    [wide * 0.7 + 0.8, top + 7.1],
    [wide * 0.42 + 0.8, top + 8.9],
  ])
    b.box(w, 0.44, 8.6, TEAL, 0, y, -5.3);
  for (const s of [-1, 1]) {
    b.box(1.9, top + 7.4, 1.6, TEAL, s * (half + 0.95), 0.3, -0.9);
    for (const x of [-0.45, 0.45]) b.box(0.28, top + 5.6, 0.2, CREAM, s * (half + 0.95) + x, 1.4, 0);
  }

  // the posters, each in a lit frame
  b.box(wide, top - 1.6, 0.4, DARK, 0, 1.8, -0.9);
  PROJECTS.forEach((project, i) => {
    const x = -half + ((i % POSTERS_ACROSS) + 0.5) * ACROSS;
    const y = FOOT + (Math.floor(i / POSTERS_ACROSS) ? 0 : DOWN);
    b.box(ACROSS - 0.6, DOWN - 0.6, 0.3, C.yellow, x, y, -0.6);
    b.box(ACROSS - 1.1, DOWN - 1.1, 0.2, "#fffaf0", x, y + 0.25, -0.44);
    // its name and a line about it, too small to read from the road
    b.box(6.4, 0.6, 0.08, DARK, x - 1.9, y + 2.7, -0.3);
    for (const [k, long] of [
      [0, 9],
      [1, 6.6],
    ])
      b.box(long, 0.34, 0.08, "#9fb0b0", x - 5.1 + long / 2, y + 1.9 - k * 0.7, -0.3);
    const w = ACROSS - 1.1;
    const h = w / 2;
    (b.pics ||= []).push({
      sheet: small(stillOf(project)),
      c: 0,
      r: 0,
      cols: 1,
      rows: 1,
      // the stills are 16:9 and the frames are 2:1
      trim: (1 - 16 / 9 / 2) / 2,
      w,
      h,
      clear: false,
      m: b.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y + DOWN - 0.85 - h / 2, -0.3)),
    });
    for (const k of [-0.42, -0.14, 0.14, 0.42])
      g.ball(0.16, C.glass, x + k * ACROSS, y + DOWN - 0.32, -0.35, [1, 1, 1], 0, 0);
  });
  b.pin("posters", wide, DOWN * 2, 0, FOOT - 0.3, -0.24);

  // the marquee, over the way in
  const sign = wide * 0.7;
  b.box(sign, 5, 4.4, RED, 0, top + 0.5, 1.2);
  b.box(sign - 1.5, 3.7, 0.24, "#fffaf0", 0, top + 1.15, 3.4);
  for (let i = 0; i <= 26; i++)
    for (const y of [top + 0.82, top + 5.18])
      g.ball(0.17, C.glass, (i / 26 - 0.5) * (sign - 0.6), y, 3.5, [1, 1, 1], 0, 0);
  word(b, "Cine Ace", 2.6, RED, 0, top + 1.7, 3.54, sign - 6);
  b.pin("marquee", sign - 1.7, 3.5, 0, top + 1.25, 3.62);
  // a reel at each end of it
  for (const s of [-1, 1]) {
    const x = s * (sign / 2 + 3);
    const y = top + 3;
    const ring = (r: number, d: number, c: string, z: number, cx = x, cy = y) =>
      b.geo(new THREE.CylinderGeometry(r, r, d, 12), c, { p: [cx, cy, z], r: [Math.PI / 2, 0, 0] }, 0.03);
    ring(2.3, 0.7, C.dark, 0.2);
    ring(1.95, 0.2, "#c9d3d8", 0.6);
    ring(0.4, 0.3, C.dark, 0.7);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ring(0.45, 0.24, C.dark, 0.66, x + Math.cos(a) * 1.15, y + Math.sin(a) * 1.15);
    }
  }

  // a red carpet, and people picking what to see
  b.box(9, 0.12, 9, RED, 0, 0.3, 3);
  for (const [x, z, r, shirt, pants] of [
    [-17, 4.6, 2.7, "#56c7e3", "#24386f"],
    [-15.4, 5, 3.5, C.yellow, "#5b4a86"],
    [-2.6, 5.4, 3, "#e5573f", "#24386f"],
    [6.6, 4.4, 2.8, "#8cc653", "#33415a"],
    [16.4, 5, 3.4, "#ffffff", "#1f6f78"],
    [18, 4.5, 2.8, "#ff8a2c", "#24386f"],
  ] as const)
    b.at(x, 0.3, z, r, () => person(b, shirt, pants), 1.15);
  for (const s of [-1, 1]) b.at(s * (half + 3), 0.3, 3.4, 0, () => bush(b, 1.5));
}
