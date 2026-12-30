import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Points,
  Quaternion,
  type Scene,
  ShaderMaterial,
  Vector3,
} from "three";
import type { JeepMood } from "./jeep";
import { aside, Build, clamp, mix, rr, smooth } from "./kit";
import { roadZ } from "./land";
import type { Light } from "./light";
import { BARANGAYS, ROOM, stopAt } from "./road";
import { C } from "./things";
import { type Air, CLOUDS, FLAP, teach, WALK, WATER, WIND, WINDOWS } from "./wind";

/**
 * What moves in the town when nobody touches it: the wind in the palms and the
 * flags, the lake and what floats on it, clouds, birds, people, a tricycle now
 * and then, and at night the windows and the fireflies.
 *
 * Most of it is done on the graphics card, so a still view costs one plain
 * redraw. None of it is in the shadow map either, because drawing that is half
 * the work: whatever swings keeps the shadow it has at rest, and whatever
 * walks or drives brings its own flat one.
 */

// ── People ─────────────────────────────────────────────────────────────────
const SHIRTS = ["#3a9bd6", C.red, C.yellow, "#fbfaf4", "#2f9c95", "#d8488a", "#57b36a", "#f08a2c"];
/** How far from the middle of the road they walk, and how far up a side street they go. */
const VERGE = -4.55;
const UP = -18.5;

/** Words lie low here, on the ground or on a counter by the road, so nobody goes by in front of them. */
const LOW = [
  ...["roadmap", "talyer", "store"].map((id) => ({ x: stopAt(id)!.x, r: ROOM[id][2] + 1 })),
  // the name on the hill
  { x: 0, r: 38 },
];

type Walk = {
  /** Where they turn, from one end to the other: x, and how far from the road. */
  path: [x: number, d: number][];
  size: number;
  speed: number;
  /** How far into it they are when you arrive. */
  late: number;
};

/** Down the street behind an arch, through it, and along the road a way; and back. */
function walks(): Walk[] {
  const out: Walk[] = [
    { path: [[42, VERGE], [70, VERGE]], size: 1.2, speed: 1.25, late: 9 },
    { path: [[-74, VERGE], [-43, VERGE]], size: 1.25, speed: 1.35, late: 31 },
  ]; // prettier-ignore
  BARANGAYS.forEach(({ arch }, i) => {
    [1, -1, 1].forEach((way, j) => {
      const k = i * 3 + j;
      const lane = [-1.3, 1.4, 0.3][j];
      const from = arch + lane;
      let to = from + way * (j === 2 ? 8 : 15 + ((k * 7) % 12));
      for (const { x, r } of LOW) {
        if (way > 0 && from < x && to > x - r) to = Math.max(from, x - r);
        if (way < 0 && from > x && to < x + r) to = Math.min(from, x + r);
      }
      const d = VERGE - (j === 2 ? 0.45 : 0) + (way < 0 ? 0.25 : 0);
      const path: Walk["path"] = [[from, UP + j * 2.4], [from, d]]; // prettier-ignore
      if (Math.abs(to - from) > 3) path.push([to, d]);
      out.push({ path, size: [1.25, 1.18, 0.92][(k * 5) % 3], speed: 1.15 + ((k * 3) % 5) * 0.09, late: k * 17.3 });
    });
  });
  return out;
}

/** How long they stand at each end. */
const REST = 5;

