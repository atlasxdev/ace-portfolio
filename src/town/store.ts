// The sari-sari store, where the tools are. Page text lies on its shelves, so `.store` in work.css has the same sizes.
import * as THREE from "three";
import { POST, SHELVES, WIDE } from "@/data/shelves";
import { type Build, rr } from "./kit";
import { word } from "./places";
import { bush, C, person } from "./things";
import { cloth } from "./wind";

const PAVE = "#dcd3c0";
const CREAM = "#fff6e2";
const WOOD = "#c98d4a";
const WOOD2 = "#94602f";
const WALL = "#1c6d72";
const WALL2 = "#f0dfb8";
const IRON = "#eef3f1";
const YERO = ["#b9c4c8", "#9eabb0"];
const RUST = ["#a9623a", "#b87a4d", "#8f5535"];
/** What's in the packs that hang up, by the colour. */
const PACKS = ["#d8392b", "#2f6fd0", "#ffc22e", "#3f9a4a", "#e8703a", "#d8488a", "#f3ead2", "#2aa3b5"];

/** A shelf, its signboard, and the wall under the counter, in units of the town. */
const SHELF = 4.2;
const BOARD = 0.95;
const COUNTER = 3.9;
const FOOT = 0.9;
const HALF = WIDE / 2;
/** Where the window is that you'd buy from. */
export const WINDOW = HALF + 4.4;

/** What a group's tools come in. Each is `w` wide and stands on the shelf at y, behind its label. */
type Pack = (b: Build, x: number, y: number, w: number, color: string) => void;
const TALL = 2.95;
const Z = -0.8;
const round = (b: Build, r: number, h: number, color: string, x: number, y: number, top = r) =>
  b.geo(new THREE.CylinderGeometry(top, r, h, 10), color, { p: [x, y + h / 2, Z], s: [1, 1, 0.42] }, 0.04);

const PACKED: Pack[] = [
  // a garapon with a red lid
  (b, x, y, w, color) => {
    round(b, w / 2, TALL - 0.75, color, x, y);
    round(b, w / 2, 0.3, "#d6ecec", x, y + TALL - 0.75, w / 2 - 0.35);
    round(b, w / 2 - 0.2, 0.5, "#d8392b", x, y + TALL - 0.45);
  },
  // a sachet, crimped at both ends
  (b, x, y, w, color) => {
    b.box(w, TALL - 0.5, 0.3, color, x, y + 0.2, Z);
    for (const e of [0, TALL - 0.5]) b.box(w + 0.1, 0.42, 0.14, "#dfe7ea", x, y + e, Z);
    b.box(0.6, 0.16, 0.2, "#33444a", x, y + TALL - 0.36, Z);
  },
  // a tin
  (b, x, y, w, color) => {
    round(b, w / 2, TALL - 0.3, color, x, y);
    for (const e of [0, TALL - 0.55]) round(b, w / 2 + 0.08, 0.32, "#cfd8db", x, y + e);
    b.box(1, 0.1, 0.5, "#8d9a9f", x, y + TALL - 0.24, Z);
  },
  // three bottles of softdrinks
  (b, x, y, w, color) => {
    for (const k of [-1, 0, 1]) {
      const at = x + (k * w) / 3.1;
      round(b, w / 6.4, TALL - 1.1, color, at, y);
      round(b, w / 6.4, 0.5, color, at, y + TALL - 1.1, 0.24);
      round(b, 0.24, 0.42, color, at, y + TALL - 0.6);
      round(b, 0.34, 0.24, "#ffc22e", at, y + TALL - 0.24);
    }
  },
  // a box with its flap up
  (b, x, y, w, color) => {
    b.box(w, TALL - 0.5, 1, color, x, y, Z);
    b.box(w, 0.5, 0.12, "#e9c48e", x, y + TALL - 0.5, Z - 0.4, [-0.3, 0, 0]);
    b.box(w, 0.16, 1.02, "#ffffff", x, y + TALL - 0.85, Z);
  },
  // a bag of chichirya
  (b, x, y, w, color) => {
    b.geo(new THREE.SphereGeometry(1, 8, 5), color, { p: [x, y + TALL / 2, Z], s: [w / 1.9, TALL / 2.15, 0.6] });
    for (const e of [0, TALL - 0.42]) b.box(w * 0.94, 0.42, 0.16, "#ffd84a", x, y + e, Z);
  },
];
/** Which of those each group has, in the order the shelves fill up: no two beside each other are alike. */
const KIND = [0, 2, 1, 3, 4, 5, 0, 4, 1];

