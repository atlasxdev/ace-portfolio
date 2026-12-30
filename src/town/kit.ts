// Small kit for building flat-shaded, vertex-coloured geometry.
import * as THREE from "three";

export type Vec3 = [number, number, number];

/** Draws one thing at the builder's origin: `b` is painted, `g` is glass (its faces light up at night). */
export type Maker = (b: Build, g: Build) => void;

/** A surface that page text can be laid on: its four corners, clockwise from top left. */
export type Pin = { name: string; at: THREE.Vector3[] };

/** A picture on a board: one cell (column c, row r) of a sheet of cols by rows. */
export type Pic = {
  sheet: string;
  c: number;
  r: number;
  cols: number;
  rows: number;
  /** How much of its height to leave out, top and bottom. */
  trim?: number;
  w: number;
  h: number;
  /** The sheet has see-through parts. */
  clear: boolean;
  /** Where it hangs. */
  m: THREE.Matrix4;
};

/** Where a piece of geometry goes: position, rotation, scale. */
type Put = { p?: Vec3; r?: Vec3; s?: Vec3 };

// One seed for the whole town: every call to `rnd` moves everything drawn after it.
let seed = 11;
export const reseed = (n: number) => {
  seed = n;
};
/** Builds something without moving anything drawn after it. */
export const aside = (build: () => void) => {
  const keep = seed;
  build();
  seed = keep;
};
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const rr = (a: number, b: number) => a + (b - a) * rnd();
export const pick = <T>(a: readonly T[]): T => a[(rnd() * a.length) | 0];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const h2 = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth value noise from 0 to 1. It doesn't touch the seed. */
export const noise = (x: number, z: number) => {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const f = x - i;
  const g = z - j;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v);
};

const tmpC = new THREE.Color();
export class Build {
  pos: number[] = [];
  col: number[] = [];
  m = new THREE.Matrix4();
  pics?: Pic[];
  pins?: Pin[];
  /** How each corner moves by itself, for the ones that do: see wind.ts. */
  stir: number[] = [];