/** Where somebody is after `t` seconds, which way they face, and how far they've walked. */
function whereabouts({ path, speed, late }: Walk, t: number) {
  const legs = path.slice(1).map(([x, d], i) => Math.hypot(x - path[i][0], d - path[i][1]));
  const long = legs.reduce((a, b) => a + b, 0);
  const walk = long / speed;
  const u = (t + late) % (2 * (walk + REST));
  const back = u >= walk + REST;
  const v = back ? u - walk - REST : u;
  const went = Math.min(long, v * speed);
  let s = back ? long - went : went;
  let i = 0;
  while (i < legs.length - 1 && s > legs[i]) s -= legs[i++];
  const [a, b] = [path[i], path[i + 1]];
  const way = (n: number) => Math.atan2(path[n + 1][0] - path[n][0], path[n + 1][1] - path[n][1]);
  // rounds the corner, and turns about once they've stood a while
  let face = way(i);
  if (i && s < 1) face = mix(way(i - 1), face, 0.5 + s / 2);
  else if (i < legs.length - 1 && legs[i] - s < 1) face = mix(face, way(i + 1), 0.5 - (legs[i] - s) / 2);
  face += (back ? Math.PI : 0) + Math.PI * smooth(walk + REST * 0.55, walk + REST * 0.7, v);
  const k = clamp(s / legs[i]);
  return {
    x: mix(a[0], b[0], k),
    d: mix(a[1], b[1], k),
    face,
    step: went * 2.7,
    /** 1 on the go, 0 standing. */
    going: clamp(v * 3) * clamp((walk - v) * 3),
  };
}

function somebody() {
  const b = new Build();
  const part = (n: number, build: () => void) => b.alive(build, () => n);
  part(1, () => b.box(0.52, 0.74, 0.34, "#ffffff", 0, 0.76, 0));
  for (const s of [-1, 1]) {
    part(s < 0 ? 2 : 3, () => {
      b.box(0.2, 0.78, 0.26, "#33415a", s * 0.13, 0.04, 0);
      b.box(0.2, 0.1, 0.36, "#23242b", s * 0.13, 0, 0.04);
    });
    part(s < 0 ? 4 : 5, () => b.box(0.14, 0.62, 0.2, "#f4f4f4", s * 0.34, 0.86, 0));
  }
  b.ball(0.26, "#c98f63", 0, 1.74, 0, [1, 1.1, 1], 1, 0.03);
  b.box(0.42, 0.18, 0.42, "#1d1a1c", 0, 1.86, -0.03);
  return b;
}

// ── The tricycle ───────────────────────────────────────────────────────────
/** It goes the other way, in the far lane. */
const LANE = -2.05;
const PACE = 9;
/** How long before the first one, and between them, in seconds. */
const SOON = 7;
const EVERY = 34;

function makeTrike(paint: Material, glass: Material) {
  const b = new Build();
  const g = new Build();
  const dark = "#2b3238";
  // the bike, on the left; it faces along x
  b.box(1.5, 0.3, 0.26, C.blue, 0, 0.62, -0.55);
  b.box(0.9, 0.14, 0.36, dark, -0.45, 0.92, -0.55);
  b.box(0.55, 0.32, 0.34, C.blue, 0.32, 0.86, -0.55);
  b.bar([0.95, 0.4, -0.55], [0.62, 1.32, -0.55], 0.1, C.chrome);
  b.bar([0.6, 1.3, -0.9], [0.6, 1.3, -0.2], 0.09, dark);
  b.box(0.26, 0.3, 0.3, C.blue, 0.72, 0.98, -0.55);
  g.box(0.1, 0.22, 0.24, C.glass, 0.88, 1.02, -0.55);
  // the driver
  b.box(0.3, 0.7, 0.44, "#f08a2c", -0.25, 1.05, -0.55, [0, 0, -0.12]);
  for (const z of [-0.78, -0.32]) {
    b.bar([-0.2, 1.08, z], [0.3, 0.98, z], 0.17, "#33415a");
    b.bar([0.3, 0.98, z], [0.22, 0.45, z], 0.15, "#33415a");
    b.bar([-0.12, 1.62, z], [0.56, 1.32, z], 0.12, "#f08a2c");
  }
  b.ball(0.25, "#c98f63", -0.16, 2, -0.55, [1, 1.1, 1], 1, 0.03);
  b.geo(cap(), C.red, { p: [-0.16, 2.12, -0.55] });
  // the sidecar, with somebody in it
  b.box(1.7, 0.16, 1.05, dark, 0, 0.4, 0.42);
  b.box(1.7, 0.62, 0.1, C.yellow, 0, 0.5, 0.92);
  b.box(0.1, 0.62, 1.05, C.yellow, 0.82, 0.5, 0.42);
  b.box(0.1, 1.2, 1.05, C.yellow, -0.82, 0.5, 0.42);
  for (let i = 0; i < 4; i++) {
    b.tri([-0.7 + i * 0.38, 0.58, 0.98], [-0.4 + i * 0.38, 0.58, 0.98], [-0.55 + i * 0.38, 1.02, 0.98], C.red, 0.02);
  }
  b.box(0.4, 0.62, 0.46, "#2f9c95", -0.45, 0.72, 0.42);
  b.ball(0.24, "#c98f63", -0.42, 1.56, 0.42, [1, 1.1, 1], 1, 0.03);
  b.box(0.4, 0.18, 0.4, "#1d1a1c", -0.45, 1.68, 0.42);
  for (const x of [0.8, -0.8]) for (const z of [-0.06, 0.88]) b.box(0.08, 1.4, 0.08, C.chrome, x, 0.9, z);
  // one roof over both
  b.box(2.1, 0.12, 1.95, C.red, -0.05, 2.3, 0.02);
  b.box(1.5, 0.1, 1.4, C.yellow, -0.05, 2.42, 0.02);
  const o = new Group();
  o.add(b.mesh(paint), g.mesh(glass));
  const tyre = new Build();
  tyre.geo(new CylinderGeometry(0.4, 0.4, 0.18, 9), dark, { r: [Math.PI / 2, 0, 0] }, 0.1);
  tyre.box(0.5, 0.1, 0.22, C.chrome, 0, -0.05, 0);
  const wheels = (
    [
      [0.98, -0.55],
      [-0.8, -0.55],
      [-0.1, 1.06],
    ] as const
  ).map(([x, z]) => {
    const w = tyre.mesh(paint);
    w.position.set(x, 0.41, z);
    o.add(w);
    return w;
  });
  for (const m of o.children) m.castShadow = false;
  o.scale.setScalar(1.22);
  o.visible = false;
  return { o, wheels };
}