/** Corrugated iron between two edges, with some of it gone to rust. */
export function yero(b: Build, x0: number, x1: number, low: [y: number, z: number], high: [y: number, z: number]) {
  const n = Math.round((x1 - x0) / 0.62);
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * w;
    const up = i % 2 ? 0.16 : 0;
    const up2 = i % 2 ? 0 : 0.16;
    const old = Math.sin(i * 0.7) + Math.sin(i * 0.23 + 2) > 1.15;
    // rust begins at the bottom edge and works its way up
    const k = old ? rr(0.25, 0.75) : 0;
    const at = (t: number): [number, number] => [low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t];
    const strip = (t0: number, t1: number, color: string) => {
      const [y0, z0] = at(t0);
      const [y1, z1] = at(t1);
      b.quad([x, y0 + up, z0], [x + w, y0 + up2, z0], [x + w, y1 + up2, z1], [x, y1 + up, z1], color, 0.05);
    };
    if (k) strip(0, k, RUST[i % 3]);
    strip(k, 1, YERO[i % 2]);
  }
}

/** Iron bars over a window. */
function bars(b: Build, x: number, y: number, w: number, h: number, z: number) {
  const n = Math.round(w / 0.85);
  for (let i = 0; i <= n; i++) b.box(0.13, h, 0.13, IRON, x - w / 2 + (i * w) / n, y, z);
  const m = Math.max(1, Math.round(h / 1.7));
  for (let i = 0; i <= m; i++) b.box(w, 0.13, 0.13, IRON, x, y + (i * h) / m, z);
}

/** Sachets in a strip, hung from the top. */
function hung(b: Build, x: number, top: number, long: number, color: string, z: number) {
  for (let k = 0; k < long; k++) {
    b.box(1.02, 0.86, 0.14, color, x, top - 0.9 - k * 0.94, z);
    b.box(0.6, 0.3, 0.05, color === "#f3ead2" ? "#d8392b" : CREAM, x, top - 0.62 - k * 0.94, z + 0.09);
  }
}

/** A crate of softdrinks. */
function crate(b: Build, x: number, y: number, z: number, color: string) {
  b.box(3.6, 1.5, 2.4, color, x, y, z);
  b.box(3, 0.4, 0.1, CREAM, x, y + 0.6, z + 1.2);
  for (let i = 0; i < 4; i++)
    for (const d of [-0.55, 0.55]) {
      const at = x - 1.25 + i * 0.83;
      b.cyl(0.16, 0.3, 0.7, 6, "#4a2413", at, y + 1.5, z + d);
      b.cyl(0.2, 0.2, 0.14, 6, "#ffc22e", at, y + 2.2, z + d);
    }
}

