import {
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  type Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  type Scene,
} from "three";
import { Build, clamp, mix, reseed, type Vec3 } from "./kit";
import { C } from "./things";

/** Something in the town that stands on its own, so it can hop, run or be swapped. */
export type Thing = {
  o: Group;
  /** Where it stands, or will once it lands. */
  home: Vec3;
  /** Where it goes on a wide or a tall screen, for the ones that differ. */
  place?: (tall: boolean) => Vec3;
  /** The pieces of a machine that move when it runs, and where each is u (0 to 1) of the way through. */
  moving?: { o: Mesh; at: (u: number) => [x: number, y: number, z: number, tip?: number] }[];
};

/** A hop is a move that ends where it began; the landing squashes, the way Ag's does. */
type Move = { from: Vec3; to: Vec3; arc: number; dur: number; t0: number };

/** The fish has its own seed, so its colours don't depend on how much town was built before it. */
const FISH_SEED = 2140182249;

function makeFish(paint: Material) {
  reseed(FISH_SEED);
  const b = new Build();
  b.geo(new CylinderGeometry(0.5, 0.34, 1.5, 6), "#ffb52e", { r: [0, 0, Math.PI / 2], s: [0.75, 1, 0.5] });
  b.tri([-0.7, 0, 0], [-1.3, 0.5, 0], [-1.3, -0.5, 0], C.red);
  b.geo(new ConeGeometry(0.4, 0.6, 6), "#ffd15c", { p: [1, 0, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.6] });
  return b.mesh(paint);
}

/** How long the house takes to come up, and the dust to settle. */
const RISE = 340;
const DUST = 560;
/** How long after one building of the city the next one goes up. */
const NEXT = 210;
/** How long a machine runs for. */
const RUN = 2600;

function makeDust(paint: Material) {
  const b = new Build();
  b.ball(1, "#fff1d0", 0, 0, 0);
  const one = b.mesh(paint);
  one.castShadow = false;
  one.visible = false;
  return Array.from({ length: 18 }, () => one.clone());
}