/** The driver's cap. */
function cap() {
  const b = new Build();
  b.box(0.46, 0.18, 0.46, "#ffffff", 0, 0, 0);
  b.box(0.24, 0.06, 0.4, "#ffffff", 0.32, 0, 0);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(b.pos, 3));
  return g;
}

// ── Birds ──────────────────────────────────────────────────────────────────
/** A flock, in a V: how far behind the first one each is, and to which side. */
const FLOCK = [0, 1, -1, 2, -2, 3, -3].map((n) => [Math.abs(n) * -3.4, n * 2.6] as const);
const GLIDE = 10;

function bird() {
  const b = new Build();
  const white = "#ffffff";
  b.tri([0, 0, 1.15], [0.17, 0.06, -0.1], [-0.17, 0.06, -0.1], white, 0.02);
  b.tri([0.17, 0.06, -0.1], [0, 0, -1], [-0.17, 0.06, -0.1], "#dfe6ea", 0.02);
  b.tri([0, 0, 1.15], [0, 0.02, 1.45], [0.06, 0, 1.05], C.yellow, 0.02);
  const out = (x: number) => Math.abs(x);
  for (const s of [-1, 1]) {
    b.alive(() => {
      b.quad([0, 0.05, 0.45], [s * 0.95, 0.05, 0.5], [s * 0.95, 0.05, -0.12], [0, 0.05, -0.3], white, 0.02);
      b.tri([s * 0.95, 0.05, 0.5], [s * 1.95, 0.05, -0.15], [s * 0.95, 0.05, -0.12], "#cfd8de", 0.02);
    }, out);
  }
  return b;
}

