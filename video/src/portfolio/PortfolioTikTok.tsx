import type { CSSProperties, ReactNode } from "react";
import { useMemo } from "react";
import { AbsoluteFill, Html5Audio, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CLASH } from "../kit";
import EDIT from "./edit.json";
import TAPS from "./taps.json";

/*
 * The portfolio as one jeepney ride through Calamba, one day long: it sets off at sunrise, gets to the letterbox
 * after dark, and the sun's coming up again as it ends, so it loops. Everything in it is the real site, filmed by
 * scripts/portfolio/film.mjs, one clip to a shot. edit.json says what order they're in, how long each is and what's
 * said over it; the music (scripts/portfolio/sound.mjs) reads the same file. 144 beats a minute, 25 frames a beat.
 */

const BEAT = 25;
const RED = "#d23a2a";
const YELLOW = "#ffc22e";
const INK = "#0d2f3a";
const CREAM = "#fffaf0";
const LEAF = "#1f7a68";

type Say = { at: number; to?: number; low?: boolean; loud?: boolean; top?: number; size?: number; hops?: number[]; lines: string[] };
type Shot = { shot: string; beats: number; says: Say[] };
type Press = { f: number; kind: string; path: number[][] };

let clock = 0;
const SHOTS = (EDIT as Shot[]).map((s) => {
  const from = clock;
  clock += s.beats * BEAT;
  return { ...s, from, frames: s.beats * BEAT };
});
export const PORTFOLIO_DURATION = clock;
const startOf = (shot: string) => SHOTS.find((s) => s.shot === shot)?.from;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

// ── Lettering ───────────────────────────────────────────────────────────────────────────────────
// Cut out of board and painted like the name on the hill: a face, deep sides, and an ink edge to stand off the sky.

/** TikTok's own buttons and words are above, below and to the right of this. */
const LEFT = 64;
const WIDTH = 860;
const TOP = 244;
const LOW = 1262;
const BIGGEST = 116;
const LEADING = 1.1;

const deep = (n: number, colour: string, by = 1) => Array.from({ length: n }, (_, i) => `${((i + 1) * by * 0.45).toFixed(1)}px ${(i + 1) * by}px 0 ${colour}`).join(",");

let ruler: CanvasRenderingContext2D | null = null;
const measure = (text: string) => {
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return text.length * 60;
  ruler.font = `600 100px "${CLASH}"`;
  return [...text].reduce((w, c) => w + ruler!.measureText(c).width - 1 + (c === " " ? GAP * 100 : 0), 0);
};
/** Extra room between words, since the edge around each letter eats into it. In ems. */
const GAP = 0.13;

/** Where a letter is: it drops in, or hops up from under the first line, lands with a squash, and is left behind when the jeepney goes. */
function letter(f: number, lands: number, goes: number, hops: number[], up: boolean): CSSProperties {
  const before = lands - f;
  if (before > 11) return { opacity: 0 };
  let y = 0;
  let sx = 1;
  let sy = 1;
  let turn = 0;
  if (before > 0) {
    const u = before / 11;
    y = up ? 330 * u ** 1.6 - 200 * u * (1 - u) : -330 * u * u - 40 * u;
    sy = 1 + 0.2 * u;
    sx = 1 - 0.1 * u;
    turn = up ? -10 * u : 10 * u;
    // out of nowhere: it grows as it comes
    if (up) [sx, sy] = [sx * (1 - 0.7 * u ** 2), sy * (1 - 0.7 * u ** 2)];
  } else {
    const t = -before;
    const ring = Math.exp(-t / 5.5) * Math.cos(t * 0.62);
    sy = 1 - 0.3 * ring;
    sx = 1 + 0.16 * ring;
    y = -16 * Math.exp(-t / 7) * Math.max(0, Math.sin(t * 0.32));
  }
  for (const hop of hops) {
    const t = f - hop;
    if (t <= -5 || t > 24) continue;
    if (t < 0) y -= 26 * (1 - (t / 5) ** 2);
    else {
      const ring = Math.exp(-t / 5) * Math.cos(t * 0.62);
      sy -= 0.24 * ring;
      sx += 0.12 * ring;
    }
  }
  let x = 0;
  let lean = 0;
  if (f > goes) {
    const u = (f - goes) / 13;
    if (u >= 1) return { opacity: 0 };
    x = -1250 * u ** 2.4;
    lean = 16 * Math.min(1, u * 2.4);
  }
  return { transform: `translate(${x}px, ${y}px) rotate(${turn}deg) skewX(${lean}deg) scale(${sx}, ${sy})` };
}

