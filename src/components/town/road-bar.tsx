"use client";

import Link from "next/link";
import { useState } from "react";

import { useTown, useTownState } from "@/components/town/context";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BARANGAYS, HERO, hrefOf, stopAt, STOPS } from "@/town/road";

const LAST = STOPS[STOPS.length - 1].id;

const PLACES = [
  { label: "Home", href: "/", color: "var(--sun)" },
  ...BARANGAYS.map((b) => ({ label: b.label, href: b.page ?? `/#${b.id}`, color: b.color })),
  { label: "Schedule a call", href: hrefOf("shed"), color: "#2f9c95" },
];

/** Where you are, how far along, and every other place there is. */
export function RoadBar({ slider }: { slider: React.Ref<HTMLInputElement> }) {
  const town = useTown();
  const near = useTownState((s) => s.near);
  const lost = useTownState((s) => s.lost);
  const arches = useTownState((s) => s.arches);
  const [open, setOpen] = useState(false);

  const stop = stopAt(near);
  const place = lost ? "Road closed" : !stop ? "Home" : (stop.brgy?.label ?? "Calamba");
  const kind = lost ? "Wrong way" : !stop ? "Portfolio" : stop.brgy ? "Barangay" : "Town plaza";

  return (
    <footer className="road-bar">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className="road-here"
          style={{ "--c": stop?.brgy?.color ?? "var(--sun)" } as React.CSSProperties}>
          <span>
            <small>{kind}</small>
            {place}
          </span>
          <i />
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={12}
          collisionPadding={16}
          className="places"
          aria-label="Places in town"
          // the drive starts right away, so the page shouldn't hold on to the button
          onCloseAutoFocus={(e) => e.preventDefault()}>
          {PLACES.map(({ label, href, color }) => (
            <Link
              key={href}
              href={href}
              style={{ "--c": color } as React.CSSProperties}
              onClickCapture={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </PopoverContent>
      </Popover>
      <div className="road-strip">
        <div aria-hidden>
          {arches.map((at, i) => (
            <i
              key={BARANGAYS[i].id}
              style={
                {
                  left: `calc(46px + ${at.toFixed(4)} * (100% - 92px))`,
                  "--c": BARANGAYS[i].color,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <input
          ref={slider}
          type="range"
          min="0"
          step="any"
          defaultValue="0"
          aria-label="Where you are on the road"
          aria-valuetext={stop ? `${place}: ${stop.name}` : "Home"}
        />
      </div>
      <button
        type="button"
        className="road-step"
        data-back=""
        aria-label="Back one stop"
        disabled={near === HERO && !lost}
        onClick={() => town.step(-1)}>
        <i />
      </button>
      <button
        type="button"
        className="road-step"
        aria-label="Next stop"
        disabled={near === LAST}
        onClick={() => town.step(1)}>
        <i />
      </button>
    </footer>
  );
}