  at(x: number, y: number, z: number, ry: number, fn: () => void, s = 1) {
    const keep = this.m.clone();
    this.m.multiply(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
        new THREE.Vector3(s, s, s),
      ),
    );
    fn();
    this.m = keep;
    return this;
  }
  /** Builds something that moves by itself. `by` says how, from where each corner is in it. */
  alive(build: () => void, by: (x: number, y: number, z: number) => number) {
    const from = this.pos.length / 3;
    build();
    while (this.stir.length < from) this.stir.push(0);
    const back = this.m.clone().invert();
    const v = new THREE.Vector3();
    for (let i = from; i < this.pos.length / 3; i++) {
      v.fromArray(this.pos, i * 3).applyMatrix4(back);
      this.stir[i] = by(v.x, v.y, v.z);
    }
    return this;
  }
  paint(color: string, jit: number) {
    tmpC.set(color);
    const k = 1 + (rnd() - 0.5) * 2 * jit;
    for (let i = 0; i < 3; i++) this.col.push(tmpC.r * k, tmpC.g * k, tmpC.b * k);
  }
  tri(a: Vec3, b: Vec3, c: Vec3, color: string, jit = 0.06) {
    for (const p of [a, b, c]) {
      const v = new THREE.Vector3(...p).applyMatrix4(this.m);
      this.pos.push(v.x, v.y, v.z);
    }
    this.paint(color, jit);
  }
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: string, jit = 0.05) {
    this.tri(a, b, c, color, jit);
    this.tri(a, c, d, color, jit);
  }
  geo(g: THREE.BufferGeometry, color: string, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] }: Put = {}, jit = 0.05) {
    const n = g.index ? g.toNonIndexed() : g;
    const a = n.attributes.position;
    const m = this.m
      .clone()
      .multiply(
        new THREE.Matrix4().compose(
          new THREE.Vector3(...p),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
          new THREE.Vector3(...s),
        ),
      );
    const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      if (i % 3 === 2) this.paint(color, jit);
    }
    return this;
  }
  /** y is the bottom of the box. */
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, r: Vec3 = [0, 0, 0], jit = 0.035) {
    return this.geo(new THREE.BoxGeometry(w, h, d), color, { p: [x, y + h / 2, z], r }, jit);
  }
  cyl(
    rt: number,
    rb: number,
    h: number,
    seg: number,
    color: string,
    x = 0,
    y = 0,
    z = 0,
    r: Vec3 = [0, 0, 0],
    jit = 0.05,
  ) {
    return this.geo(new THREE.CylinderGeometry(rt, rb, h, seg), color, { p: [x, y + h / 2, z], r }, jit);
  }
  ball(rad: number, color: string, x: number, y: number, z: number, s: Vec3 = [1, 1, 1], detail = 0, jit = 0.09) {
    const g = new THREE.IcosahedronGeometry(rad, detail);
    return this.geo(g, color, { p: [x, y, z], r: [rr(0, 3), rr(0, 3), 0], s }, jit);
  }
  /** Gable roof: ridge along x, sitting with its eaves at y. */
  gable(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, end = color) {
    const a = w / 2;
    const b = d / 2;
    const f = (px: number, py: number, pz: number): Vec3 => [x + px, y + py, z + pz];
    this.quad(f(-a, 0, b), f(a, 0, b), f(a, h, 0), f(-a, h, 0), color);
    this.quad(f(a, 0, -b), f(-a, 0, -b), f(-a, h, 0), f(a, h, 0), color);
    this.tri(f(a, 0, b), f(a, 0, -b), f(a, h, 0), end);
    this.tri(f(-a, 0, -b), f(-a, 0, b), f(-a, h, 0), end);
    this.quad(f(-a, 0, -b), f(a, 0, -b), f(a, 0, b), f(-a, 0, b), color);
    return this;
  }
  /** Hip roof. */
  hip(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) {
    const a = w / 2;
    const b = d / 2;
    const c = a - b * 0.9;
    const f = (px: number, py: number, pz: number): Vec3 => [x + px, y + py, z + pz];
    this.quad(f(-a, 0, b), f(a, 0, b), f(c, h, 0), f(-c, h, 0), color);
    this.quad(f(a, 0, -b), f(-a, 0, -b), f(-c, h, 0), f(c, h, 0), color);
    this.tri(f(a, 0, b), f(a, 0, -b), f(c, h, 0), color);
    this.tri(f(-a, 0, -b), f(-a, 0, b), f(-c, h, 0), color);
    return this;
  }
  /** A thin bar between two points. */
  bar(a: Vec3, b: Vec3, t: number, color: string) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    const c = A.add(B).multiplyScalar(0.5);
    return this.geo(new THREE.BoxGeometry(t, L, t), color, { p: c.toArray(), r: [e.x, e.y, e.z] }, 0.03);
  }
  /** Marks a surface that page text can be laid on. `flat` lies on the map and leans with it. */
  pin(name: string, w: number, h: number, x: number, y: number, z: number, flat = false) {
    const top: Vec3[] = flat
      ? [
          [x - w / 2, y + h * 0.09, z - h],
          [x + w / 2, y + h * 0.09, z - h],
        ]
      : [
          [x - w / 2, y + h, z],
          [x + w / 2, y + h, z],
        ];
    const q: Vec3[] = [...top, [x + w / 2, y, z], [x - w / 2, y, z]];
    (this.pins ||= []).push({ name, at: q.map((p) => new THREE.Vector3(...p).applyMatrix4(this.m)) });
  }
  /** Long scenery, cut into slices along x so only what's near gets drawn. */
  slices(mat: THREE.Material, shadow = true, size = 80) {
    const cut = new Map<number, Build>();
    for (let i = 0; i < this.pos.length; i += 9) {
      const k = Math.floor(this.pos[i] / size);
      let s = cut.get(k);
      if (!s) {
        s = new Build();
        cut.set(k, s);
      }
      for (let j = 0; j < 9; j++) {
        s.pos.push(this.pos[i + j]);
        s.col.push(this.col[i + j]);
      }
      if (this.stir.length) for (let j = i / 3; j < i / 3 + 3; j++) s.stir.push(this.stir[j] ?? 0);
    }
    const g = new THREE.Group();
    for (const s of cut.values()) g.add(s.mesh(mat, shadow));
    return g;
  }
  mesh<M extends THREE.Material>(mat: M, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    if (this.stir.length) {
      while (this.stir.length < this.pos.length / 3) this.stir.push(0);
      g.setAttribute("stir", new THREE.Float32BufferAttribute(this.stir, 1));
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    return m;
  }
}
