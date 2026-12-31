import {
  BackSide,
  CircleGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type PerspectiveCamera,
  PointLight,
  type Scene,
  ShaderMaterial,
  Vector3,
} from "three";
import { Build, clamp, mix, rnd, rr } from "./kit";
import type { Light } from "./light";
import { HOME, STOPS } from "./road";

/** A dome in flat facets, shaded from the horizon up. */
function makeDome() {
  const radius = 700;
  const geometry = new IcosahedronGeometry(radius, 13);
  const pos = geometry.attributes.position;
  const up: number[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3 / radius;
    const j = (rnd() - 0.5) * 0.03;
    up.push(y + j, y + j, y + j);
  }
  geometry.setAttribute("t", new Float32BufferAttribute(up, 1));
  const top = new Color();
  const low = new Color();
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { a: { value: top }, b: { value: low } },
    vertexShader:
      "attribute float t; varying float v; void main(){ v=t; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader:
      "uniform vec3 a,b; varying float v; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(0.0,0.34,v)),1.); \n#include <colorspace_fragment>\n }",
  });
  const mesh = new Mesh(geometry, material);
  // last, so it only fills in what's left
  mesh.renderOrder = 5;
  return { mesh, top, low };
}

function makeClouds() {
  const b = new Build();
  for (const [x, y, s] of [
    [-150, 92, 1.2],
    [-74, 74, 0.9],
    [92, 88, 1.25],
    [168, 70, 1],
    [10, 112, 1],
    [235, 104, 1.3],
    [-240, 80, 1.3],
  ]) {
    const puffs = () => {
      for (let i = 0; i < 6; i++) {
        const r = rr(6, 10.5) * (1 - Math.abs(i - 2.5) * 0.13);
        b.ball(r, "#ffffff", (i - 2.5) * 8.5, rr(-1, 2.5), rr(-3, 3), [1.25, 0.55, 0.9], 0, 0.03);
      }
    };
    b.at(x, y, 0, 0, () => b.alive(puffs, () => x), s);
  }
  return b;
}

function makeStars() {
  const b = new Build();
  const far = 620;
  for (let i = 0; i < 240; i++) {
    const a = rr(-1.5, 1.5);
    const e = rr(0.1, 0.8);
    b.ball(
      rr(0.5, 1.25),
      "#dfe8ff",
      Math.sin(a) * Math.cos(e) * far,
      Math.sin(e) * far,
      -Math.cos(a) * Math.cos(e) * far,
    );
  }
  return b.mesh(new MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }), false);
}

const SUNRISE = 5.7;
const SUNSET = 18.1;

/**
 * The sky and every light in the town: the sun or moon you see, the light it
 * casts, the clouds, the stars, and two street lamps that follow you.
 */
