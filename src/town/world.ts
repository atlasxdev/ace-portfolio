import {
  DoubleSide,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Beyond, makeBeyond } from "./beyond";
import type { Fishing } from "./fishing";
import { makeJeep, type Ride } from "./jeep";
import { Build, clamp, mix, reseed } from "./kit";
import type { Lagoon, makeLagoon } from "./lagoon";
import { makeLand, roadZ } from "./land";
import { GLYPHS, trace, WORDS } from "./letters";
import { makeLife } from "./life";
import { type Light, lightAt } from "./light";
import { makeLots } from "./lots";
import { makeMotion } from "./motion";
import { HOME, BARANGAYS } from "./road";
import { makeSky } from "./sky";
import { ace, C } from "./things";

/** Where the camera stands and what it sees. */
export type View = {
  /** The place on the road it's for. */
  x: number;
  /** The screen, in CSS pixels. */
  w: number;
  h: number;
  /** How much of the town must fit across it. */
  need: number;
  /** How high the camera is, and the height it looks at. */
  high: number;
  look: number;
  /** How far along the road it stands from x, still looking at x. */
  side: number;
  /** How far round what it looks at it stands, as an angle: 0 is in front of the town, and it goes round to the right. */
  turn?: number;
  /** Moves the camera and what it looks at together: along the road, or away from it. */
  pan?: number;
  ahead?: number;
  fov: number;
  /** Slides the finished picture, as a share of the screen, to make room for words. */
  shift: [x: number, y: number];
};

/** One frame of the town. */
export type Shot = View &
  Ride & {
    /** The hour to light it by, 0 to 24. */
    time: number;
    dpr?: number;
    /** How far up the camera is on its way to looking down on the town, 0 to 1. */
    up?: number;
    /** The road is going by. */
    moving?: boolean;
    /** Nothing moves by itself, for people who'd rather it didn't. */
    still?: boolean;
    /** What moves by itself waits where it is, because it's covered. */
    paused?: boolean;
    /** How far either side of the camera things go about, if not as far as it sees. */
    reach?: number;
    /** The bangka and the fish, once there's a lake to go out on, and how far into the boat the camera has got. */
    sea?: Fishing | null;
    aboard?: number;
  };

/** What's under a point of the screen: which thing, and where on the ground. */
export type Hit = { id: string; x: number; z: number };

/** A place on the ground. */
export type Ground = { x: number; z: number };

export type World = ReturnType<typeof makeWorld>;

/** ACE GUEVARRA on the hill, with Ace sitting on it. */
function makeName(paint: Material) {
  const cap = 7.6;
  const face = new MeshLambertMaterial({ color: C.yellow });
  const side = new MeshLambertMaterial({ color: C.red, flatShading: true });
  const glyphs = Object.fromEntries(
    Object.entries(GLYPHS).map(([c, steps]) => [
      c,
      new ExtrudeGeometry(trace(steps), {
        depth: 0.34,
        curveSegments: 3,
        bevelEnabled: true,
        bevelSegments: 1,
        bevelSize: 0.022,
        bevelThickness: 0.035,
      }),
    ]),
  );
  const last = WORDS[1][WORDS[1].length - 1];
  const left = (-(last.x + last.w) * cap) / 2;
  const name = new Group();
  WORDS.forEach((word, row) => {
    for (const { c, x } of word) {
      const m = new Mesh(glyphs[c], [face, side]);
      m.scale.setScalar(cap);
      m.position.set(left + x * cap, row ? 0.2 : 0.2 + cap * 1.05, -14);
      m.castShadow = true;
      m.receiveShadow = true;
      name.add(m);
    }
  });
  const b = new Build();
  b.at(left + 6.05 * cap, 0.2 + cap * 1.03, -12.2, -0.12, () => ace(b), 1.5);
  return {
    objects: [name, b.mesh(paint)],
    /** The letters glow a little, more so at night. */
    light(p: Light) {
      face.emissive.set(C.yellow).multiplyScalar(mix(0.2, 0.34, p.star));
      side.emissive.set(C.red).multiplyScalar(0.25 * p.star);
    },
  };
}

