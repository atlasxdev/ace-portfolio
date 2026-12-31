"use client";

import { Check, Maximize2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useTown, useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { NOTES, TOWNS, WATERS, watersOf } from "@/data/calamba";
import { cn } from "@/lib/utils";
import type { Fishing } from "@/town/fishing";
import { DOCK, LAKE, PORTS, TALIM } from "@/town/shores";

// North is up and east is to the right, so both ways round from the town. It's narrower than the lake we sail on,
// because Calamba's shore is longer there than it really is.
const SX = 0.142;
const SY = 0.196;
const EDGE = {
  x: LAKE.reduce((n, [x]) => Math.max(n, x), 0) + 60,
  z: LAKE.reduce((n, [, z]) => Math.max(n, z), 0) + 84,
};
const at = (x: number, z: number) => [(EDGE.x - x) * SX, (EDGE.z - z) * SY] as const;
const WIDE = at(LAKE.reduce((n, [x]) => Math.min(n, x), 0) - 120, 0)[0];
const HIGH = at(0, -140)[1];
const shape = (points: [number, number][]) =>
  points
    .map(([x, z]) =>
      at(x, z)
        .map((n) => n.toFixed(1))
        .join(),
    )
    .join(" ");
const share = (x: number, z: number) => {
  const [u, v] = at(x, z);
  return { left: `${(u / WIDE) * 100}%`, top: `${(v / HIGH) * 100}%` };
};

const PLACES = [
  { id: WATERS[0], label: "Calamba", ...share(DOCK.x, 4), side: "below" },
  ...TOWNS.map(({ id, label }) => {
    const { x, z } = PORTS.find((p) => p.id === id)!;
    const side = { paete: "left", talim: "left", muntinlupa: "right" }[id] ?? "above";
    return { id, label, ...share(x, z), side };
  }),
];

/** The map of the lake: where the bangka is, where you've been, and a town to tap to sail there. */
export function Chart({ sea }: { sea: Fishing }) {
  const town = useTown();
  const reading = useTownState((s) => s.picked !== null);
  const {
    open: ready,
    visited,
    port,
    bound,
    notes,
    note,
  } = useSyncExternalStore(sea.subscribe, sea.getState, sea.getState);
  // on a phone it's a small one in the corner until it's asked for
  const [large, setLarge] = useState(false);
  if (!ready) return null;

  return (
    <section
      className="chart"
      aria-label="Map of Laguna de Bay"
      data-large={large || undefined}
      data-aside={reading || note !== null || undefined}>
      <Land />
      <Bangka sea={sea} />
      <ul>
        {PLACES.map(({ id, label, left, top, side }) => {
          const been = id === WATERS[0] || visited.includes(id);
          const bottle = NOTES.some((_, n) => watersOf(n) === id && !notes.includes(n));
          return (
            <li key={id} style={{ left, top }} data-side={side}>
              <button
                type="button"
                data-been={been || undefined}
                data-bound={bound === id || undefined}
                aria-current={port === id || undefined}
                onClick={(e) => {
                  setLarge(false);
                  // the space bar is for fishing again, unless that's what pressed this
                  if (e.detail) e.currentTarget.blur();
                  town.sailTo(id);
                }}>
                <i aria-hidden>{been && <Check strokeWidth={4} />}</i>
                <span>
                  <span className="sr-only">Sail to </span>
                  {label}
                </span>
                {bottle && (
                  <svg
                    viewBox="0 0 12 22"
                    className="chart-bottle"
                    role="img"
                    aria-label="There’s a bottle to find here">
                    <path d="M4 0h4v5l3 4v13H1V9l3-4z" fill="#b9ecd5" />
                    <path d="M4 0h4v3H4z" fill="#a9743e" />
                    <path d="M3 12h6v7H3z" fill="#fff6dc" />
                  </svg>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p>
        {visited.length} of {TOWNS.length} towns
      </p>
      <div className="chart-size" data-open={!large || undefined}>
        <Button
          variant={large ? "ink" : "ghost"}
          size="icon"
          className={cn("size-full", !large && "items-end justify-end bg-transparent p-1.5 hover:bg-transparent")}
          aria-label={large ? "Make the map small" : "Open the map"}
          onClick={() => setLarge(!large)}>
          {large ? <X className="size-5" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
        </Button>
      </div>
    </section>
  );
}

/** The lake with land round it, in flat facets like everything else. */
function Land() {
  return (
    <svg viewBox={`0 0 ${WIDE.toFixed(0)} ${HIGH.toFixed(0)}`} className="chart-land" aria-hidden>
      <rect width="100%" height="100%" fill="#a9c961" />
      <path d={`M0 0h${WIDE * 0.3}L0 ${HIGH * 0.5}z`} fill="#bad673" />
      <path d={`M${WIDE} 0v${HIGH * 0.72}L${WIDE * 0.66} 0z`} fill="#8fb551" />
      <path d={`M${WIDE} ${HIGH}V${HIGH * 0.6}L${WIDE * 0.6} ${HIGH}z`} fill="#7fa849" />
      <polygon points={shape(LAKE)} fill="#e6cf98" stroke="#e6cf98" strokeWidth="7" strokeLinejoin="round" />
      <polygon points={shape(LAKE)} fill="#1c7391" />
      <clipPath id="chart-water">
        <polygon points={shape(LAKE)} />
      </clipPath>
      <g clipPath="url(#chart-water)">
        <path d={`M0 ${HIGH}L${WIDE * 0.3} ${HIGH * 0.2}L${WIDE * 0.55} ${HIGH}z`} fill="#2583a1" />
        <path d={`M${WIDE * 0.55} ${HIGH}L${WIDE * 0.72} ${HIGH * 0.1}L${WIDE * 0.9} ${HIGH}z`} fill="#18677f" />
        <path d={`M${WIDE * 0.2} 0h${WIDE * 0.3}L${WIDE * 0.32} ${HIGH * 0.4}z`} fill="#18677f" />
      </g>
      <polygon points={shape(TALIM)} fill="#8fb551" stroke="#e6cf98" strokeWidth="3" strokeLinejoin="round" />
      <polygon points={shape([TALIM[0], TALIM[1], TALIM[2], [-86, 318]])} fill="#a9c961" />
    </svg>
  );
}

/** Where the bangka is and which way it points, a few times a second. */
function Bangka({ sea }: { sea: Fishing }) {
  const boat = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let turned = 0;
    let was = "";
    const put = () => {
      const { x, z, face } = sea.boat;
      const { left, top } = share(x, z);
      const to = (Math.atan2(Math.sin(face) * SY, -Math.cos(face) * SX) * 180) / Math.PI;
      // the short way round, so it never spins
      turned += ((((to - turned) % 360) + 540) % 360) - 180;
      const now = `${left} ${top} ${turned.toFixed(0)}`;
      if (now === was || !boat.current) return;
      was = now;
      Object.assign(boat.current.style, { left, top, rotate: `${turned.toFixed(0)}deg` });
    };
    put();
    const every = setInterval(put, 100);
    return () => clearInterval(every);
  }, [sea]);
  return (
    <div ref={boat} className="chart-boat" aria-hidden>
      <svg viewBox="-13 -8 26 16">
        <path
          d="M-10 0-6-3.4H5L12 0 5 3.4H-6z"
          fill="#fffaf0"
          stroke="#0d2f3a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M-6 0H4" stroke="#e0382b" strokeWidth="2.6" />
        <path d="M-6-7H5M-6 7H5" stroke="#fffaf0" strokeWidth="1.8" />
      </svg>
    </div>
  );
}
