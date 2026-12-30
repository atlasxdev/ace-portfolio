// Small scenes that a stop is built round: the seven steps of the journey, the Lamina depot and the two awards.
import * as THREE from "three";
import type { Build, Maker, Vec3 } from "./kit";
import { C, palm, tree, person, web } from "./things";

/** Letters and numbers, three pixels by five. */
const PIX: Record<string, string> = {
  H: "101101111101101",
  E: "111100110100111",
  L: "100100100100111",
  O: "111101101101111",
  1: "010110010010111",
  2: "111001111100111",
  3: "111001111001111",
  4: "101101111001001",
};
const pixels = (b: Build, word: string, s: number, c: string, x: number, y: number, z: number) => {
  const w = word.length * 4 - 1;
  [...word].forEach((ch, i) =>
    [...PIX[ch]].forEach((on, k) => {
      if (on !== "1") return;
      const px = x + (i * 4 + (k % 3) - w / 2 + 0.5) * s;
      b.box(s, s, 0.1, c, px, y + (4 - Math.floor(k / 3)) * s, z, [0, 0, 0], 0.02);
    }),
  );
};
// ── The road from Hello, World to now ──────────────────────────────────────
export const STEP: Maker[] = [
  (b) => {
    b.box(9.4, 0.4, 4.6, "#c08a50", 0, 3, 0);
    for (const x of [-4.2, 4.2]) for (const z of [-1.8, 1.8]) b.box(0.4, 3, 0.4, "#8a5a36", x, 0.2, z);
    b.box(5, 4.1, 3.4, "#dcc79a", -0.6, 3.6, -0.5);
    b.box(3, 2.8, 1.6, "#c9b384", -0.6, 4, -2.4);
    b.box(4.1, 3, 0.12, "#0f3b33", -0.6, 4.3, 1.2);
    pixels(b, "HELLO", 0.18, "#7dff9a", -0.6, 5.5, 1.24);
    b.box(0.34, 0.2, 0.1, "#7dff9a", -2.1, 4.8, 1.24);
    b.box(4, 0.26, 1.2, "#dcc79a", -0.6, 3.4, 1.7);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 2; j++) b.box(0.34, 0.12, 0.34, "#ffffff", -2.2 + i * 0.46, 3.64, 1.45 + j * 0.46);
    b.cyl(0.45, 0.4, 0.9, 8, C.red, 3.4, 3.4, 0.8);
  },
  (b) => {
    (
      [
        [-1.3, 4.2, "#b9d3de", "1"],
        [-4.1, 3.1, "#a9c7d4", "2"],
        [1.5, 2.3, "#c6dce5", "3"],
        [4.3, 1.7, C.yellow, "4"],
      ] as const
    ).forEach(([x, h, c, n]) => {
      b.box(2.7, h, 3, c, x, 0.3, 0);
      pixels(b, n, 0.26, n === "4" ? C.red : "#4c7486", x, h - 1.25, 1.55);
    });
    b.at(
      4.3,
      2,
      0,
      0,
      () => {
        person(b, "#5d6b7a", "#23242b");
        b.bar([0.25, 1.4, 0], [0.7, 2.3, 0.1], 0.2, "#5d6b7a");
        b.bar([-0.25, 1.4, 0], [-0.7, 2.3, 0.1], 0.2, "#5d6b7a");
      },
      1.9,
    );
    b.bar([-6.6, 0.3, -1.4], [-6.6, 7.2, -1.4], 0.2, C.chrome);
    b.quad([-6.5, 7.1, -1.4], [-6.5, 5.5, -1.4], [-3.6, 6, -1.4], [-3.6, 7.3, -1.4], C.blue);
  },
  (b) => {
    b.at(-3.4, 0.3, 0.4, 0.35, () => {
      for (const [x, z] of [
        [-1.3, 0.8],
        [1.3, 0.8],
        [0, -1.4],
      ])
        b.bar([0, 3.6, 0], [x, 0, z], 0.24, "#39444b");
      b.box(3.6, 2.4, 1.8, "#2b3238", 0, 3.7, 0);
      b.box(1.1, 0.5, 1, "#39444b", 0, 6.1, 0);
      b.geo(new THREE.CylinderGeometry(0.95, 1.05, 1.3, 9), "#39444b", { p: [0, 4.9, 1.4], r: [Math.PI / 2, 0, 0] });
      b.geo(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 9), "#8fd0e6", { p: [0, 4.9, 2.08], r: [Math.PI / 2, 0, 0] });
      b.box(0.4, 0.4, 0.1, C.red, 1.3, 5.4, 0.92);
    });
    b.at(3, 0.3, -0.2, -0.16, () => {
      b.box(5.6, 5.8, 0.4, "#fffdf6", 0, 0.3, 0);
      b.box(5.6, 1.2, 0.5, C.red, 0, 4.9, 0);
      for (const x of [-1.6, 1.6]) b.box(0.3, 0.9, 0.7, C.chrome, x, 5.7, 0);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++)
          b.box(
            0.74,
            0.74,
            0.5,
            [
              [1, 1],
              [3, 2],
              [2, 0],
              [4, 3],
            ].some(([p, q]) => p === i && q === j)
              ? C.yellow
              : "#d9e6ea",
            -1.96 + i * 0.98,
            0.65 + j * 1.02,
            0,
          );
    });
  },
  (b) => {
    (
      [
        ["#2352c9", 6.4, 0.1],
        [C.red, 5.8, -0.14],
        ["#2f9c95", 6.1, 0.06],
      ] as const
    ).forEach(([c, w, r], i) => {
      b.box(w, 1.05, 4.2, c, -0.6, 0.3 + i * 1.08, 0, [0, r, 0]);
      b.box(w - 0.3, 0.75, 4.25, "#fffdf4", -0.5, 0.45 + i * 1.08, 0.05, [0, r, 0]);
    });
    b.geo(new THREE.CylinderGeometry(1.75, 1.95, 1.5, 8), "#1c2f5e", { p: [-0.6, 4.3, 0] });
    b.geo(new THREE.BoxGeometry(5.4, 0.3, 5.4), "#24407c", { p: [-0.6, 5.2, 0], r: [0.06, Math.PI / 4, 0.04] });
    b.ball(0.3, C.yellow, -0.6, 5.5, 0);
    b.bar([-0.6, 5.5, 0], [2.3, 5.3, 1.6], 0.14, C.yellow);
    b.bar([2.3, 5.3, 1.6], [2.35, 3.4, 1.65], 0.14, C.yellow);
    b.cyl(0.12, 0.34, 0.9, 6, C.yellow, 2.35, 2.6, 1.65);
    b.geo(new THREE.CylinderGeometry(0.55, 0.55, 4, 8), "#fff6dd", { p: [4.6, 0.9, 1.6], r: [0, 0.4, Math.PI / 2] });
    b.geo(new THREE.CylinderGeometry(0.62, 0.62, 0.6, 8), C.red, { p: [4.6, 0.9, 1.6], r: [0, 0.4, Math.PI / 2] });
  },
  (b) => {
    b.at(-3, 0.5, -0.3, 0.16, () => web(b, 5.6, 5.8, "#a51f1a", "#2b3238", true));
    b.at(3.3, 0.5, 0.4, -0.18, () => web(b, 4.8, 5, "#2f9c95", "#ffd98a"));
    for (const [x, z] of [
      [-6.6, 2],
      [0.2, 2.9],
      [6.6, 2.4],
    ]) {
      b.box(1.2, 0.16, 1.2, "#e0641f", x, 0.3, z);
      b.geo(new THREE.ConeGeometry(0.5, 1.5, 7), "#f07a2c", { p: [x, 1.2, z] });
      b.cyl(0.3, 0.36, 0.3, 7, "#ffffff", x, 0.98, z);
    }
  },
  (b) => {
    b.at(-1.2, 0.3, 0.2, 0.18, () => {
      b.box(5.2, 7, 0.45, "#fffdf6", 0, 0.3, 0);
      b.box(5.2, 1.5, 0.52, "#2352c9", 0, 5.8, 0);
      b.box(1.4, 0.3, 0.6, "#0d2f3a", 0, 6.6, 0);
      b.box(2.9, 2.8, 0.55, "#cfe6ee", 0, 2.75, 0);
      b.box(1.7, 0.9, 0.62, "#5d6b7a", 0, 2.75, 0);
      b.box(1, 1.1, 0.66, "#d9a077", 0, 3.6, 0);
      b.box(1.15, 0.45, 0.72, "#17151a", 0, 4.6, 0);
      b.box(3.4, 0.4, 0.55, "#0d2f3a", 0, 1.85, 0);
      b.box(2.4, 0.26, 0.55, "#9fb0b5", 0, 1.25, 0);
      b.bar([-0.5, 6.9, 0], [-2.2, 10.6, -0.8], 0.36, C.red);
      b.bar([0.5, 6.9, 0], [2.2, 10.6, -0.8], 0.36, C.red);
    });
    b.at(4.9, 0.3, 1, 0, () => {
      b.cyl(0.9, 0.65, 1.3, 7, "#f7f3e6");
      for (let i = 0; i < 5; i++)
        b.bar(
          [0, 1.2, 0],
          [Math.cos(i * 1.26) * 1.4, 3 + (i % 2), Math.sin(i * 1.26) * 1],
          0.34,
          i % 2 ? "#4c9a3c" : "#6fb945",
        );
    });
  },
  (b) => {
    b.geo(new THREE.CylinderGeometry(3.6, 7.2, 2.8, 8), "#5fae4d", { p: [0, 1.6, -0.6] }, 0.12);
    b.geo(new THREE.CylinderGeometry(1.7, 3.7, 2.8, 7), "#3f9150", { p: [0.2, 4.3, -0.6] }, 0.12);
    b.geo(new THREE.CylinderGeometry(1.3, 1.8, 0.7, 7), "#c9d0c4", { p: [0.2, 6, -0.6] }, 0.1);
    for (const [x, y, z] of [
      [-4.2, 2.2, 1.6],
      [3.9, 2.4, 1.4],
      [-2.4, 3.9, 1.2],
    ])
      b.at(x, y, z, 0, () => tree(b, 0.62));
    b.at(
      -0.3,
      6.3,
      -0.5,
      0.1,
      () => {
        person(b, "#5d6b7a", "#23242b");
        b.bar([0.25, 1.4, 0], [0.85, 1.9, 0.1], 0.2, "#5d6b7a");
      },
      1.7,
    );
    b.bar([1.2, 6.2, -0.5], [1.2, 11.6, -0.5], 0.2, "#f7f3e6");
    b.quad([1.3, 11.4, -0.5], [1.3, 9.3, -0.5], [4.9, 9.9, -0.3], [4.6, 11.3, -0.3], C.yellow);
  },
];