function Board({ say }: { say: Say }) {
  const f = useCurrentFrame();
  const size = useMemo(() => Math.min(say.size ?? BIGGEST, ...say.lines.map((l) => (WIDTH / measure(l)) * 100)), [say]);
  // the first one's already up when the film starts, so its first frame can be read
  const early = say.at === 0 ? -19 : 0;
  const depth = Math.round(size * 0.1);
  const lines = say.lines.map((line, k) => {
    const letters = [...line];
    return letters.map((c, i) => {
      const lands = say.at * BEAT + early + k * 12.5 + i * (say.at === 0 ? 0.4 : 0.9);
      const goes = say.to === undefined ? Infinity : say.to * BEAT + i * 0.35 + k * 1.5;
      return { c, style: letter(f, lands, goes, (say.hops ?? []).map((h) => h * BEAT + i * 0.5), k > 0) };
    });
  });
  const last = (say.to ?? 99) * BEAT + 24;
  if (f < say.at * BEAT - 12 || f > last) return null;
  const layer = (paint: (k: number) => CSSProperties) => (
    <div style={{ position: "absolute", left: LEFT, top: say.top ?? (say.low ? LOW : TOP), width: 1080 }}>
      {lines.map((letters, k) => (
        <div key={k} style={{ whiteSpace: "pre", height: size * LEADING, lineHeight: `${size * LEADING}px`, ...paint(k) }}>
          {letters.map(({ c, style }, i) => (
            <span key={i} style={{ display: "inline-block", transformOrigin: "50% 82%", marginRight: size * (c === " " ? GAP : -0.01), ...style }}>
              {c}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill style={{ fontFamily: CLASH, fontWeight: 600, fontSize: size }}>
      {layer(() => ({ color: INK, WebkitTextStroke: `${size * 0.13}px ${INK}`, strokeLinejoin: "round", textShadow: deep(depth + 5, INK) }))}
      {layer((k) => {
        const loud = say.loud || (k === say.lines.length - 1 && k > 0);
        return { color: loud ? YELLOW : CREAM, textShadow: deep(depth, loud ? RED : "#c9b48a") };
      })}
    </AbsoluteFill>
  );
}

// ── A finger ────────────────────────────────────────────────────────────────────────────────────

/** Nine sides, like the sun over the town. */
const nine = (r: number, turn = 0) =>
  Array.from({ length: 9 }, (_, i) => {
    const a = turn + (i / 9) * Math.PI * 2;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");

function Finger({ x, y, down, fade = 1 }: { x: number; y: number; down: number; fade?: number }) {
  const r = mix(40, 29, down);
  return (
    <g transform={`translate(${x} ${y})`} opacity={fade}>
      <polygon points={nine(r + 5)} fill={INK} opacity={0.55} transform="translate(3 6)" />
      <polygon points={nine(r)} fill={CREAM} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <polygon points={nine(r * 0.5, 0.3)} fill={mix(0, 1, down) > 0.5 ? RED : YELLOW} />
    </g>
  );
}

function Presses({ of }: { of: string }) {
  const f = useCurrentFrame();
  const presses = (TAPS as Record<string, Press[]>)[of] ?? [];
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      {presses.map((p) => {
        const t = f - p.f;
        if (t < -9 || t >= p.path.length) return null;
        const [x, y] = p.path[Math.max(0, t)];
        const near = clamp(-t / 9);
        const out = clamp(t / 20);
        const ease = 1 - (1 - out) ** 3;
        return (
          <g key={p.f}>
            {t >= 0 && out < 1 && (
              <g transform={`translate(${x} ${y})`} opacity={1 - out ** 2}>
                <polygon points={nine(mix(30, 104, ease), ease * 0.6)} fill="none" stroke={INK} strokeWidth={mix(20, 6, ease)} strokeLinejoin="round" />
                <polygon points={nine(mix(30, 104, ease), ease * 0.6)} fill="none" stroke={YELLOW} strokeWidth={mix(12, 2, ease)} strokeLinejoin="round" />
              </g>
            )}
            <Finger x={x + near * 46} y={y + near * 60} down={1 - near} fade={t < 0 ? 1 - near ** 2 : 1 - clamp((t - 7) / 8)} />
          </g>
        );
      })}
    </svg>
  );
}

/** A thumb going up the screen, which is all it takes to drive. */
function Swipe({ at }: { at: number }) {
  const f = useCurrentFrame() - at * BEAT;
  if (f < -6 || f > 30) return null;
  const u = clamp(f / 20);
  const e = 1 - (1 - u) ** 2.4;
  const y = (v: number) => mix(1490, 1120, v);
  const tail = 1 - (1 - clamp((f - 5) / 20)) ** 2.4;
  const fade = clamp((f + 6) / 6) * (1 - clamp((f - 20) / 9));
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <g opacity={fade}>
        <line x1={866} x2={866} y1={y(tail)} y2={y(e)} stroke={INK} strokeWidth={40} strokeLinecap="round" opacity={0.55} />
        <line x1={866} x2={866} y1={y(tail)} y2={y(e)} stroke={YELLOW} strokeWidth={24} strokeLinecap="round" />
      </g>
      <Finger x={866} y={y(e)} down={clamp((f + 6) / 6)} fade={fade} />
    </svg>
  );
}

// ── Between places ──────────────────────────────────────────────────────────────────────────────

/** Banderitas: the paper flags strung over a street at fiesta, on the way up through them. */
function Banderitas({ at }: { at: number }) {
  const t = useCurrentFrame() - at;
  if (t < -13 || t > 13) return null;
  const u = (t + 13) / 26;
  const y = mix(-2300, 2300, u);
  const colours = [RED, YELLOW, CREAM, LEAF, "#2456c7"];
  const w = 132;
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(0 ${y})`}>
        <rect x={-20} y={-200} width={1120} height={2320} fill={INK} />
        {Array.from({ length: 16 }, (_, row) => {
          const sway = Math.sin(t * 0.35 + row * 1.3) * 9;
          return (
            <g key={row} transform={`translate(${-300 + (row % 2) * (w / 2) + Math.sin(row * 2.1) * 50} ${row * 158 - 290})`}>
              {Array.from({ length: 13 }, (_, i) => (
                <polygon key={i} points={`${i * w + 5},0 ${(i + 1) * w - 5},0 ${i * w + w / 2 + sway * 2},176`} fill={colours[(i + row * 2) % 5]} />
              ))}
              <rect x={-20} y={-5} width={13 * w + 40} height={9} fill={CREAM} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** A letter comes out of the box, fills the picture, and carries on up. */
function Airmail({ at }: { at: number }) {
  const t = useCurrentFrame() - at;
  if (t < -24 || t > 16) return null;
  const up = clamp((t + 24) / 24);
  const grow = up ** 2.6;
  const size = mix(0.16, 2.5, grow);
  const y = t <= 0 ? mix(1270, 960, 1 - (1 - up) ** 2) : 960 - 3300 * (clamp(t / 16) ** 1.9);
  const turn = mix(-22, 0, up) + (t > 0 ? t * 0.35 : 0);
  const [w, h] = [1180, 800];
  const stripes = Math.ceil((w * 2 + h * 2) / 60);
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(540 ${y}) rotate(${turn}) scale(${size})`}>
        <rect x={-w / 2 + 8} y={-h / 2 + 16} width={w} height={h} fill={INK} opacity={0.45} />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={CREAM} />
        <clipPath id="edge">
          <path clipRule="evenodd" d={`M${-w / 2} ${-h / 2}h${w}v${h}h${-w}z M${-w / 2 + 30} ${-h / 2 + 30}v${h - 60}h${w - 60}v${-(h - 60)}z`} />
        </clipPath>
        <g clipPath="url(#edge)">
          {Array.from({ length: stripes }, (_, i) => (
            <polygon key={i} points={`${-w / 2 - h + i * 60},${h / 2} ${-w / 2 - h + i * 60 + 30},${h / 2} ${-w / 2 + i * 60 + 30},${-h / 2} ${-w / 2 + i * 60},${-h / 2}`} fill={i % 2 ? RED : "#2456c7"} />
          ))}
        </g>
        <polygon points={`${-w / 2 + 30},${-h / 2 + 30} ${w / 2 - 30},${-h / 2 + 30} 0,60`} fill="#f1e6cd" />
        <polyline points={`${-w / 2 + 30},${-h / 2 + 30} 0,60 ${w / 2 - 30},${-h / 2 + 30}`} fill="none" stroke="#d8c8a2" strokeWidth={5} />
        <polygon points={nine(74, 0.2)} transform="translate(0 52)" fill={RED} />
        <polygon points={nine(50, 0.2)} transform="translate(0 52)" fill={YELLOW} />
      </g>
    </svg>
  );
}

// ── The film ────────────────────────────────────────────────────────────────────────────────────

const Shown = ({ from, frames, children }: { from: number; frames: number; children: ReactNode }) => (
  <Sequence from={from} durationInFrames={frames} premountFor={30}>
    {children}
  </Sequence>
);

/** Where TikTok puts its own things, to check nothing's under them. */
const Guides = () => (
  <AbsoluteFill style={{ background: "rgba(255,0,80,0.28)", clipPath: "polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 0 220px, 940px 220px, 940px 1540px, 0 1540px, 0 220px)" }} />
);

export function PortfolioTikTok({ guides = false }: { guides?: boolean }) {
  const lift = startOf("aerial");
  const end = startOf("end");
  return (
    <AbsoluteFill style={{ background: INK }}>
      {SHOTS.map(({ shot, from, frames, says }) => (
        <Shown key={shot} from={from} frames={frames}>
          <OffthreadVideo src={staticFile(`portfolio/${shot}.mp4`)} muted style={{ width: 1080, height: 1920 }} />
          <Presses of={shot} />
          {shot === "ride" && [4.4, 5.6].map((b) => <Swipe key={b} at={b} />)}
          {says.map((say) => (
            <Board key={say.at} say={say} />
          ))}
        </Shown>
      ))}
      {lift !== undefined && <Banderitas at={lift} />}
      {end !== undefined && <Airmail at={end} />}
      <Html5Audio src={staticFile("portfolio/sound.wav")} volume={(f) => interpolate(f, [PORTFOLIO_DURATION - 6, PORTFOLIO_DURATION], [1, 0], { extrapolateLeft: "clamp" })} />
      {guides && <Guides />}
    </AbsoluteFill>
  );
}