// ── Fireflies ──────────────────────────────────────────────────────────────
function makeFlies(tick: { value: number }) {
  const seats: number[] = [];
  const own: number[] = [];
  for (let x = -90; x < BARANGAYS[BARANGAYS.length - 1].arch + 70; x += rr(1.6, 4.4)) {
    const d = own.length % 3 ? rr(-15, -5.6) : rr(5, 8);
    seats.push(x, d > 0 ? rr(0.5, 2) : rr(0.8, 3.4), roadZ(x) + d);
    own.push(rr(0, 1));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(seats, 3));
  g.setAttribute("own", new Float32BufferAttribute(own, 1));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { tick, high: { value: 900 }, glow: { value: 0 } },
    vertexShader: `
attribute float own; uniform float tick, high, glow; varying float lit;
void main() {
  float n = own * 6.2831;
  vec3 p = position;
  p.x += sin(tick * .31 + n) * 1.5 + sin(tick * .83 + n * 2.) * .5;
  p.y += sin(tick * .47 + n * 5.) * .45;
  p.z += sin(tick * .27 + n * 3.) * 1.1;
  lit = glow * smoothstep(.1, .9, sin(tick * (.9 + own * .7) + n * 7.));
  vec4 v = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * v;
  gl_PointSize = max(3., .62 * high * projectionMatrix[1][1] / -v.z);
}`,
    fragmentShader: `
varying float lit;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float k = lit * (smoothstep(1., .1, r) * .4 + smoothstep(.42, .3, r));
  gl_FragColor = vec4(.93, 1., .45, k);
}`,
  });
  const flies = new Points(g, mat);
  flies.frustumCulled = false;
  return flies;
}

// ── Flat shadows ───────────────────────────────────────────────────────────
/** The outline round some points on the ground. */
function outline(points: [number, number][]) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/** A flat shape on the ground, as a fan. */
function flat(g: BufferGeometry, edge: [number, number][]) {
  const pos: number[] = [];
  for (let i = 1; i < edge.length - 1; i++) {
    for (const [x, z] of [edge[0], edge[i], edge[i + 1]]) pos.push(x, 0, z);
  }
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}

const lightness = (() => {
  const c = new Color();
  return (hex: string) => c.set(hex).r * 0.21 + c.g * 0.72 + c.b * 0.07;
})();

// ── Ag, waiting ────────────────────────────────────────────────────────────
/** A number from 0 to 1 that's always the same for n. */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
/** Blinks every few seconds, twice now and then, and looks about between. */
function waiting(t: number): { mood: JeepMood; breath: number } {
  const n = Math.floor(t / 3.7);
  const blink = t - n * 3.7 - chance(n) * 2.6;
  const m = Math.floor(t / 11);
  const look = t - m * 11 - 2 - chance(m + 50) * 4;
  const shut = (blink > 0 && blink < 0.13) || (chance(n + 9) > 0.7 && blink > 0.27 && blink < 0.39);
  const first = chance(m + 7) > 0.5;
  const mood = shut ? "blink" : look > 0 && look < 2.3 ? (look < 1.2 === first ? "left" : "right") : "hello";
  return { mood, breath: Math.sin(t * 1.9) * 0.016 };
}

// ── All of it ──────────────────────────────────────────────────────────────
type Parts = { paint: Material; glass: Material; water: MeshLambertMaterial; clouds: Mesh };

/** What the camera sees, for one moment of it. */
type Moment = {
  /** Where along the road the camera is, how far either side of that it sees, and how far up it is, 0 to 1. */
  x: number;
  reach: number;
  up: number;
  /** How many pixels high the picture is. */
  high: number;
  /** Nothing is to move by itself. */
  still?: boolean;
  /** Or it's to wait where it is. */
  paused?: boolean;
};