// ── The Lamina depot, with its trucks ──────────────────────────────────────
export const lamina: Maker = (b, g) => {
  b.geo(new THREE.CylinderGeometry(13, 13.4, 0.7, 9), "#8cc653", { p: [0, -0.35, 0], s: [1, 1, 0.55] });
  b.box(20, 0.1, 5, "#7a7f8b", 0, 0, 4);
  b.box(9, 5, 5, "#f3ead6", -3.4, 0, -2.4);
  b.box(9.7, 0.6, 5.7, "#24407c", -3.4, 5, -2.4);
  g.box(3, 1.8, 0.14, C.glass, -5.4, 1.9, 0.14);
  b.box(1.7, 3, 0.16, "#24407c", -1.4, 0, 0.14);
  b.box(3.4, 0.9, 0.2, C.yellow, -3.4, 3.8, 0.2);
  const truck = (x: number, z: number, c: string, s: number) =>
    b.at(
      x,
      0,
      z,
      0,
      () =>
        g.at(
          x,
          0,
          z,
          0,
          () => {
            b.box(5.2, 3, 2.4, "#fffaf0", -1, 0.9, 0);
            b.box(5.24, 0.5, 2.44, c, -1, 1.3, 0);
            b.box(1.9, 2, 2.3, c, 2.7, 0.8, 0);
            g.box(0.1, 0.9, 1.9, C.glass, 3.68, 1.7, 0);
            g.box(1, 0.8, 0.1, C.glass, 2.9, 1.8, 1.18);
            b.box(7, 0.3, 2.2, "#2b3238", 0.1, 0.6, 0);
            for (const q of [-2.4, 2.6])
              for (const k of [-1, 1]) {
                b.geo(new THREE.CylinderGeometry(0.62, 0.62, 0.4, 9), "#23272b", {
                  p: [q, 0.62, k * 1.1],
                  r: [Math.PI / 2, 0, 0],
                });
                b.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 6), C.chrome, {
                  p: [q, 0.62, k * 1.1],
                  r: [Math.PI / 2, 0, 0],
                });
              }
          },
          s,
        ),
      s,
    );
  truck(5.6, 4, C.red, 1.15);
  truck(-5.6, 4.6, "#2f9c95", 1);
  b.at(
    0.4,
    0,
    1.6,
    0.2,
    () => {
      person(b, C.yellow, "#33415a");
      b.box(0.5, 0.65, 0.1, "#ffffff", 0.36, 0.9, 0.35);
    },
    1.5,
  );
  b.at(8.5, 0, -1.6, 0, () => tree(b, 1.3));
  b.at(5.6, 0, -2.8, 0, () => palm(b, 7, 1));
};

