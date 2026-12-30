// What I do: a workshop with a machine for each service. Each looks like what it does, and runs when it's tapped.
import * as THREE from "three";
import type { Build, Maker, Vec3 } from "./kit";
import { word } from "./places";
import { yero } from "./store";
import { C, person } from "./things";

const PAVE = "#dcd3c0";
const CREAM = "#fff6e2";
const DARK = "#26343d";
const STEEL = "#aab6bb";
const KRAFT = "#d3a467";
const RED = "#d8392b";
const BLUE = "#2f6fd0";
const GREEN = "#3f9a4a";
const SUN = "#ffc22e";

/** A piece of a machine that moves. `at` says how far from its place it is, and how far it's tipped, u (0 to 1) of the way through a run. */
export type Moving = { make: Maker; at: (u: number) => [x: number, y: number, z: number, tip?: number] };
export type Machine = { base: Maker; moving: Moving[] };

const wave = (u: number, times = 1) => Math.sin(u * times * Math.PI);
const there = (u: number, a: number, b: number) => Math.min(1, Math.max(0, (u - a) / (b - a)));
/** Out, a wait, and back. */
const hold = (u: number) => there(u, 0.05, 0.25) * (1 - there(u, 0.8, 1));
/** Dropped from a height, and bounces twice. */
const drop = (u: number) => {
  if (u < 0.2) return there(u, 0, 0.2);
  const t = there(u, 0.2, 1);
  if (t < 0.4) return 1 - (t / 0.4) ** 2;
  if (t < 0.75) return 0.28 * (1 - ((t - 0.575) / 0.175) ** 2);
  return 0.08 * (1 - ((t - 0.875) / 0.125) ** 2);
};

const pad = (b: Build, color: string) => {
  b.box(5.5, 0.22, 4, CREAM, 0, 0, 0);
  b.box(5.1, 0.08, 3.6, color, 0, 0.2, 0);
};
const lines = (b: Build, x: number, y: number, z: number, w: number, n: number, gap: number, color: string) => {
  for (let i = 0; i < n; i++)
    b.box(i % 2 ? w * 0.66 : w, 0.14, 0.06, color, x - (i % 2 ? w * 0.17 : 0), y - i * gap, z);
};
const house = (b: Build, x: number, wall: string, roof: string) => {
  b.box(1.35, 1.3, 1.7, wall, x, 0.28, 0);
  b.gable(1.7, 0.9, 2.1, roof, x, 1.58, 0, wall);
  b.box(0.45, 0.7, 0.1, DARK, x, 0.28, 0.88);
};