export function makeSky(scene: Scene, shadow: number) {
  const fog = new Fog("#fff", 100, 420);
  scene.fog = fog;
  const dome = makeDome();
  const disc = new Mesh(new CircleGeometry(15, 9), new MeshBasicMaterial({ fog: false }));
  const cloudPaint = new MeshLambertMaterial({ vertexColors: true, fog: false });
  const clouds = makeClouds().mesh(cloudPaint, false);
  const stars = makeStars();
  // out on the lake you can look any way, so there's sky all the way round
  const round = [Math.PI / 2, Math.PI, -Math.PI / 2].map((turn) => {
    const o = new Group();
    const more = new Mesh(clouds.geometry, cloudPaint);
    more.position.z = -370;
    o.add(more);
    o.rotation.y = turn;
    o.visible = false;
    return o;
  });
  const behind = new Mesh(stars.geometry, stars.material);
  behind.rotation.y = Math.PI;

  const sun = new DirectionalLight("#fff", 3);
  const hemi = new HemisphereLight("#fff", "#888", 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadow, shadow);
  /** How much of the town the sun's shadows cover, more of it for a look from above. */
  let wide = 0;
  const cover = (k: number) => {
    if (wide === k) return;
    wide = k;
    const [w, h] = [75 * k, 60 * k];
    Object.assign(sun.shadow.camera, { left: -w, right: w, top: h, bottom: -h, near: 10, far: 330 * k });
    sun.shadow.camera.updateProjectionMatrix();
  };
  cover(1);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  const lamp = new PointLight("#ffc27a", 0, 46, 1.9);
  const lamp2 = lamp.clone();
  scene.add(dome.mesh, disc, clouds, ...round, stars, behind, sun, sun.target, hemi, lamp, lamp2);
  const dir = new Vector3();

  return {
    clouds,
    /** The colours of the hour. */
    light(p: Light) {
      fog.color.set(p.fog);
      dome.top.set(p.top);
      dome.low.set(p.low);
      disc.material.color.set(p.disc);
      cloudPaint.color.set(p.cloud);
      cloudPaint.emissive.set(p.cloud).multiplyScalar(p.cloudE);
      stars.visible = p.star > 0.05;
      stars.material.opacity = p.star;
      sun.color.set(p.sun);
      sun.intensity = p.sunI;
      hemi.color.set(p.sky);
      hemi.groundColor.set(p.ground);
      hemi.intensity = p.hemi;
    },
    /**
     * Moves the sky along with the camera, which looks at (x, z) from `back`
     * away. `above` is for looking down on the town, at another x.
     */
    follow(
      cam: PerspectiveCamera,
      x: number,
      z: number,
      back: number,
      p: Light,
      above?: { k: number; x: number; need: number; out: number } | 0,
    ) {
      fog.near = back + 90;
      fog.far = back + 760;
      dome.mesh.position.copy(cam.position);
      stars.position.copy(cam.position);
      const out = above ? above.out : 0;
      const low = mix(0, -8, clamp(x / HOME));
      clouds.position.set(mix(x, above ? above.x : x, out) * 0.95 + (p.hour - 10) * 2.2, low, mix(-330, z - 370, out));
      for (const o of round) {
        o.visible = out > 0.5;
        if (above) o.position.set(above.x, low, z);
      }
      behind.position.copy(cam.position);
      behind.visible = stars.visible && out > 0.5;

      dir.set(...p.dir).normalize();
      const high = above && above.k > 0.35;
      // in steps, so the shadows' edges don't crawl as you zoom
      cover(high ? (above.need > 110 ? 2.4 : above.need > 62 ? 1.6 : 1) : 1);
      const under = high ? above.x : x;
      sun.position.set(under, 0, z).addScaledVector(dir, 150 * wide);
      sun.target.position.set(under, 0, z);

      // the sun crosses from left to right and sets behind the hills; then the moon takes over
      const t = (p.hour - SUNRISE) / (SUNSET - SUNRISE);
      const up = t > 0 && t < 1;
      const across = up ? mix(-0.4, 0.4, t) : -0.36;
      const tall = up ? 34 + Math.sin(t * Math.PI) ** 0.7 * 118 : 142;
      const turning = Math.min(Math.abs(p.hour - SUNRISE), Math.abs(p.hour - SUNSET));
      disc.position.set(cam.position.x + across * 520, tall, cam.position.z - 560);
      disc.scale.setScalar(p.size * clamp(turning * 7, 0.01));
      disc.lookAt(cam.position);

      // one lamp at the nearest stop; at the name on the hill, one either side of it
      if (x > 26) {
        const near = STOPS.reduce((a, s) => (Math.abs(s.x - x) < Math.abs(a.x - x) ? s : a));
        lamp.intensity = p.lamp * 520 * clamp(1.5 - Math.abs(near.x - x) / 16);
        lamp.position.set(near.x, 9, near.z + 9);
        // the widest places need another lamp, for their arch
        const arch = near.brgy && near.x - near.brgy.arch > 20 ? near.brgy.arch : null;
        lamp2.intensity = arch === null ? 0 : lamp.intensity * 0.8;
        lamp2.position.set(arch ?? 0, 9, near.z + 12);
      } else {
        lamp.intensity = p.lamp * 330 * clamp(1.6 - x / 16);
        lamp.position.set(4, 9, -2);
        lamp2.intensity = lamp.intensity;
        lamp2.position.set(-24, 9, -2);
      }
    },
    dispose() {
      sun.dispose();
    },
  };
}