// ── Awards ─────────────────────────────────────────────────────────────────
const GOLD = "#ffc62e";
const GOLD2 = "#e59a12";
const plinth = (b: Build) => {
  b.geo(new THREE.CylinderGeometry(7.4, 7.8, 0.9, 10), "#fff1d2", { p: [0, 0.45, 0] });
  b.geo(new THREE.CylinderGeometry(5.6, 6, 0.9, 10), "#ffe0a3", { p: [0, 1.35, 0] });
  b.box(5, 2, 3.8, "#2a2230", 0, 1.8, 0);
  b.box(5.6, 0.45, 4.3, "#3a3042", 0, 1.7, 0);
  b.box(3.2, 1, 0.16, GOLD, 0, 2.3, 1.92);
};
export function cup(b: Build) {
  plinth(b);
  const q = [
    [1.8, 0],
    [1.6, 0.5],
    [0.6, 1.1],
    [0.55, 2.4],
    [1.5, 3.1],
    [2.9, 4.4],
    [3.4, 6.4],
    [3.5, 8.2],
    [3.1, 8.2],
    [2.9, 6.5],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  b.geo(new THREE.LatheGeometry(q, 9), GOLD, { p: [0, 3.8, 0] }, 0.13);
  b.geo(new THREE.CylinderGeometry(3.1, 3.1, 0.1, 9), GOLD2, { p: [0, 11.4, 0] });
  for (const s of [-1, 1]) {
    const p = [
      [3.2, 11.2],
      [5.2, 11],
      [5.7, 9.4],
      [4.6, 7.9],
      [2.7, 7.6],
    ];
    for (let i = 0; i < 4; i++) b.bar([s * p[i][0], p[i][1], 0], [s * p[i + 1][0], p[i + 1][1], 0], 0.6, GOLD2);
  }
  const star = (y: number, z: number, r: number, c: string, c2: string) => {
    for (let i = 0; i < 10; i++) {
      const a = (k: number): Vec3 => {
        const R = k % 2 ? r * 0.45 : r;
        const t = Math.PI / 2 + (k * Math.PI) / 5;
        return [Math.cos(t) * R, y + Math.sin(t) * R, z];
      };
      b.tri([0, y, z + r * 0.32], a(i), a(i + 1), i % 2 ? c : c2, 0.02);
      b.tri([0, y, z - r * 0.32], a(i + 1), a(i), GOLD2, 0.02);
    }
  };
  star(9.4, 3.6, 1.5, "#fffdf4", "#f3dfae");
  star(14.4, 0, 2.2, "#ffe27a", GOLD);
}
export function code(b: Build) {
  plinth(b);
  const y = 8.5;
  const t = 1.2;
  for (const s of [-1, 1]) {
    b.bar([s * 2.7, y + 3.3, 0], [s * 5.75, y + 0.2, 0], t, GOLD);
    b.bar([s * 5.75, y - 0.2, 0], [s * 2.7, y - 3.3, 0], t, GOLD2);
    b.geo(new THREE.CylinderGeometry(0.86, 0.86, t + 0.06, 6), "#f2ad20", {
      p: [s * 5.6, y, 0],
      r: [Math.PI / 2, 0, 0],
    });
  }
  b.bar([1.35, y + 4.3, 0], [-1.35, y - 3.4, 0], t, "#ffe27a");
  (
    [
      ["#fffaf0", -2.9],
      ["#e0382b", -1.45],
      ["#3a9bd6", 0],
      ["#2f9c55", 1.45],
      ["#ff8a2c", 2.9],
    ] as const
  ).forEach(([c, x], i) => b.box(1.38, 1.35, 1.8, c, x, 3.8, 0, [0, i % 2 ? 0.06 : -0.06, 0]));
}