export const MACHINES: Machine[] = [
  // a whole app: the server, the database on it, and the screen that lands on top
  {
    base: (b) => {
      pad(b, "#2458b8");
      b.box(3.7, 0.95, 2.3, DARK, 0, 0.28, 0);
      for (let i = 0; i < 4; i++) b.box(0.3, 0.2, 0.06, i % 3 ? "#59d98c" : SUN, -1.3 + i * 0.55, 0.65, 1.17);
      b.cyl(1.35, 1.35, 0.42, 10, "#35b27f", 0, 1.23, 0);
      b.cyl(1.35, 1.35, 0.42, 10, "#2a9468", 0, 1.68, 0);
    },
    moving: [
      {
        make: (b) => {
          b.at(0, 2.1, 0, 0, () => {
            b.box(3.6, 2.4, 0.26, "#ffffff", 0, 0, 0, [-0.22, 0, 0]);
            b.box(3.6, 0.46, 0.3, RED, 0, 1.96, -0.2, [-0.22, 0, 0]);
            b.box(1.2, 1.1, 0.1, BLUE, -0.95, 0.4, 0.2, [-0.22, 0, 0]);
            lines(b, 0.75, 1.3, 0.08, 1.5, 3, 0.36, "#9db0b8");
          });
        },
        at: (u) => [0, 2.7 * drop(u), 0],
      },
    ],
  },
  // two houses, and the letter that goes between them
  {
    base: (b) => {
      pad(b, "#0f7282");
      house(b, -1.75, "#ffd9a0", RED);
      house(b, 1.75, "#cfe3f5", BLUE);
      for (const z of [-0.42, 0.42]) b.box(2.3, 0.18, 0.16, STEEL, 0, 1, z);
      b.box(2.3, 0.12, 0.9, "#e6ecee", 0, 0.86, 0);
      b.box(0.3, 0.7, 0.5, STEEL, 0, 0.28, 0);
    },
    moving: [
      {
        make: (b) => {
          b.box(0.95, 0.62, 0.5, SUN, -0.62, 1.02, 0);
          b.tri([-1.08, 1.65, 0.27], [-0.16, 1.65, 0.27], [-0.62, 1.28, 0.27], CREAM);
        },
        at: (u) => [0.62 - 0.62 * Math.cos(u * 4 * Math.PI), 0.1 * Math.abs(wave(u, 8)), 0],
      },
    ],
  },
  // a belt that carries papers under a stamp
  {
    base: (b) => {
      pad(b, "#c2571a");
      b.box(4.8, 0.36, 1.5, DARK, 0, 0.85, 0);
      for (const s of [-1, 1]) {
        b.geo(new THREE.CylinderGeometry(0.34, 0.34, 1.5, 8), STEEL, { p: [s * 2.35, 1, 0], r: [Math.PI / 2, 0, 0] });
        for (const z of [-0.55, 0.55]) b.box(0.24, 0.6, 0.24, STEEL, s * 1.8, 0.28, z);
        b.box(0.32, 2.7, 0.32, SUN, 0, 0.28, s * 1.02);
      }
      b.box(0.5, 0.42, 2.5, SUN, 0, 2.95, 0);
    },
    moving: [
      {
        make: (b) => {
          for (const x of [-1.9, -0.5, 0.9]) {
            b.box(0.95, 0.07, 1.05, "#ffffff", x, 1.22, 0);
            b.box(0.55, 0.03, 0.12, "#9db0b8", x, 1.29, -0.25);
            b.box(0.55, 0.03, 0.12, "#9db0b8", x, 1.29, 0);
          }
        },
        at: (u) => [1.4 * ((u * 4) % 1), 0, 0],
      },
      {
        make: (b) => {
          b.box(0.85, 0.5, 0.85, RED, 0, 1.95, 0);
          b.box(0.28, 0.8, 0.28, STEEL, 0, 2.4, 0);
        },
        at: (u) => [0, -0.64 * Math.max(0, Math.sin(u * 8 * Math.PI - 1.2)), 0],
      },
    ],
  },
  // a drawer of cards, and the one you were looking for
  {
    base: (b) => {
      pad(b, "#2a7a3f");
      b.box(3.8, 1.7, 0.2, "#7e8f98", 0, 0.28, 1.05);
      b.box(3.8, 1.2, 0.2, "#7e8f98", 0, 0.28, -1.15);
      for (const s of [-1, 1]) b.box(0.2, 1.4, 2.3, "#6d7e87", s * 1.85, 0.28, -0.05);
      b.box(1.4, 0.5, 0.06, CREAM, 0, 1.1, 1.18);
      b.box(1, 0.16, 0.2, DARK, 0, 0.7, 1.22);
      for (const [i, c] of [CREAM, SUN, "#ffffff", "#9fd0ee", CREAM].entries())
        b.box(3.2, 1.55 + (i % 2) * 0.16, 0.1, c, 0, 0.4, -0.95 + i * 0.27);
    },
    moving: [
      {
        make: (b) => {
          b.box(3.1, 1.75, 0.14, "#ffffff", 0, 0.5, 0.55);
          b.box(3.1, 0.36, 0.16, GREEN, 0, 1.89, 0.55);
          b.ball(0.36, "#c98f63", -0.95, 1.2, 0.64, [1, 1.1, 0.4], 1);
          lines(b, 0.55, 1.4, 0.64, 1.5, 3, 0.32, "#9db0b8");
        },
        at: (u) => [0, 1.6 * hold(u), 0],
      },
    ],
  },
  // boxes in stock, and a cart
  {
    base: (b) => {
      pad(b, "#a62a68");
      for (const [x, y, z, s] of [
        [-1.75, 0.28, -0.6, 1.3],
        [-0.45, 0.28, -0.75, 1.15],
        [-1.2, 1.55, -0.65, 1.15],
      ] as const) {
        b.box(s, s, s, KRAFT, x, y, z);
        b.box(0.24, s + 0.02, s + 0.02, "#f1dfbd", x, y, z);
      }
      b.box(1.1, 0.66, 0.08, SUN, 1.5, 1.7, -1.1);
      b.box(0.14, 1.5, 0.14, STEEL, 1.5, 0.28, -1.14);
      lines(b, 1.5, 2.1, -1.05, 0.7, 2, 0.24, RED);
    },
    moving: [
      {
        make: (b) => {
          b.at(-0.7, 0.5, 0.95, 0, () => {
            b.box(1.9, 0.12, 1, "#e4ebee", 0, 0.32, 0);
            for (const z of [-0.5, 0.5])
              for (let i = 0; i < 5; i++) b.box(0.08, 0.72, 0.08, "#e4ebee", -0.85 + i * 0.42, 0.4, z);
            for (const x of [-0.92, 0.92]) b.box(0.08, 0.72, 1, "#e4ebee", x, 0.4, 0);
            for (const z of [-0.5, 0.5]) b.box(2, 0.12, 0.12, RED, 0, 1.08, z);
            b.bar([-0.95, 1.1, 0], [-1.45, 1.45, 0], 0.16, RED);
            b.box(0.75, 0.75, 0.7, KRAFT, -0.3, 0.42, 0);
            b.box(0.6, 0.6, 0.6, BLUE, 0.5, 0.42, 0);
            for (const x of [-0.65, 0.65]) for (const z of [-0.42, 0.42]) b.ball(0.17, DARK, x, 0, z, [1, 1, 0.6]);
          });
        },
        at: (u) => [1.75 * hold(u), 0.05 * Math.abs(wave(u, 9)), 0],
      },
    ],
  },
  // a hub, and the plugs that go into it
  {
    base: (b) => {
      pad(b, "#6b45b8");
      b.cyl(1.05, 1.2, 1.1, 8, DARK, 0, 0.28, 0);
      b.cyl(0.8, 0.8, 0.14, 8, SUN, 0, 1.38, 0);
      b.cyl(0.42, 0.42, 0.18, 8, CREAM, 0, 1.48, 0);
    },
    moving: [-1, 1].map((s) => ({
      make: (b) => {
        const color = s < 0 ? RED : "#35b27f";
        b.box(0.8, 0.62, 0.68, color, s * 2.15, 0.52, 0);
        for (const z of [-0.18, 0.18]) b.box(0.42, 0.12, 0.12, STEEL, s * 1.6, 0.78, z);
        b.bar([s * 2.5, 0.83, 0], [s * 2.62, 0.5, -1.4], 0.22, color);
      },
      at: (u: number) => [-s * 0.55 * hold(u), 0, 0] as [number, number, number],
    })),
  },
  // something that answers
  {
    base: (b) => {
      pad(b, "#3a4f8f");
      b.box(1, 0.4, 0.9, STEEL, -0.6, 0.28, 0);
      b.box(2.4, 1.75, 1.6, CREAM, -0.6, 0.62, 0);
      b.box(1.9, 1, 0.1, DARK, -0.6, 1.02, 0.81);
      for (const x of [-1.05, -0.15]) b.box(0.34, 0.42, 0.06, "#69e0f0", x, 1.34, 0.88);
      b.box(0.7, 0.13, 0.06, "#69e0f0", -0.6, 1.14, 0.88);
      for (const s of [-1, 1]) b.box(0.26, 0.7, 0.7, RED, -0.6 + s * 1.32, 1.1, 0);
      b.box(0.14, 0.6, 0.14, STEEL, -0.6, 2.36, 0);
      b.ball(0.26, SUN, -0.6, 3.1, 0);
    },
    moving: [
      {
        make: (b) => {
          b.box(2, 1.25, 0.24, "#ffffff", 1.6, 2.2, 0.5);
          b.tri([0.7, 2.22, 0.55], [1.3, 2.22, 0.55], [0.6, 1.7, 0.55], "#ffffff");
          for (const [i, c] of [RED, SUN, GREEN].entries()) b.box(0.34, 0.34, 0.1, c, 1.05 + i * 0.55, 2.65, 0.65);
        },
        at: (u) => [0, 0.55 * Math.abs(wave(u, 4)) * (1 - u * 0.4), 0, 0.09 * wave(u, 8) * (1 - u)],
      },
    ],
  },
  // from here to the flag, one driver
  {
    base: (b) => {
      pad(b, "#a8322a");
      b.box(5.1, 0.05, 1.7, "#59636a", 0, 0.27, 0.3);
      for (let i = 0; i < 5; i++) b.box(0.5, 0.03, 0.12, CREAM, -2 + i, 0.32, 0.3);
      b.box(0.16, 3, 0.16, STEEL, 2.15, 0.28, -0.95);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          b.box(0.36, 0.36, 0.08, (i + j) % 2 ? DARK : "#ffffff", 0.9 + i * 0.36, 2.1 + j * 0.36, -0.95);
    },
    moving: [
      {
        make: (b) => {
          b.box(1.6, 0.34, 1.1, BLUE, -1.4, 0.5, 0.3);
          b.box(0.75, 0.95, 1.05, BLUE, -0.72, 0.6, 0.3);
          b.box(0.1, 0.45, 0.85, "#cfeaf5", -0.32, 1, 0.3);
          b.box(0.95, 0.85, 0.9, KRAFT, -1.68, 0.82, 0.3);
          b.box(0.2, 0.87, 0.92, RED, -1.68, 0.82, 0.3);
          for (const x of [-1.85, -0.75])
            for (const z of [-0.25, 0.85])
              b.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.2, 8), DARK, { p: [x, 0.5, z], r: [Math.PI / 2, 0, 0] });
        },
        at: (u) => [2.3 * hold(u), 0.05 * Math.abs(wave(u, 10)), 0],
      },
    ],
  },
  // a table, the people who'll use it, and notes being taken
  {
    base: (b) => {
      pad(b, "#a35400");
      b.cyl(0.3, 0.45, 0.8, 7, "#8a5a2c", 0, 0.28, 0.2);
      b.cyl(1.35, 1.35, 0.2, 10, KRAFT, 0, 1.08, 0.2);
      b.box(0.85, 0.06, 1, "#ffffff", 0, 1.28, 0.3);
      b.box(0.85, 0.08, 0.2, RED, 0, 1.28, -0.12);
      b.at(-1.95, 0.28, 0.1, 0.9, () => person(b, BLUE, DARK), 1.1);
    },
    moving: [
      {
        make: (b) => b.bar([0.1, 1.36, 0.35], [0.55, 2.05, 0.15], 0.15, SUN),
        at: (u) => [0.2 * wave(u, 12), 0, 0.3 * u * (1 - there(u, 0.9, 1))],
      },
      {
        make: (b) => b.at(1.95, 0.28, 0.1, -0.9, () => person(b, "#d8488a", "#33415a"), 1.1),
        at: (u) => [0, 0.36 * Math.max(0, wave(u, 6)), 0],
      },
      {
        make: (b) => b.at(0, 0.28, -1.15, 0, () => person(b, GREEN, DARK), 1.1),
        at: (u) => [0, 0.36 * Math.max(0, -wave(u, 6)), 0],
      },
    ],
  },
];

