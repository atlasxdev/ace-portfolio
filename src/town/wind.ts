import { type Material, ShaderChunk } from "three";

// How things in the town move by themselves, worked out on the graphics card.

/** How a corner built with `Build.alive` moves. Under 0 it's cloth, and this much of it is loose. */
export const cloth = (loose: number) => -loose;
/** On the water. `along` is how far it is from the middle of the boat, which rolls. */
export const afloat = (along = 0) => 10 + along / 10;
/** A tree in the wind: more the higher up, and most at the tips of the leaves. */
export const bend = (x: number, y: number, z: number) =>
  Math.max(0, (y - 1) / 10) ** 1.4 * 0.42 + (y > 3 ? Math.hypot(x, z) * 0.03 : 0);

// ── On the graphics card ───────────────────────────────────────────────────
/** What every moving material shares: the clock in seconds, 1 while there's any wind, and how dark it is. */
export type Air = Record<"tick" | "wind" | "dark", { value: number }>;
export type Moves = {
  /** What to declare, for the corners and for the faces. */
  head?: string;
  face?: string;
  /** Moves `transformed`. The shadow on it stays where it would be at rest. */
  move?: string;
  /** After the corner has its colour. */
  color?: string;
  /** After the face has its colour, and after it has its own light. */
  tint?: string;
  shine?: string;
};

/** The street lamps, skipped while they're off. Working them out for every dot is a tenth of the picture. */
const LAMPS = ShaderChunk.lights_fragment_begin.replace(
  /getPointLightInfo\([^;]*;[\s\S]*?RE_Direct\([^;]*;/,
  (lamp) => `if (pointLight.color != vec3(0.)) {\n${lamp}\n}`,
);

/** Adds movement to one of the town's materials. It has to be done before anything is drawn with it. */
export function teach(
  mat: Material,
  name: string,
  air: Air,
  { head = "", face = "", move, color, tint, shine }: Moves,
) {
  mat.customProgramCacheKey = () => name;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air);
    const after = (code: string, part: string, more?: string) =>
      more ? code.replace(`#include <${part}>`, `#include <${part}>\n${more}`) : code;
    s.vertexShader = after(
      `attribute float stir;\nuniform float tick, wind, dark;\n${head}\n${s.vertexShader}`,
      "color_vertex",
      color,
    );
    if (move) {
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        `vec3 rest = transformed;\n${move}\n#include <project_vertex>\ntransformed = rest;`,
      );
    }
    s.fragmentShader = after(after(face + s.fragmentShader, "color_fragment", tint), "emissivemap_fragment", shine);
    s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", LAMPS);
  };
}

/** The long waves, which boats ride too. */
const SWELL = `
float swell(vec2 p) { return sin(p.x * .16 + tick * .9) * .1 + sin(p.x * .07 - p.y * .21 + tick * .7) * .12; }`;

export const WIND: Moves = {
  head: SWELL,
  move: `
vec3 at = transformed;
if (stir > 5.) {
  float roll = (stir - 10.) * 10.;
  transformed.y += wind * (swell(at.xz) + sin(tick * .8 + at.x * .3) * .07 + roll * .028 * sin(tick * .65 + at.x * .02));
} else if (stir < 0.) {
  float gust = .7 + .3 * sin(tick * .5 + at.x * .06);
  transformed.z -= wind * stir * gust * (.75 * sin(tick * 3.4 - at.x * 1.1) + .35 * sin(tick * 5.3 - at.x * 2.3));
  transformed.x -= wind * stir * gust * .3 * sin(tick * 2.6 - at.x * .8);
} else if (stir > 0.) {
  float gust = sin(tick * .85 - at.x * .05 + at.z * .07) + .45 * sin(tick * 1.9 - at.x * .12);
  transformed.x += wind * stir * (gust + .5 + .4 * sin(tick * 3.1 + at.x * 1.3 + at.z * 1.7));
  transformed.z += wind * stir * .5 * sin(tick * 1.3 + at.x * .4 + at.z * .9);
  transformed.y += wind * stir * .3 * sin(tick * 2.4 + at.x * 1.1 - at.z * 1.4);
}`,
};

export const WATER: Moves = {
  head: SWELL,
  move: `
vec2 at = transformed.xz;
transformed.y += wind * (swell(at) + sin(at.x * .83 + at.y * .5 + tick * 1.5) * .21 + sin(at.y * 1.07 - at.x * .37 + tick * 1.2) * .21);`,
};

/** `stir` is the window's own number. Each one is off now and then, and a few have the television on. */
export const WINDOWS: Moves = {
  head: `varying float lit;
float hash(float n) { return fract(sin(n) * 43758.5453); }`,
  move: `
lit = 1.;
if (stir > 0. && wind > 0.) {
  float every = 13. + 20. * hash(stir * 91.7);
  float t = tick / every + stir * 40.;
  float since = fract(t) * every;
  float on = step(.24, hash(floor(t) * 12.98 + stir * 78.2));
  if (since < .55) on *= step(.4, fract(since * 5.5));
  if (hash(stir * 33.1) > .86) on *= .62 + .38 * hash(floor(tick * 5.) + stir);
  lit = mix(1., on, dark);
}`,
  face: "varying float lit;\n",
  tint: "diffuseColor.rgb *= mix(.22, 1., lit);",
  shine: "totalEmissiveRadiance *= lit;",
};

/** `stir` is the middle of the cloud. They come round again on the other side. */
const SKY = 640;
export const CLOUDS: Moves = {
  move: `transformed.x += mod(stir + tick * .9 * wind + ${SKY / 2}., ${SKY}.) - ${SKY / 2}. - stir;`,
};

/** `stir` says which part of somebody it is: 1 their shirt, 2 and 3 their legs, 4 and 5 their arms. */
export const WALK: Moves = {
  head: "attribute vec3 shirt;\nattribute vec2 step2;",
  color: "if (stir == 1. || stir > 3.) vColor.rgb *= shirt;",
  move: `
if (stir > 1.) {
  bool arm = stir > 3.;
  float a = sin(step2.x) * step2.y * (arm ? -.5 : .62) * (mod(stir, 2.) < .5 ? 1. : -1.);
  float hip = arm ? 1.44 : .8;
  vec2 q = vec2(transformed.y - hip, transformed.z);
  transformed.y = hip + q.x * cos(a) - q.y * sin(a);
  transformed.z = q.x * sin(a) + q.y * cos(a);
}
transformed.y += abs(cos(step2.x)) * .05 * step2.y;`,
};

/** `stir` is how far out along the wing. */
export const FLAP: Moves = {
  head: "attribute float own;",
  move: `
float beat = tick * 7.5 + own * 6.;
float glide = smoothstep(-.35, .3, sin(tick * .55 + own * 1.7));
transformed.y += stir * mix(.28, sin(beat) * .62, glide) - .12 * sin(beat) * glide;`,
};
