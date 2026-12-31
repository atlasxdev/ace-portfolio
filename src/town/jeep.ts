import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SRGBColorSpace,
} from "three";
import { aside, Build, clamp, mix } from "./kit";
import { roadZ } from "./land";
import type { Light } from "./light";
import { stopAt } from "./road";
import type { Route } from "./routes";
import { banga, jeepney, wheel, WHEELS } from "./things";
import { route } from "./touchables";

const MOODS = ["hello", "happy", "down", "up", "sleep", "annoyed", "fed", "blink", "left", "right"] as const;
/** How Ag is taking it. `down` and `up` are for going fast, ahead and back; the last three are `hello`, looking about. */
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
  /** How far a breath has filled Ag. Its lid counts as staying where it is. */
  breath?: number;
  /** A scoop of rice on its way down to Ag, 0 to 1. */
  rice?: number | null;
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
const AG_SIZE = 1;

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

/** The signboard on its side: a route's, painted as it is on the page. */
function makeBoard(onload: () => void) {
  const canvas = document.createElement("canvas");
  const [w, h] = [(canvas.width = 768), (canvas.height = 208)];
  const face = new CanvasTexture(canvas);
  face.colorSpace = SRGBColorSpace;
  face.anisotropy = 4;
  const front = new MeshLambertMaterial({ map: face, emissiveMap: face });
  const edge = new MeshLambertMaterial();
  // its front is the fifth side of the box
  const board = new Mesh(new BoxGeometry(4.6, 1.25, 0.12), [edge, edge, edge, edge, front, edge]);
  board.position.set(-1, 1.32, 1.24);
  board.visible = false;

  const draw = ({ side, paint }: Route, font: string) => {
    const g = canvas.getContext("2d")!;
    g.fillStyle = paint.board;
    g.fillRect(0, 0, w, h);
    g.fillStyle = paint.lit;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w * 0.54, 0);
    g.lineTo(w * 0.4, h);
    g.lineTo(0, h);
    g.fill();
    g.strokeStyle = paint.letters;
    g.lineWidth = 7;
    g.strokeRect(13, 13, w - 26, h - 26);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const size = side.length > 1 ? 78 : 118;
    g.font = `600 ${size}px ${font}`;
    side.forEach((line, i) => {
      const y = h / 2 + (i - (side.length - 1) / 2) * size * 0.98 + size * 0.04;
      g.fillStyle = paint.shade;
      g.fillText(line, w / 2 + 5, y + 5, w - 60);
      g.fillStyle = paint.letters;
      g.fillText(line, w / 2, y, w - 60);
    });
    edge.color.set(paint.shade);
    face.needsUpdate = true;
    onload();
  };

  let on: Route | null = null;
  return {
    board,
    front,
    wear(route: Route | null) {
      on = route;
      board.visible = route !== null;
      if (!route) return;
      const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
      draw(route, font);
      // the first time, the letters may still be on their way
      document.fonts?.load(`600 78px ${font}`).then(
        () => on === route && draw(route, font),
        () => {},
      );
    },
    dispose() {
      on = null;
      face.dispose();
    },
  };
}

/** The jeepney, with Ag on the roof. */
export function makeJeep(paint: Material, glass: Material, onload = () => {}) {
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
    aside(() => banga(a, mood === "down" ? "happy" : mood));
    const m = a.mesh(agPaint);
    ag.add(m);
    return m;
  });
  ag.position.set(-0.2, 3.02, 0);
  ag.rotation.y = 0.12;
  jeep.add(ag);
  const scoop = new Build();
  aside(() => {
    scoop.geo(new ConeGeometry(0.86, 0.7, 9), "#fffdf4", { p: [0, 0.35, 0] }, 0.05);
    scoop.ball(0.16, "#fff", 0.3, 0.3, 0.4);
    scoop.ball(0.16, "#fff", -0.3, 0.35, 0.3);
  });
  const rice = scoop.mesh(agPaint);
  jeep.add(rice);

  const beam = makeBeam();
  jeep.add(beam);
  const { board, front, wear, dispose } = makeBoard(onload);
  jeep.add(board);
  jeep.userData.id = "jeep";
  const roadmap = stopAt("roadmap")!;

  return {
    o: jeep,
    ag,
    wear,
    dispose,
    light(p: Light) {
      agPaint.emissive.set(p.ag);
      front.emissive.set(p.ag);
      beam.visible = p.beam > 0.01;
      beam.material.opacity = p.beam;
    },
    /** Puts the jeepney on the road, or on its way to the map, for a camera at x. */
    drive(
      x: number,
      { jeepAt, spin = 0, mood = "hello", squash = 1, breath = 0, rice: fall = null, bump = 0, lean = 0, onMap }: Ride,
    ) {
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
        m.scale.set(1 - breath / 2, 1 + breath, 1 - breath / 2);
      });
      rice.visible = fall !== null;
      if (fall !== null) rice.position.set(-0.2, mix(9.5, 5.3, fall * fall), 0);
      const thin = AG_SIZE / Math.sqrt(squash);
      ag.scale.set(thin, AG_SIZE * squash, thin);
    },
  };
}