/** Where they stand: two rows on a wide screen, three to a row on a tall one. */
export const MACHINE_AT = MACHINES.map((_, i) => ({
  wide: (i < 5 ? [-12.4 + i * 11, 0.3, -17.4] : [-7 + (i - 5) * 11, 0.3, 3]) as Vec3,
  tall: [((i % 3) - 1) * 9, 0.3, -14.6 + Math.floor(i / 3) * 9.4] as Vec3,
}));

/** The floor they stand on. */
export function floor(b: Build) {
  b.box(70, 0.3, 34, PAVE, 3.4, 0, -8);
  for (let i = 0; i < 6; i++) b.box(0.18, 0.02, 34, "#c6bba4", -20 + i * 10, 0.3, -8);
  b.box(70, 0.02, 0.18, "#c6bba4", 3.4, 0.3, -6);
}

/** The shed at its side, open at the front, with the tools on the wall. */
export function shed(b: Build) {
  const W = 12;
  const H = 8;
  b.box(W, H, 0.4, "#2f8a86", 0, 0, -3.4);
  for (const s of [-1, 1]) b.box(0.4, H, 6.6, "#27736f", s * (W / 2 - 0.2), 0, -0.2);
  // a board of tools
  b.box(8.6, 4, 0.2, "#e9cf9c", 0, 2.9, -3.1);
  for (const [x, c] of [
    [-3.4, RED],
    [-1.8, BLUE],
    [-0.2, SUN],
    [1.4, GREEN],
    [3, RED],
  ] as const) {
    b.box(0.34, 1.9, 0.16, x % 2 ? "#8a5a2c" : STEEL, x, 3.4, -2.92);
    b.box(1.1, 0.55, 0.24, c, x, 5.2, -2.9);
  }
  // a bench under it
  b.box(9, 0.4, 2, KRAFT, 0, 2, -2.2);
  for (const x of [-4, 4]) b.box(0.4, 2, 1.6, "#8a5a2c", x, 0, -2.2);
  b.box(1.5, 0.8, 1, RED, -2.6, 2.4, -2.2);
  b.box(1.2, 0.5, 0.9, BLUE, 2.4, 2.4, -2.2);
  for (let i = 0; i < 3; i++)
    b.geo(new THREE.TorusGeometry(0.95, 0.42, 6, 10), DARK, { p: [4, 0.45 + i * 0.75, 1.8], r: [Math.PI / 2, 0, 0] });
  yero(b, -W / 2 - 0.8, W / 2 + 0.8, [H + 0.1, 3.4], [H + 2.2, -4.2]);
  b.box(10.6, 2.6, 0.4, SUN, 0, H + 0.3, 3.7);
  word(b, "Workshop", 1.7, "#b3271b", 0, H + 0.75, 3.92, 9.4);
  for (const s of [-1, 1]) b.box(0.36, H, 0.36, C.red, s * (W / 2 - 0.3), 0, 3);
}
