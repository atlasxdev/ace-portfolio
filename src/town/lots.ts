import {
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  type Scene,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from "three";
import { aside, Build, type Maker, type Pic, type Pin, type Vec3 } from "./kit";
import { roadZ } from "./land";
import type { Light } from "./light";
import type { Thing } from "./motion";
import { arch, TOWN2 } from "./places";
import { BARANGAYS, CLOSED, STOPS } from "./road";
import { LOTS as TOWN1 } from "./things";
import { parts, tarp, TOWN3, type Part } from "./touchables";

const LOTS: Record<string, Maker> = { ...TOWN1, ...TOWN2, ...TOWN3 };
const PARTS = parts({ ...TOWN1, ...TOWN2 });

/** What's built at a stop. One that hasn't been modelled yet borrows a plain lot, so the road never has a hole in it. */
const lotFor = (id: string): Maker => LOTS[id] ?? TOWN1.lot;

/** Where a part goes, for a stop at (x, z). */
function placeOf(part: Part, x: number, z: number) {
  return (tall: boolean): Vec3 => {
    const at = (tall && part.at.tall) || part.at.wide;
    return [x + at[0], at[1], z + at[2]];
  };
}

/** The four corners of a surface that page text lies on, and the thing that surface belongs to. */
export type Pinned = { id: string; at: Vector3[] };

/**
 * Everything that stands beside the road: the lot at each stop with its
 * pictures, the parts you can play with, and the welcome arches.
 */
export function makeLots(scene: Scene, paint: Material, glass: Material, onload: () => void) {
  const things: Record<string, Thing> = {};
  const pins: Record<string, Pinned> = {};
  const pictures: MeshLambertMaterial[] = [];
  const sheets = new Map<string, Texture>();
  const loader = new TextureLoader();

  const chalk = new MeshBasicMaterial({ vertexColors: true });
  const meshes = (b: Build, g: Build) => (g.pos.length ? [b.mesh(paint), g.mesh(glass)] : [b.mesh(paint)]);
  const stand = (id: string, made: Mesh[], ...home: Vec3) => {
    const o = new Group();
    o.add(...made);
    o.position.set(...home);
    o.userData.id = id;
    scene.add(o);
    const thing: Thing = { o, home };
    things[id] = thing;
    return thing;
  };
  const pin = (from: Pin[] | undefined, id: string, x: number, z: number) => {
    const by = new Vector3(x, 0, z);
    for (const p of from ?? []) pins[p.name] = { id, at: p.at.map((v) => v.add(by)) };
  };

  const sheet = (file: string) => {
    let t = sheets.get(file);
    if (!t) {
      t = loader.load(file[0] === "/" ? file : `/town/art/${file}`, onload);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      sheets.set(file, t);
    }
    return t;
  };
  const hang = (pic: Pic, x: number, z: number) => {
    const geometry = new PlaneGeometry(pic.w, pic.h);
    const { uv } = geometry.attributes;
    const { trim = 0 } = pic;
    for (let i = 0; i < 4; i++) {
      const up = trim + uv.getY(i) * (1 - trim * 2);
      uv.setXY(i, (pic.c + uv.getX(i)) / pic.cols, 1 - (pic.r + 1 - up) / pic.rows);
    }
    const map = sheet(pic.sheet);
    const material = new MeshLambertMaterial({
      map,
      emissive: "#fff",
      emissiveMap: map,
      emissiveIntensity: 0,
      transparent: pic.clear,
    });
    const mesh = new Mesh(geometry, material);
    mesh.applyMatrix4(pic.m);
    mesh.position.x += x;
    mesh.position.z += z;
    pictures.push(material);
    scene.add(mesh);
  };

  const standParts = (id: string, x: number, z: number) => {
    for (const part of PARTS[id] ?? []) {
      const b = new Build();
      const g = new Build();
      part.make(b, g);
      const made = part.chalk ? [b.mesh(chalk)] : meshes(b, g);
      for (const m of made) {
        if (part.chalk) m.castShadow = m.receiveShadow = false;
        m.scale.setScalar(part.scale);
        m.rotation.y = part.turn ?? 0;
      }
      const place = placeOf(part, x, z);
      const thing = stand(part.id, made, ...place(false));
      thing.place = place;
      thing.moving = part.moving?.map(({ make, at }) => {
        const piece = new Build();
        aside(() => make(piece, piece));
        const o = piece.mesh(paint);
        o.scale.setScalar(part.scale);
        thing.o.add(o);
        return { o, at: (u) => at(u).map((v, i) => (i < 3 ? v! * part.scale : v!)) as ReturnType<typeof at> };
      });
      if (part.off) thing.o.visible = false;
    }
  };

  const standLot = (id: string, x: number, z: number) => {
    const b = new Build();
    const g = new Build();
    lotFor(id)(b, g);
    pin(b.pins, id, x, z);
    if (id === "home") {
      const t = new Build();
      tarp(t);
      const cloth = t.mesh(paint);
      cloth.receiveShadow = false;
      stand("tarp", [cloth], x, 0, z);
      pin(t.pins, "tarp", x, z);
    }
    for (const pic of b.pics ?? []) hang(pic, x, z);
    const thing = stand(id, meshes(b, g), x, 0, z);
    // A phone has the signpost's boards as page text under the town, so it doesn't need the blank ones.
    if (id === "lot") thing.place = (tall) => [x, tall ? -80 : 0, z];
  };

  for (const s of STOPS) {
    s.z = roadZ(s.x) - 11.5;
    standParts(s.id, s.x, s.z);
    if (s.kind !== "arch") standLot(s.id, s.x, s.z);
  }
  standLot("closed", CLOSED, roadZ(CLOSED) - 11.5);
  for (const q of BARANGAYS) {
    const b = new Build();
    const g = new Build();
    arch(b, g, q.label, q.color);
    const gate = stand(`gate-${q.id}`, meshes(b, g), q.arch, 0, roadZ(q.arch) - 7.6);
    if (q.id === "projects" || q.id === "stacks") {
      // The cinema and the store fill a phone from side to side, so there the arch stands in front of it.
      const { home } = gate;
      const { x, z } = STOPS.find((s) => s.id === q.stops[0])!;
      gate.place = (tall) => (tall ? [x - 17.5, 0, z + 5.4] : home);
    }
    if (q.id === "contact") {
      // A phone looks at the mailbox, so the arch comes along.
      const { home } = gate;
      const { x } = STOPS.find((s) => s.id === q.stops[0])!;
      gate.place = (tall) => (tall ? [x + 1.6, 0, home[2] - 3] : home);
    }
    if (q.id === "experience") {
      // On a phone the city fills the view from side to side, and the arch stands behind it.
      const { home } = gate;
      const { x, z } = STOPS.find((s) => s.id === q.stops[0])!;
      gate.place = (tall) => (tall ? [x - 11.5, 0, z - 27] : home);
    }
    if (q.id === "journey") {
      // The map fills a phone from side to side, so there the arch stands behind it.
      const { home } = gate;
      const { x, z } = STOPS.find((s) => s.id === q.stops[0])!;
      gate.place = (tall) => (tall ? [x - 24.5, 0, z - 25] : home);
    }
  }

  return {
    things,
    pins,
    /** Pictures are lit from behind a little after dark, so you can still see them. */
    light(p: Light) {
      for (const m of pictures) m.emissiveIntensity = p.star * 0.3 + p.lamp * 0.12;
    },
    dispose() {
      for (const t of sheets.values()) t.dispose();
    },
  };
}
