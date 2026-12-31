"use client";

import { Minus, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { AgFace } from "@/components/ag-face";
import { useTown, useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { LANDMARKS, TOWNS } from "@/data/calamba";
import { NAMES, PLACES } from "@/data/places";

const BangkaCard = dynamic(() => import("@/components/town/bangka"));

/** A sign over every barangay, for when you look down on the town, and closer in, over single buildings too. */
export function AboveSigns({ posts }: { posts: number }) {
  const town = useTown();
  const above = useTownState((s) => s.above);
  const picked = useTownState((s) => s.picked);
  const wide = useTownState((s) => s.wide);
  const boat = useTownState((s) => s.boat);
  if (!above) return null;
  return (
    <nav aria-label="The town, from above">
      <ul className="above-signs">
        {PLACES.map(({ id, label, color, holds, stop }) => (
          <li key={id} data-over={id} style={{ "--c": color } as React.CSSProperties}>
            <button
              type="button"
              aria-expanded={picked === id}
              // with a keyboard, the camera goes along to the one you're on
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && town.flyTo(stop)}
              onClick={() => town.pick(id)}>
              <b>{label}</b>
              <span>{id === "blog" ? `${posts} posts` : holds}</span>
            </button>
          </li>
        ))}
        {wide && !boat && (
          <li data-over="bangka" data-sight>
            <button type="button" className="board" onClick={town.board}>
              <b>Take the bangka</b>
            </button>
          </li>
        )}
        {wide &&
          LANDMARKS.map(({ id, label, color, holds }) => (
            <li key={id} data-over={id} data-sight style={{ "--c": color } as React.CSSProperties}>
              <button type="button" aria-expanded={picked === id} onClick={() => town.pick(id)}>
                <b>{label}</b>
                <span>{holds}</span>
              </button>
            </li>
          ))}
        {boat && <TownSigns />}
        {NAMES.map(({ id, what, sub, up }) => (
          <li key={id} data-over={id} data-up={up}>
            {/* everything here is in the panel's lists too, so the Tab key needn't stop at each */}
            <button type="button" tabIndex={-1} aria-expanded={picked === id} onClick={() => town.pick(id)}>
              <b>{what}</b>
              {sub && <span>{sub}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The towns round the lake, once you're out on it. They're out of sight till they've been put in their places. */
function TownSigns() {
  const town = useTown();
  const picked = useTownState((s) => s.picked);
  const sea = town.sea()!;
  const { open } = useSyncExternalStore(sea.subscribe, sea.getState, sea.getState);
  return (
    open &&
    TOWNS.map(({ id, label, color, holds }) => (
      <li key={id} data-over={id} data-sight data-out="" style={{ "--c": color } as React.CSSProperties}>
        <button type="button" aria-expanded={picked === id} onClick={() => town.pick(id)}>
          <b>{label}</b>
          <span>{holds}</span>
        </button>
      </li>
    ))
  );
}

/** The card is the same yellow by day and by night, so what is on it is too. */
const ZOOM = "bg-[#fffaf0] text-[#0d2f3a] hover:bg-white";

/** What to do up here, and the way back down. */
export function AboveCard() {
  const above = useTownState((s) => s.above);
  const boat = useTownState((s) => s.boat);
  if (boat) return <BangkaCard />;
  return above ? <Card /> : null;
}

function Card() {
  const town = useTown();
  const picked = useTownState((s) => s.picked !== null);
  const wide = useTownState((s) => s.wide);
  const back = useRef<HTMLButtonElement>(null);

  // The button that got you here is gone, and this one will be gone too: whoever is using a keyboard is taken along.
  useEffect(() => {
    let keys = Boolean(document.querySelector(":focus-visible"));
    const typed = () => void (keys = true);
    const pointed = () => void (keys = false);
    addEventListener("keydown", typed, true);
    addEventListener("pointerdown", pointed, true);
    back.current?.focus({ preventScroll: true });
    return () => {
      removeEventListener("keydown", typed, true);
      removeEventListener("pointerdown", pointed, true);
      const lost = !document.activeElement || document.activeElement === document.body;
      if (keys && lost) document.querySelector<HTMLElement>(".road-here")?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="above-card looking" data-beside={picked || undefined}>
      <AgFace className="w-14 [@media(max-aspect-ratio:1/1)]:w-11" />
      <p>Drag, zoom, and tap a place.</p>
      <div className="above-zoom" role="group" aria-label="Zoom">
        <Button
          variant="secondary"
          size="icon"
          className={ZOOM}
          aria-label="Further out"
          onClick={() => town.zoom(1 / 1.7)}>
          <Minus className="size-5" aria-hidden />
        </Button>
        <Button variant="secondary" size="icon" className={ZOOM} aria-label="Closer in" onClick={() => town.zoom(1.7)}>
          <Plus className="size-5" aria-hidden />
        </Button>
      </div>
      <Button variant="red" size="sm" disabled={!wide} onClick={town.board}>
        Take the bangka
      </Button>
      <Button ref={back} variant="ink" size="sm" onClick={() => town.setAbove(false)}>
        Back to the road
      </Button>
    </div>
  );
}