/** How far from the road the camera looks: at the name on the hill, then at the row of buildings. */
const depth = (x: number) => mix(-6, roadZ(x) - 6.5, clamp(x / HOME));

/**
 * Builds the town on a canvas. It draws nothing until `render`: call that
 * again while `busy()`, and whenever `onload` says that a picture has arrived.
 * What moves by itself (see life.ts) only does so for as long as you keep
 * calling it.
 *
 * The order things are built in matters. They all draw from one row of random
 * numbers, so anything added in the middle changes everything after it.
 */
export function makeWorld(canvas: HTMLCanvasElement, { shadow = 4096, onload = () => {} } = {}) {
  let gone = false;
  reseed(11);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  const cam = new PerspectiveCamera(32, 1, 1, 1200);
  const paint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const glass = new MeshLambertMaterial({ color: "#fff", emissive: "#000" });

  const land = makeLand(paint, glass);
  scene.add(...land.objects);
  const lots = makeLots(scene, paint, glass, () => {
    if (!gone) onload();
  });
  const name = makeName(paint);
  scene.add(...name.objects);
  const jeep = makeJeep(paint, glass, () => {
    if (!gone) onload();
  });
  scene.add(jeep.o);
  const sky = makeSky(scene, shadow);
  const { things, pins } = lots;
  const motion = makeMotion(scene, paint, things);
  const life = makeLife(scene, { paint, glass, water: land.waterPaint, clouds: sky.clouds });
  // Nearest first, so the chip doesn't paint what something else will cover: what stands by the road, the
  // houses and trees, the ground, and then the mountains and the sky.
  for (const o of [...Object.values(things).map((t) => t.o), jeep.o, name.objects[0]]) o.renderOrder = -10;
  land.objects.forEach((o, i) => {
    if (o instanceof Group) o.renderOrder = -i;
  });
  const touchable: Object3D[] = [...Object.values(things).map((t) => t.o), jeep.o, land.water];

  /** Calamba past the start of the road, once somebody has looked for it: see beyond.ts. */
  let beyond: Beyond | null = null;
  /** Builds the rest of Calamba on to the town. */
  async function extend(make: typeof makeBeyond) {
    const more = await make({
      paint,
      glass,
      waterPaint: land.waterPaint,
      makiling: land.makiling,
      home: things.home.home,
      tarp: things.tarp.o,
      signpost: things.lot.o,
    });
    if (gone) {
      free(more.all);
      return more.dispose();
    }
    beyond = more;
    scene.add(more.all);
    if (light) more.light(light);
  }

  /** The rest of the lake, once somebody has set out on it: see lagoon.ts. */
  let lagoon: Lagoon | null = null;
  async function unfold(make: typeof makeLagoon) {
    if (!beyond) return;
    const more = await make(beyond.all, {
      paint,
      glass,
      waterPaint: land.waterPaint,
      warm: (o) => renderer.compileAsync(o, cam, scene),
    });
    if (gone) {
      free(beyond.all);
      return more.dispose();
    }
    lagoon = more;
    if (light) more.light(light);
  }

  // ── Camera ───────────────────────────────────────────────────────────────
  /** Points the camera. Returns how far back it stands. */
  function aim({ x, w, h, need, high, look, side, turn = 0, pan = 0, ahead = 0, fov, shift }: View) {
    const z = depth(x) + ahead;
    const back = need / (2 * Math.tan((fov * Math.PI) / 360) * (w / h));
    cam.aspect = w / h;
    cam.fov = fov;
    cam.position.set(x + pan + side + Math.sin(turn) * back, high, z + Math.cos(turn) * back);
    cam.lookAt(x + pan, look, z);
    cam.setViewOffset(w, h, shift[0] * w, shift[1] * h, w, h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return back;
  }

  const point = new Vector3();
  /** Where a place in the town is on screen, in CSS pixels. It moves `v` there too, so don't pass one you're keeping. */
  const toScreen = (v: Vector3, w: number, h: number): [x: number, y: number] => {
    v.project(cam);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
  };

  const eye = new Vector3();
  /** The same, and how far off it is. It may be behind the camera: then it's nowhere on the screen. */
  const inView = (v: Vector3, w: number, h: number): [x: number, y: number, far: number] => {
    const far = -eye.copy(v).applyMatrix4(cam.matrixWorldInverse).z;
    return far < 2 ? [-9999, -9999, far] : [...toScreen(v, w, h), far];
  };

  /** The corners of a surface that page text lies on, clockwise from top left. */
  const pinAt = (pin: string, w: number, h: number) => {
    const { id, at } = pins[pin];
    const { o, home } = things[id];
    const hop = o.position.y - home[1];
    return at.map((v) => toScreen(point.set(v.x, v.y + hop, v.z), w, h));
  };

  /** The spot `up` from a thing and `out` towards you. */
  const spotAt = (id: string, up: number, out: number, w: number, h: number) => {
    const [x, y, z] = things[id].home;
    return inView(point.set(x, y + up, z + out), w, h);
  };

  /** Over a barangay's arch, or over the name on the hill: where its sign goes when you look down on the town. */
  const signAt = (id: string, w: number, h: number) => {
    const far = beyond?.signAt(id) ?? lagoon?.signAt(id);
    if (far) return inView(point.set(...far), w, h);
    const gate = things[`gate-${id}`];
    if (!gate) return inView(point.set(0, 17, -14), w, h);
    const { x, y, z } = gate.o.position;
    return inView(point.set(x, y + 13.5, z), w, h);
  };

  /** Where Ag's lid is. */
  const agAt = (w: number, h: number) => toScreen(jeep.ag.localToWorld(point.set(0, 2.9, 0)), w, h);

  /** Under the jeepney, and how far its two ends reach. */
  const jeepAt = (w: number, h: number) => {
    const { x, y, z } = jeep.o.position;
    const size = jeep.o.scale.x;
    const [front] = toScreen(point.set(x + 4.4 * size, y, z + 1.4 * size), w, h);
    const [left, top] = toScreen(point.set(x, y, z + 1.6 * size), w, h);
    const [back] = toScreen(point.set(x - 4.6 * size, y, z + 1.4 * size), w, h);
    return { x: left, y: top, front, back };
  };

  /** The foot of the arch nearest the camera, and the sign across the top of it. */
  const archAt = (w: number, h: number) => {
    const q = BARANGAYS.reduce((a, b) =>
      Math.abs(b.arch - cam.position.x) < Math.abs(a.arch - cam.position.x) ? b : a,
    );
    const { x, z } = things[`gate-${q.id}`].o.position;
    const [left, top] = toScreen(point.set(x, 0, z + 1.6), w, h);
    const [from, high] = toScreen(point.set(x - 7, 13, z), w, h);
    const [to, low] = toScreen(point.set(x + 7, 6.4, z), w, h);
    return { x: left, y: top, sign: new DOMRect(from, high, to - from, low - high) };
  };

  // ── Touch ────────────────────────────────────────────────────────────────
  const ray = new Raycaster();
  const finger = new Vector2();
  /** What is under this point of the screen? x and y run from -1 to 1. `far` is how much of the road to look through. */
  const pickAt = (x: number, y: number, far = 130): Hit | null => {
    ray.setFromCamera(finger.set(x, y), cam);
    ray.far = far * 3.2;
    const near = touchable.filter(
      (o) => o.visible && (o === land.water || Math.abs(o.position.x - cam.position.x) < far),
    );
    const [hit] = ray.intersectObjects(
      beyond?.all.visible ? [...near, ...beyond.touch, ...(lagoon?.touch ?? [])] : near,
      true,
    );
    let o: Object3D | null = hit?.object ?? null;
    while (o && !o.userData.id) o = o.parent;
    return o && { id: String(o.userData.id), x: hit.point.x, z: hit.point.z };
  };

  const floor = new Plane(new Vector3(0, 1, 0), 0);
  /** Where on the ground this point of the screen is. x and y run from -1 to 1. */
  const groundAt = (x: number, y: number): Ground | null => {
    ray.setFromCamera(finger.set(x, y), cam);
    const at = ray.ray.intersectPlane(floor, point);
    return at && { x: at.x, z: at.z };
  };

  /** Touches what `pickAt` found: water splashes, and anything else hops. */
  const poke = (hit: Hit | null) => {
    if (!hit) return;
    if (hit.id === "water") motion.splash(hit.x, hit.z);
    else motion.jump(hit.id, hit.id.startsWith("gate") ? 0.9 : 1.5);
  };

  // ── Drawing ──────────────────────────────────────────────────────────────
  let light: Light | null = null;
  /** The light at an hour, already on everything. It only changes when the hour does. */
  const lightFor = (hour: number) => {
    if (light?.hour === hour) return light;
    light = lightAt(hour);
    glass.color.set(light.glass);
    glass.emissive.set(light.glass).multiplyScalar(light.glow);
    for (const part of [land, lots, name, jeep, sky, life, beyond, lagoon]) part?.light(light);
    return light;
  };

  let warm = false;
  let frames = 0;
  /** Draws the whole road once, so nothing has to be loaded onto the graphics card halfway through a drive. */
  const warmUp = () => {
    warm = true;
    const culled: Object3D[] = [];
    scene.traverse((o) => {
      if (!o.frustumCulled) return;
      culled.push(o);
      o.frustumCulled = false;
    });
    renderer.render(scene, cam);
    renderer.shadowMap.needsUpdate = true;
    for (const o of culled) o.frustumCulled = true;
  };

  /** Draws one frame of the town. `idle` is for when only what moves by itself has, since the last one. */
  function render(shot: Shot, idle = false) {
    const { x, w, h, time, dpr = 1, ahead = 0, pan = 0, up = 0, still, paused, sea = null, aboard = 0 } = shot;
    const now = performance.now();
    motion.tick(now);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }
    const back = aim(shot);
    land.follow(x);
    if (beyond) {
      beyond.show(up > 0.3);
      // there's only one Makiling, and from up there you can see where it really stands
      land.makiling.visible = up < 1;
      beyond.follow(x + pan, depth(x) + ahead, aboard);
      if (beyond.all.visible) {
        beyond.tick(now, sea, { still, paused });
        if (!still) lagoon?.tick(beyond.clock());
      }
    }
    // from above, the ground is as far off as the camera is high
    const far = mix(back, Math.hypot(back, shot.high), up);
    sky.follow(
      cam,
      x,
      depth(x) + ahead,
      far,
      lightFor(time),
      up && { k: up, x: x + pan, need: shot.need, out: aboard },
    );
    const reach = shot.reach ?? 24 + shot.need * mix(0.75, 1.1, up);
    life.tick(now, { x: x + pan, reach, up, high: canvas.height, still, paused });
    jeep.drive(x, shot.mood === "hello" && !shot.moving && !still ? { ...shot, ...life.waiting() } : shot);
    // Shadows are half the work, and nothing but the jeepney's own can tell when they skip a frame on the move.
    renderer.shadowMap.needsUpdate = !idle && (!shot.moving || frames++ % 2 === 0);
    if (!warm) warmUp();
    renderer.render(scene, cam);
  }

  const free = (from: Object3D) =>
    from.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const { geometry, material } = o as Mesh;
      geometry.dispose();
      for (const m of Array.isArray(material) ? material : [material]) m.dispose();
    });

  /** Frees everything the town holds on the graphics card. The canvas can be built on again after it. */
  function dispose() {
    gone = true;
    free(scene);
    beyond?.dispose();
    lagoon?.dispose();
    lots.dispose();
    jeep.dispose();
    life.dispose();
    sky.dispose();
    renderer.resetState();
    renderer.dispose();
  }

  return {
    /** The things that stand on their own, by id: each lot, mark, good, stage, building, isle and gate, and the tarpaulin. */
    things,
    render,
    extend,
    unfold,
    aim,
    agAt,
    jeepAt,
    archAt,
    pinAt,
    spotAt,
    signAt,
    pickAt,
    groundAt,
    /** How far back from the start of the road the view is centred, at a place along it. */
    depthAt: depth,
    poke,
    /** Hangs a route's signboard on the jeepney, or takes it off. */
    wear: jeep.wear,
    jump: motion.jump,
    run: motion.run,
    lay: motion.lay,
    stage: motion.stage,
    raise: motion.raise,
    /** Something is still moving, so there's another frame to draw. */
    busy: motion.busy,
    dispose,
  };
}
