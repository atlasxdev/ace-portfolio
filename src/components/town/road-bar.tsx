"use client";

import { Bird, MapIcon } from "lucide-react";
import { useState } from "react";

import { useTown, useTownState } from "@/components/town/context";
import { TownMap } from "@/components/town/town-map";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BARANGAYS, HERO, stopAt, STOPS } from "@/town/road";

const LAST = STOPS[STOPS.length - 1].id;

const PLACES = [
  { label: "Home", href: "/", color: "var(--sun)" },
  ...BARANGAYS.map((b) => ({ label: b.label, href: b.page ?? `/#${b.id}`, color: b.color })),
  { label: "Schedule a call", href: "/schedule", color: "#2f9c95" },
];

/** Where you are, how far along, and every other place there is. */
export function RoadBar({ slider }: { slider: React.Ref<HTMLInputElement> }) {
  const town = useTown();
  const near = useTownState((s) => s.near);
  const lost = useTownState((s) => s.lost);
  const arches = useTownState((s) => s.arches);
  const tall = useTownState((s) => s.tall);
  // there has to be a town to look down on
  const flies = useTownState((s) => s.ready && !s.above && !s.lost && !s.page);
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
          <MapIcon aria-label="Open the map" />
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={12}
          collisionPadding={16}
          className="places"
          aria-label="Map of the town"
          // the drive starts right away, so the page shouldn't hold on to the button
          onCloseAutoFocus={(e) => e.preventDefault()}>
          <TownMap
            places={PLACES}
            here={lost ? "" : (PLACES.find((p) => p.label === stop?.brgy?.label)?.href ?? "/")}
            across={tall ? 3 : 4}
            onPick={() => setOpen(false)}
          />
          {flies && (
            <Button
              className="mt-2.5 w-full"
              onClick={() => {
                setOpen(false);
                town.setAbove(true);
              }}>
              <Bird aria-hidden />
              See it from above
            </Button>
          )}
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