export function store(b: Build, g: Build) {
  const sill = FOOT + COUNTER;
  const top = sill + SHELVES.length * SHELF;
  const left = -HALF - 2.6;
  const right = WINDOW + 4;
  const mid = (left + right) / 2;
  const long = right - left;
  /** The bottom of the roof. */
  const eave = top + 3.3;

  b.box(long + 12, 0.3, 13, PAVE, mid, 0, 1);
  // the house it's the front of: hollow blocks, painted as far as the paint went
  b.box(long, eave + 1.6, 6, WALL2, mid, 0.3, -8.2);
  b.box(long, 4.4, 0.6, WALL2, mid, top + 0.4, -2.6);
  for (const [x, w] of [
    [left + 0.9, 1.8],
    [right - 0.7, 1.4],
  ])
    b.box(w, eave - 0.3, 3, WALL2, x, 0.3, -1.4);
  for (let y = 0; y < 6; y++)
    for (const [x, s] of [
      [left + 0.9, 1],
      [right - 0.7, 0],
    ])
      if ((y + s) % 3) b.box(1.3, 0.75, 0.1, "#b7b3a6", x, sill + 1.2 + y * 3.1 + s, 0.14);

  // the shelves: a bay for each group, with its own colour behind it, its own signboard and its own kind of goods
  b.box(WIDE + 0.8, top - sill, 0.4, "#33241a", 0, sill, -2.2);
  let kind = 0;
  SHELVES.forEach((bays, i) => {
    const y = top - (i + 1) * SHELF;
    b.box(WIDE + 0.8, 0.4, 2.4, WOOD, 0, y, -1);
    for (const { group, x, w, shade } of bays) {
      const from = -HALF + x;
      const deep = "#" + new THREE.Color(shade).multiplyScalar(0.62).getHexString();
      b.box(w, SHELF - 0.4, 0.2, deep, from + w / 2, y + 0.4, -1.95);
      b.box(w, BOARD, 0.3, shade, from + w / 2, y + SHELF - BOARD, -0.02);
      const goods = "#" + new THREE.Color(shade).lerp(new THREE.Color("#fff"), 0.16).getHexString();
      const pack = PACKED[KIND[kind++ % KIND.length]];
      const each = w / group.items.length;
      group.items.forEach((_, k) => {
        const at = from + (k + 0.5) * each;
        pack(b, at, y + 0.4, each - 0.5, goods);
        // its label, blank until you're near enough to read
        b.box(each - 0.95, 2.2, 0.08, "#fffaf0", at, y + 0.5, -0.16);
        b.box(each - 2.4, 0.26, 0.05, "#33474c", at, y + 0.95, -0.1);
        b.box(1, 0.8, 0.05, shade, at, y + 1.6, -0.1);
      });
      // the post that ends it
      if (from + w < HALF - 0.5) b.box(POST - 0.5, SHELF, 1.9, WOOD2, from + w + POST / 2, y, -0.75);
    }
    // jars of sweets where a shelf isn't full
    const { x, w } = bays[bays.length - 1];
    for (let at = x + w + POST + 0.9; at < WIDE - 0.7; at += 2) {
      const c = PACKS[Math.round(at) % 5];
      b.cyl(0.85, 0.85, 1.7, 8, c, at - HALF, y + 0.4, -0.7);
      b.cyl(0.85, 0.85, 0.4, 8, "#d6ecec", at - HALF, y + 2.1, -0.7);
      b.cyl(0.92, 0.92, 0.4, 8, "#c62d1f", at - HALF, y + 2.5, -0.7);
    }
  });
  for (const s of [-1, 1]) b.box(0.9, top - sill + 0.5, 2.6, WOOD2, s * (HALF + 0.45), sill, -0.8);

  // the painted wall under it, and the ledge you lean on
  b.box(long, sill - 0.7, 3, WALL, mid, 0.3, -1.4);
  b.box(long + 0.3, 0.5, 3.2, "#12484d", mid, 0.3, -1.4);
  b.box(long + 1, 0.45, 3.9, WOOD, mid, sill - 0.45, -1.2);
  b.pin("store", WIDE, top - FOOT, 0, FOOT, 0.34);

  // the window, with its bars and a gap at the bottom to be handed things through
  const wide = 6;
  b.box(wide, top - sill, 0.3, "#3a2a1e", WINDOW, sill, -4.8);
  for (let i = 0; i < 4; i++) {
    b.box(wide, 0.25, 1.2, WOOD2, WINDOW, sill + 7.2 + i * 3.1, -3.6);
    for (let k = 0; k < 5; k++)
      b.box(
        0.9,
        1.5 + (k % 2) * 0.4,
        0.8,
        PACKS[(i * 3 + k) % 8],
        WINDOW - 2.3 + k * 1.15,
        sill + 7.45 + i * 3.1,
        -3.6,
      );
  }
  bars(b, WINDOW, sill + 6.4, wide, top - sill - 6.4, 0.1);
  for (const s of [-1, 1]) b.box(0.5, top - sill, 0.6, WOOD, WINDOW + s * (wide / 2 + 0.1), sill, 0);
  b.box(wide + 0.7, 0.5, 0.6, WOOD, WINDOW, sill + 6.1, 0.05);
  // sweets on the ledge
  for (const [dx, c] of [
    [-2.2, "#d8488a"],
    [2.3, "#3f9a4a"],
  ] as const) {
    b.cyl(0.62, 0.62, 1.1, 8, c, WINDOW + dx, sill, 0);
    b.cyl(0.66, 0.66, 0.3, 8, "#c62d1f", WINDOW + dx, sill + 1.1, 0);
  }

  // rows of sachets along the front, from a pole
  b.bar([left + 0.6, eave - 0.35, 0.9], [right - 0.4, eave - 0.35, 0.9], 0.26, "#c9a55c");
  const loose = (_x: number, y: number) => cloth(Math.max(0, eave - 0.5 - y) * 0.06);
  for (let i = 0, x = left + 1.4; x < right - 1; x += 1.22, i++) {
    const long = 2 + (Math.sin(i * 1.9) > 0.2 ? 1 : 0);
    b.alive(() => hung(b, x, eave - 0.4, long, PACKS[Math.floor(i / 2.4) % 8], 0.9), loose);
  }

  // the roof: a sheet of yero out over the front on two sticks, and the rest of it behind
  yero(b, left - 1.6, right + 1.6, [eave + 0.4, 5.2], [eave + 1.9, -0.6]);
  yero(b, left - 1, right + 1, [eave + 1.4, -0.8], [eave + 6.4, -9]);
  b.box(long + 3.2, 0.34, 0.3, WOOD2, mid, eave + 0.1, 5);
  for (const x of [left - 1, right + 1]) b.bar([x, 0.3, 5], [x, eave + 0.3, 5], 0.42, WOOD2);
  // what keeps the sheets down in a typhoon
  for (const x of [-20, -13, 21])
    b.geo(new THREE.TorusGeometry(1.25, 0.5, 5, 9), "#2c2f33", { p: [x, eave + 3.4, -3.2], r: [1.05, 0, 0] });

  // its name, on a board the softdrinks company paid for
  const by = eave + 1.2;
  b.box(33, 4.6, 0.5, "#c62d1f", mid - 1, by, 1.6);
  b.box(33.6, 0.35, 0.6, CREAM, mid - 1, by + 4.6, 1.6);
  b.box(33.6, 0.35, 0.6, CREAM, mid - 1, by - 0.3, 1.6);
  word(b, "Ace Sari-sari Store", 2.7, "#fff6e2", mid - 1, by + 0.95, 1.86, 29);
  for (const x of [mid - 13, mid + 11]) b.bar([x, by, 1.3], [x, by + 3, -2.4], 0.24, WOOD2);

  // out in front, to the sides so the words stay clear
  crate(b, WINDOW + 1.6, 0.3, 2.6, "#c62d1f");
  crate(b, WINDOW + 1.9, 1.8, 2.5, "#e9b41f");
  b.at(right + 3.2, 0.3, 3.4, -0.5, () => {
    // a monobloc chair
    b.box(2.2, 0.25, 2.1, "#4fa3d8", 0, 1.8, 0);
    b.box(2.2, 2.3, 0.25, "#4fa3d8", 0, 2, -0.95, [-0.14, 0, 0]);
    for (const x of [-0.95, 0.95]) for (const z of [-0.85, 0.85]) b.box(0.25, 1.8, 0.25, "#3f8bbd", x, 0, z);
  });
  b.at(left - 0.6, 0.2, 2.6, 0, () => bush(b, 1.1));
  for (const x of [left + 2, 0, WINDOW]) g.ball(0.42, C.glass, x, eave - 0.9, 2.6, [1, 1.15, 1], 0, 0);
}

/** The one who minds it. */
export function tindera(b: Build) {
  person(b, "#d8488a", "#33415a");
  b.box(0.44, 0.7, 0.08, CREAM, 0, 0.6, 0.2);
}
