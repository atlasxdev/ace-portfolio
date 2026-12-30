import {
  AdditiveBlending,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from "three";
import { Build, clamp, mix } from "./kit";
import { roadZ } from "./land";
import type { Light } from "./light";
import { stopAt } from "./road";
import { banga, jeepney, wheel, WHEELS } from "./things";
import { route } from "./touchables";

const MOODS = ["hello", "happy", "down", "up"] as const;
/** How Ag is taking the drive. `down` and `up` are for going fast, ahead and back. */
export type JeepMood = (typeof MOODS)[number];

/** Where the jeepney is and how it's going. */
export type Ride = {
  /** How far from the camera's x it is. */
  jeepAt: number;
  /** How far the wheels have turned, in radians. */
  spin?: number;
  mood?: JeepMood;
  /** How tall Ag is: under 1 is squashed, over 1 is stretched. */
  squash?: number;
  /** How high the road has thrown it, and how far it leans. */
  bump?: number;
  lean?: number;
  /**
   * On the Experience map: how much of the jeepney is there and not on the
   * road (`k`), and how far along the map's own road it is (`t`), both 0 to 1.
   */
  onMap?: { k: number; t: number; back?: boolean } | null;
};

const SIZE = 1.3;
const SIZE_ON_MAP = 0.46;
const AG_SIZE = 0.62;

/** A cone of light, brightest at the lamp. */
function makeBeam() {
  const geometry = new ConeGeometry(2.3, 11, 7, 6, true);
  const pos = geometry.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const k = clamp((pos.getY(i) + 5.5) / 11) ** 2.2;
    colors.push(k, k * 0.78, k * 0.42);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const beam = new Mesh(
    geometry,
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      fog: false,
    }),
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.set(8.5, 1, 0);
  return beam;
}

/** The jeepney, with Ag on the roof. */
export function makeJeep(paint: Material, glass: Material) {
  const jeep = new Group();
  const b = new Build();
  const g = new Build();
  jeepney(b, g, false);
  jeep.add(b.mesh(paint), g.mesh(glass));
  const wheels = WHEELS.map(([x, z]) => {
    const w = new Build();
    wheel(w);
    const m = w.mesh(paint);
    m.position.set(x, 0.58, z);
    jeep.add(m);
    return m;
  });

  // one Ag for each mood, and only one of them showing
  const agPaint = new MeshLambertMaterial({ vertexColors: true, emissive: "#fff" });
  const ag = new Group();
  const moods = MOODS.map((mood) => {
    const a = new Build();
    banga(a, mood === "down" ? "happy" : mood);
    const m = a.mesh(agPaint);
    ag.add(m);
    return m;
  });
  ag.position.set(-0.2, 3.02, 0);
  ag.rotation.y = 0.12;
  jeep.add(ag);

  const beam = makeBeam();
  jeep.add(beam);
  jeep.userData.id = "jeep";
  const roadmap = stopAt("roadmap")!;

  return {
    o: jeep,
    ag,
    light(p: Light) {
      agPaint.emissive.set(p.ag);
      beam.visible = p.beam > 0.01;
      beam.material.opacity = p.beam;
    },
    /** Puts the jeepney on the road, or on its way to the map, for a camera at x. */
    drive(x: number, { jeepAt, spin = 0, mood = "hello", squash = 1, bump = 0, lean = 0, onMap }: Ride) {
      const at = x + jeepAt;
      const z = roadZ(at) + 0.6;
      const turn = -Math.atan2(roadZ(at + 1) - roadZ(at - 1), 2);
      jeep.position.set(at, 0.1 + bump, z);
      jeep.rotation.set(0, turn, lean, "YXZ");
      jeep.scale.setScalar(SIZE);
      if (onMap && onMap.k > 0) {
        const { k } = onMap;
        const r = route(onMap.t);
        jeep.position.set(
          mix(at, roadmap.x + r.x, k),
          mix(0.1 + bump, r.y + bump * 0.4, k) + Math.sin(k * Math.PI) * 5,
          mix(z, roadmap.z + r.z, k),
        );
        jeep.rotation.y = mix(turn, onMap.back ? r.turn + Math.PI : r.turn, k);
        jeep.scale.setScalar(mix(SIZE, SIZE_ON_MAP, k));
      }
      for (const w of wheels) w.rotation.z = -spin;
      moods.forEach((m, i) => {
        m.visible = MOODS[i] === mood;
      });
      const thin = AG_SIZE / Math.sqrt(squash);
      ag.scale.set(thin, AG_SIZE * squash, thin);
    },
  };
}