export function makeLife(scene: Scene, { paint, glass, water, clouds }: Parts) {
  const air: Air = { tick: { value: 0 }, wind: { value: 0 }, dark: { value: 0 } };
  water.flatShading = true;
  clouds.frustumCulled = false;
  clouds.renderOrder = 3;
  teach(paint, "wind", air, WIND);
  teach(water, "water", air, WATER);
  teach(glass, "windows", air, WINDOWS);
  teach(clouds.material as Material, "clouds", air, CLOUDS);

  const many = <M extends Material>(g: BufferGeometry, mat: M, n: number) => {
    const m = new InstancedMesh(g, mat, n);
    m.count = 0;
    m.frustumCulled = false;
    return m;
  };

  // people
  const routes = walks();
  const walkPaint = new MeshLambertMaterial({ vertexColors: true });
  teach(walkPaint, "walk", air, WALK);
  let body!: BufferGeometry;
  let wings!: BufferGeometry;
  let trike!: ReturnType<typeof makeTrike>;
  let flies!: ReturnType<typeof makeFlies>;
  aside(() => {
    body = somebody().mesh(walkPaint).geometry;
    wings = bird().mesh(walkPaint).geometry;
    trike = makeTrike(paint, glass);
    flies = makeFlies(air.tick);
  });
  const people = many(body, walkPaint, routes.length);
  people.receiveShadow = true;
  const shirts = new InstancedBufferAttribute(new Float32Array(routes.length * 3), 3);
  const steps = new InstancedBufferAttribute(new Float32Array(routes.length * 2), 2);
  body.setAttribute("shirt", shirts);
  body.setAttribute("step2", steps);

  // their shadows
  const shadeMat = new MeshBasicMaterial({
    color: "#000",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const shades = many(
    flat(new BufferGeometry(), [
      [-0.2, -0.14],
      [-0.32, 0.4],
      [-0.3, 0.76],
      [-0.14, 1],
      [0.14, 1],
      [0.3, 0.76],
      [0.32, 0.4],
      [0.2, -0.14],
    ]),
    shadeMat,
    routes.length,
  );
  const under = new Mesh(new BufferGeometry(), shadeMat);
  under.visible = false;

  // birds
  // white all over, or the grass below would turn them green
  const birdPaint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  teach(birdPaint, "flap", air, FLAP);
  wings.setAttribute("own", new InstancedBufferAttribute(new Float32Array(FLOCK.map((_, i) => chance(i + 3))), 1));
  const birds = many(wings, birdPaint, FLOCK.length);

  scene.add(people, shades, trike.o, under, birds, flies);

  // ── Moving ───────────────────────────────────────────────────────────────
  const m = new Matrix4();
  const at = new Vector3();
  const q = new Quaternion();
  const size = new Vector3();
  const up = new Vector3(0, 1, 0);
  const color = new Color();
  let before = 0;
  let night = 0;
  /** Which way shadows fall, and how long one is for each unit of height. */
  let fall = 0;
  let long = 1;

  const walk = (t: number, { x: eye, reach }: Moment) => {
    let n = 0;
    routes.forEach((r, i) => {
      const { x, d, face, step, going } = whereabouts(r, t);
      if (Math.abs(x - eye) > reach) return;
      at.set(x, Math.abs(d - VERGE) < 0.9 ? -0.01 : 0.1, roadZ(x) + d);
      people.setMatrixAt(n, m.compose(at, q.setFromAxisAngle(up, face), size.setScalar(r.size)));
      color.set(SHIRTS[(i * 3) % SHIRTS.length]).toArray(shirts.array, n * 3);
      steps.setXY(n, step / r.size, going);
      at.y += 0.02;
      shades.setMatrixAt(
        n++,
        m.compose(at, q.setFromAxisAngle(up, fall), size.set(r.size, 1, r.size * 2.05 * long + 0.1)),
      );
    });
    people.count = shades.count = n;
    for (const a of [people.instanceMatrix, shades.instanceMatrix, shirts, steps]) a.needsUpdate = true;
  };

  let wait = SOON;
  const drive = (dt: number, { x: eye, reach, up: above }: Moment) => {
    const { o, wheels } = trike;
    const far = reach + 14;
    const low = above > 0.6 ? undefined : LOW.find((l) => Math.abs(l.x - eye) < l.r);
    if (!o.visible) {
      wait -= dt;
      if (wait > 0 || low) return;
      o.position.x = eye + far;
    }
    let x = o.position.x - PACE * dt;
    // it was on its way when you got here, so it stops short
    if (low && x < low.x + low.r + 3 && x > low.x + low.r) x = o.position.x;
    o.visible = under.visible = Math.abs(x - eye) <= far;
    if (!o.visible) wait = EVERY;
    o.position.set(x, 0.1 + Math.abs(Math.sin(x * 0.9)) * 0.03, roadZ(x) + LANE);
    o.rotation.y = Math.PI - Math.atan2(roadZ(x + 1) - roadZ(x - 1), 2);
    for (const w of wheels) w.rotation.z = x / 0.5;
    under.position.set(x, 0.13, o.position.z);
  };

  let rest = 3;
  let flown = 0;
  const flock = { on: false, way: 1, x: 0, y: 0, z: 0 };
  const fly = (t: number, dt: number, { x: eye, reach, up: above }: Moment) => {
    // From above they're over the lake. From the road they'd be in the way there, so it's the hills.
    const lake = above > 0.6;
    const far = lake ? reach * 1.15 : reach * 1.9;
    if (flock.on && flock.z > 0 && !lake) flock.on = false;
    if (!flock.on) {
      birds.count = 0;
      if (night > 0.4) return;
      rest -= dt;
      if (rest > 0) return;
      flown++;
      const way = flown % 2 ? 1 : -1;
      const k = chance(flown);
      Object.assign(flock, {
        on: true,
        way,
        x: eye - way * far,
        y: lake ? 9 : 27 + k * 11,
        z: lake ? 25 + k * 5 : -92,
      });
    }
    flock.x += flock.way * GLIDE * dt;
    if (Math.abs(flock.x - eye) > far + 2) {
      flock.on = false;
      rest = 16;
    }
    q.setFromAxisAngle(up, (flock.way * Math.PI) / 2);
    size.setScalar(lake ? 1.25 : 1.4);
    FLOCK.forEach(([behind, side], i) => {
      const n = i * 1.9;
      at.set(
        flock.x + flock.way * (behind + Math.sin(t * 0.6 + n) * 0.5),
        flock.y + Math.sin(t * 0.8 + n) * 0.5 + (lake ? 0 : side * 0.35),
        flock.z + side + roadZ(flock.x) * 0.5,
      );
      birds.setMatrixAt(i, m.compose(at, q, size));
    });
    birds.count = FLOCK.length;
    birds.instanceMatrix.needsUpdate = true;
  };

  return {
    /** Every part of it takes the hour's light the way the rest of the town does. */
    light(p: Light) {
      night = p.star;
      birdPaint.color.set(p.cloud);
      air.dark.value = clamp((p.glow - 0.5) * 3);
      const [x, y, z] = p.dir;
      long = Math.min(2.4, Math.hypot(x, z) / y);
      fall = Math.atan2(-x, -z);
      // as dark as the shadows the rest of the town casts
      const sky = p.hemi * lightness(p.sky);
      const sun = (p.sunI * lightness(p.sun) * y) / Math.hypot(x, y, z);
      shadeMat.opacity = 1 - (sky / (sky + sun)) ** 0.45;
      const [w, d, h] = [1.25, 1.2, 2.7];
      const [dx, dz] = [Math.sin(fall) * long * h, Math.cos(fall) * long * h];
      const foot: [number, number][] = [];
      for (const a of [-w, w]) for (const c of [-d, d]) foot.push([a, c], [a * 0.8 + dx, c * 0.8 + dz]);
      flat(under.geometry, outline(foot));
      flies.visible = p.star > 0.4;
      flies.material.uniforms.glow.value = clamp((p.star - 0.4) * 2);
    },
    /** Moves everything on to now. */
    tick(now: number, moment: Moment) {
      const dt = before && !moment.paused ? clamp((now - before) / 1000, 0, 0.12) : 0;
      before = now;
      const on = !moment.still;
      air.wind.value = on ? 1 : 0;
      for (const o of [people, shades, birds, flies]) o.visible = on && (o !== flies || night > 0.4);
      if (!on) {
        trike.o.visible = under.visible = false;
        return;
      }
      const t = (air.tick.value += dt);
      walk(t, moment);
      drive(dt, moment);
      fly(t, dt, moment);
      flies.material.uniforms.high.value = moment.high / 2;
    },
    /** What Ag does while there's nothing to do. */
    waiting: () => waiting(air.tick.value),
    dispose() {
      for (const o of [people, shades, birds]) o.dispose();
      flies.geometry.dispose();
      flies.material.dispose();
    },
  };
}
