// The signpost at the end of the road. Page text lies on its boards, so `.signs` in paper.css has the same sizes.
import * as THREE from "three";
import type { Build } from "./kit";
import { bush, C, rock } from "./things";

const WOOD = "#b57c42";
const DARK = "#8f5d2d";

/** Where the lowest board starts. */
const FOOT = 2.4;
const TALL = 3;
const GAP = 0.5;

/** The boards from the top: where each one begins and ends, how tall it is, and which way it points. */
const BOARDS: [from: number, to: number, tall: number, points: -1 | 0 | 1, color: string][][] = [
  [[-14, 14, 8.6, 0, "#c62d1f"]],
  [[-10, 14, TALL, 1, C.yellow]],
  [[-14, 10, TALL, -1, "#1b4aad"]],
  [[-10, 14, TALL, 1, "#fffaf0"]],
  [
    [-14, -0.4, TALL, -1, "#1f827b"],
    [0.4, 14, TALL, 1, "#14323b"],
  ],
];
const HIGH = BOARDS.reduce((sum, [[, , tall]]) => sum + tall + GAP, -GAP);

/** Where each board is, from the top one down, for whoever writes on them. */
export const boards = () => {
  let y = FOOT + HIGH;
  return BOARDS.flatMap((row) => {
    const tall = row[0][2];
    y -= tall;
    const at = y;
    y -= GAP;
    return row.map(([from, to]) => ({ from, to, y: at, tall }));
  });
};

export function signpost(b: Build) {
  b.geo(new THREE.CylinderGeometry(9, 9.6, 0.4, 9), "#8cc653", { p: [0, 0.1, -0.6], s: [1.3, 1, 0.5] }, 0.05);
  b.box(1.5, HIGH + 3.4, 1.3, WOOD, 0, 0.2, -1.2);
  b.box(1.9, 0.5, 1.7, DARK, 0, HIGH + 3.6, -1.2);
  b.geo(new THREE.ConeGeometry(1.1, 1.2, 4), C.yellow, { p: [0, HIGH + 4.7, -1.2], r: [0, Math.PI / 4, 0] });
  b.ball(1, "#aeb3a6", -1.2, 0.5, 0.2, [1.3, 0.7, 1]);

  let y = FOOT + HIGH;
  for (const row of BOARDS) {
    const tall = row[0][2];
    y -= tall;
    for (const [from, to, , points, color] of row) {
      const tip = 1.5;
      const shape = new THREE.Shape();
      const l = points < 0 ? from + tip : from;
      const r = points > 0 ? to - tip : to;
      shape.moveTo(l, 0);
      shape.lineTo(r, 0);
      if (points > 0) shape.lineTo(to, tall / 2);
      shape.lineTo(r, tall);
      shape.lineTo(l, tall);
      if (points < 0) shape.lineTo(from, tall / 2);
      shape.closePath();
      b.geo(new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }), color, { p: [0, y, -0.5] }, 0.03);
      if (points)
        for (const x of [-0.5, 0.5])
          b.box(0.24, 0.24, 0.1, DARK, points > 0 && from > 0 ? from + 0.8 : x, y + tall / 2, 0);
    }
    y -= GAP;
  }
  b.pin("signs", 28, HIGH, 0, FOOT, 0.06);
  b.at(-9, 0.2, 1.8, 0, () => bush(b, 1.3));
  b.at(8.4, 0.2, 2.2, 0, () => bush(b, 1));
  b.at(11, 0.1, 1.2, 0, () => rock(b, 0.8));
}