/** Things that move when you touch them. */
export function makeMotion(scene: Scene, paint: Material, things: Record<string, Thing>) {
  const moves = new Map<string, Move>();
  const ring = new Mesh(
    new RingGeometry(0.72, 1, 9),
    new MeshBasicMaterial({ color: "#e8fbff", transparent: true, side: DoubleSide }),
  );
  const fish = makeFish(paint);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  fish.visible = false;
  scene.add(ring, fish);
  let splashed: { x: number; z: number; t0: number } | null = null;

  /** Takes a thing from wherever it is now to its home. */
  const move = (id: string, arc: number, dur: number) => {
    const t = things[id];
    if (!t) return;
    moves.set(id, { from: t.o.position.toArray(), to: t.home, arc, dur, t0: performance.now() });
  };

  /** Makes a thing hop, unless it's in the air already. */
  const jump = (id: string, arc = 1.8) => {
    if (!moves.has(id) && !growing.has(id) && rising?.id !== id) move(id, arc, 420);
  };

  /** Puts everything where it goes on this screen. Wide and tall ones lay the same things out differently. */
  const lay = (tall: boolean) => {
    for (const [id, t] of Object.entries(things)) {
      if (!t.place) continue;
      t.home = t.place(tall);
      if (!moves.has(id)) t.o.position.set(...t.home);
    }
  };

  const runs = new Map<string, number>();
  /** Starts a machine, or starts it over. */
  const run = (id: string) => {
    if (things[id]?.moving) runs.set(id, performance.now());
  };
  const drawRuns = (now: number) => {
    for (const [id, t0] of runs) {
      const u = (now - t0) / RUN;
      for (const { o, at } of things[id].moving!) {
        const [x, y, z, tip = 0] = u < 1 ? at(Math.max(0, u)) : [0, 0, 0];
        o.position.set(x, y, z);
        o.rotation.z = tip;
      }
      if (u >= 1) runs.delete(id);
    }
  };

  const puffs = makeDust(paint);
  scene.add(...puffs);
  let built = -1;
  let rising: { id: string; t0: number } | null = null;

  /** Shows the house at one of its five stages, 0 to 4, or the empty lot at -1. The next stage goes up in a cloud of dust. */
  const stage = (n: number, quiet = false) => {
    settle();
    const up = n > built;
    built = n;
    for (let i = 0; i < 5; i++) things[`stage${i}`].o.visible = i === n;
    things["stage-lot"].o.visible = n < 0;
    // From the third stage on there's a frame to see, and no need for the plan of one.
    things["stage-plan"].o.visible = n < 2;
    if (quiet) return;
    if (up) rising = { id: `stage${n}`, t0: performance.now() };
    else move(n < 0 ? "stage-lot" : `stage${n}`, 0.5, 240);
  };

  /** When each building of the city that's on its way up starts. */
  const growing = new Map<string, number>();
  /** Stands these up one after another, in this order, and takes away the rest of the `all` they belong to. */
  const raise = (all: string[], ids: string[], quiet = false) => {
    const now = performance.now();
    let n = 0;
    for (const id of all) {
      const { o } = things[id];
      if (!ids.includes(id) || quiet) {
        growing.delete(id);
        o.scale.set(1, 1, 1);
        o.visible = ids.includes(id);
      } else if (!o.visible && !growing.has(id)) growing.set(id, now + 120 + n++ * NEXT);
    }
  };
  const drawGrowing = (now: number) => {
    for (const [id, t0] of growing) {
      if (now < t0) continue;
      const { o } = things[id];
      const u = clamp((now - t0) / RISE) - 1;
      o.visible = true;
      o.scale.set(1, Math.max(0.02, 1 + 2.5 * u ** 3 + 1.5 * u ** 2), 1);
      if (!u) growing.delete(id);
    }
  };

  /** Stands the house up at once, if it's still on its way. */
  const settle = () => {
    if (!rising) return;
    things[rising.id].o.scale.set(1, 1, 1);
    for (const p of puffs) p.visible = false;
    rising = null;
  };

  const drawRise = (now: number) => {
    if (!rising) return;
    const { o, home } = things[rising.id];
    const t = now - rising.t0;
    if (t >= DUST) return settle();
    // Out of the ground, a little past its height, and back.
    const u = clamp(t / RISE) - 1;
    o.scale.set(1, Math.max(0.02, 1 + 2.5 * u ** 3 + 1.5 * u ** 2), 1);
    const k = clamp(t / DUST);
    puffs.forEach((p, i) => {
      const a = (i / puffs.length) * Math.PI * 2;
      const far = 1 + 0.38 * (1 - (1 - k) ** 2);
      p.visible = true;
      p.position.set(
        home[0] + Math.cos(a) * 7.6 * far,
        0.5 + k * (1.6 + (i % 3) * 0.7),
        home[2] + Math.sin(a) * 5 * far,
      );
      p.rotation.set(a + k * 2, a, k);
      p.scale.setScalar(Math.sin(Math.sqrt(k) * Math.PI) * (0.5 + (i % 3) * 0.22));
    });
  };

  /** Water flies up, and a fish with it. */
  const splash = (x: number, z: number) => {
    splashed = { x, z, t0: performance.now() };
  };

  const drawMoves = (now: number) => {
    for (const [id, m] of moves) {
      const { o } = things[id];
      const u = (now - m.t0) / m.dur;
      const k = clamp(u);
      const e = k * k * (3 - 2 * k);
      const land = clamp((u - 1) / 0.5);
      const squash = u < 1 ? 1 + 0.12 * Math.sin(k * Math.PI) : 1 - 0.2 * Math.sin(land * Math.PI) * (1 - land * 0.4);
      o.position.set(
        mix(m.from[0], m.to[0], e),
        mix(m.from[1], m.to[1], e) + Math.sin(k * Math.PI) * m.arc,
        mix(m.from[2], m.to[2], e),
      );
      o.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      if (land >= 1) {
        o.scale.set(1, 1, 1);
        moves.delete(id);
      }
    }
  };

  const drawSplash = (now: number) => {
    if (!splashed) return;
    const { x, z, t0 } = splashed;
    const u = (now - t0) / 900;
    if (u >= 1) {
      splashed = null;
      ring.visible = false;
      fish.visible = false;
      return;
    }
    ring.visible = true;
    ring.position.set(x, -0.55, z);
    ring.scale.setScalar(0.6 + u * 5);
    ring.material.opacity = 0.75 * (1 - u);
    const a = u / 0.72;
    fish.visible = a < 1;
    fish.position.set(x - 1.8 + a * 3.6, -1 + Math.sin(a * Math.PI) * 4.4, z);
    fish.rotation.z = Math.cos(a * Math.PI) * 1.1;
    fish.scale.setScalar(1.25);
  };

  return {
    jump,
    lay,
    run,
    stage,
    raise,
    splash,
    tick(now: number) {
      drawMoves(now);
      drawRuns(now);
      drawRise(now);
      drawGrowing(now);
      drawSplash(now);
    },
    /** Something is still in the air. */
    busy: () => moves.size > 0 || runs.size > 0 || growing.size > 0 || rising !== null || splashed !== null,
  };
}
