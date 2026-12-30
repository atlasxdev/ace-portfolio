import Image from "next/image";
import Link from "next/link";

export type Place = { label: string; href: string; color: string };

type Point = [x: number, y: number];

const GROUND = ["#6fb243", "#7cbd4c", "#64a63c", "#86c654", "#74b647"];
const WATER = ["#1d7fa0", "#23879f", "#1a7396"];

/** The same number every time for the same spot, so the map never changes shape. */
const noise = (i: number, j: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The land in facets, like the town's own, with the lake along the bottom. */
const FACETS = (() => {
  const across = 12;
  const down = 9;
  const corner = (i: number, j: number): Point => [
    ((i + (i % across ? noise(i, j) - 0.5 : 0) * 0.7) / across) * 100,
    ((j + (j % down ? noise(j, i + 40) - 0.5 : 0) * 0.7) / down) * 100,
  ];
  const facets: { d: string; fill: string }[] = [];
  for (let i = 0; i < across; i++)
    for (let j = 0; j < down; j++) {
      const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      for (const [k, tri] of [
        [a, b, c],
        [a, c, d],
      ].entries()) {
        const shades = j === down - 1 ? WATER : GROUND;
        facets.push({
          d: `M${tri.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L")}Z`,
          fill: shades[Math.floor(noise(i * 2 + k, j + 7) * shades.length)],
        });
      }
    }
  return facets;
})();

/** Where each place is: along the road in order, which turns back at the end of every row. */
function lay(count: number, across: number): Point[] {
  const rows = Math.ceil(count / across);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / across);
    const col = row % 2 ? across - 1 - (i % across) : i % across;
    const wobble = (noise(i, across) - 0.5) * 5;
    return [((col + 0.5) / across) * 100, ((row + 0.4) / rows) * 92 + 1.5 + wobble];
  });
}

/** A smooth line through all of them. */
function road(at: Point[]) {
  const [first] = at;
  const last = at[at.length - 1];
  const p: Point[] = [[-6, first[1] + 4], ...at, [last[0] < 50 ? -6 : 106, last[1] + 3]];
  let d = `M${p[0].join(" ")}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    const k = 5.2;
    d += `C${[b[0] + (c[0] - a[0]) / k, b[1] + (c[1] - a[1]) / k, c[0] - (e[0] - b[0]) / k, c[1] - (e[1] - b[1]) / k, ...c].map((v) => v.toFixed(2)).join(" ")}`;
  }
  return d;
}

/** What stands between the rows, in facets: [width, height, then each shape's colour and points]. */
const SIGHTS: [w: number, h: number, ...shapes: [string, string][]][] = [
  // Mt. Makiling
  [
    104,
    46,
    ["#3f7d43", "0,46 22,22 34,28 52,2 52,46"],
    ["#2f6638", "52,2 66,18 76,14 104,46 52,46"],
    ["#549a4d", "22,22 34,28 26,46 0,46"],
  ],
  [
    58,
    40,
    ["#7a4b2c", "13,30 17,30 17,40 13,40"],
    ["#2f7d3b", "15,2 15,32 2,32"],
    ["#43a04b", "15,2 28,32 15,32"],
    ["#7a4b2c", "41,33 45,33 45,40 41,40"],
    ["#2f7d3b", "43,14 43,34 33,34"],
    ["#43a04b", "43,14 54,34 43,34"],
  ],
  [
    50,
    38,
    ["#f3e3c3", "6,18 26,18 26,38 6,38"],
    ["#d9c39a", "26,18 44,18 44,38 26,38"],
    ["#c73b2c", "0,19 16,4 32,19"],
    ["#a22d21", "16,4 38,4 50,19 32,19"],
    ["#2d6f8f", "31,24 39,24 39,31 31,31"],
    ["#7a4b2c", "12,26 19,26 19,38 12,38"],
  ],
];
const BOAT: (typeof SIGHTS)[number] = [
  64,
  34,
  ["#fffaf0", "30,0 30,20 10,20"],
  ["#ffc22e", "33,4 50,20 33,20"],
  ["#c73b2c", "2,23 62,23 52,33 12,33"],
];

function Sight({ of: [w, h, ...shapes], x, y }: { of: (typeof SIGHTS)[number]; x: number; y: number }) {
  return (
    <svg
      className="map-sight"
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-hidden>
      {shapes.map(([fill, points]) => (
        <polygon key={points} points={points} fill={fill} />
      ))}
    </svg>
  );
}

/** The town as a map you can point at: every barangay on the one road, and the jeepney where you are. */
export function TownMap({
  places,
  here,
  across,
  onPick,
}: {
  places: Place[];
  /** The address of the place you're at. */
  here: string;
  /** How many places to a row. */
  across: number;
  onPick: () => void;
}) {
  const at = lay(places.length, across);
  const line = road(at);
  const rows = Math.ceil(places.length / across);
  return (
    <nav className="town-map" aria-label="Map of the town">
      <svg className="map-land" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {FACETS.map(({ d, fill }) => (
          <path key={d} d={d} fill={fill} stroke={fill} />
        ))}
        <path className="map-verge" d={line} />
        <path className="map-road" d={line} />
        <path className="map-dashes" d={line} />
      </svg>
      {Array.from({ length: (rows - 1) * (across - 1) }, (_, i) => (
        <Sight
          key={i}
          of={SIGHTS[(i + Math.floor(i / (across - 1))) % SIGHTS.length]}
          x={(((i % (across - 1)) + 1) / across) * 100}
          y={((Math.floor(i / (across - 1)) + 1) / rows) * 92 + 1.5}
        />
      ))}
      <Sight of={BOAT} x={78} y={94} />
      <ol>
        {places.map(({ label, href, color }, i) => (
          <li key={href} style={{ left: `${at[i][0]}%`, top: `${at[i][1]}%`, "--c": color } as React.CSSProperties}>
            <Link href={href} aria-current={href === here ? "location" : undefined} onClickCapture={onPick}>
              {href === here ? <Image src="/town/mini.png" alt="" width={88} height={55} /> : <i />}
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
