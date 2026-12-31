"use client";

import { Bird, MapIcon } from "lucide-react";
import { useState } from "react";

import { useTown, useTownState } from "@/components/town/context";
import { paintOf, Signs } from "@/components/town/signs";
import { TownMap } from "@/components/town/town-map";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BARANGAYS, stopAt } from "@/town/road";
import { calledAt, callsAt, nextStop, type RouteId, routeOf } from "@/town/routes";

const PLACES = [
  { label: "Home", href: "/", color: "var(--sun)" },
  ...BARANGAYS.map((b) => ({ label: b.label, href: b.page ?? `/#${b.id}`, color: b.color })),
  { label: "Schedule a call", href: "/schedule", color: "#2f9c95" },
];

/** The signboard on the jeepney, how far along its route you are, and the others to swap it for. */
function RouteSign({ on, near }: { on: RouteId; near: string }) {
  const town = useTown();
  const [open, setOpen] = useState(false);
  const { sign, stops, paint } = routeOf(on)!;
  const at = stops.findIndex((s) => s.id === near) + 1;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="route-sign" style={paintOf(paint)} aria-label={`Your route: ${sign}. Change it`}>
        <b>{sign}</b>
        <span>{at ? `${at} of ${stops.length}` : `${stops.length} stops`}</span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={12}
        collisionPadding={16}
        className="route-swap"
        aria-label="Signboards"
        onCloseAutoFocus={(e) => e.preventDefault()}>
        <Signs onPick={() => setOpen(false)} />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setOpen(false);
            town.take(null);
          }}>
          Take the sign off
        </Button>
      </PopoverContent>
    </Popover>
  );
}

/** Where you are, how far along, and every other place there is. */
export function RoadBar({ slider }: { slider: React.Ref<HTMLInputElement> }) {
  const town = useTown();
  const near = useTownState((s) => s.near);
  const lost = useTownState((s) => s.lost);
  const arches = useTownState((s) => s.arches);
  const tall = useTownState((s) => s.tall);
  // there has to be a town to look down on
  const flies = useTownState((s) => s.ready && !s.lost && !s.page);
  const above = useTownState((s) => s.above);
  const route = useTownState((s) => s.route);
  const [open, setOpen] = useState(false);

  const stop = stopAt(near);
  const next = nextStop(route, near, 1);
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
        </PopoverContent>
      </Popover>
      {flies && (
        <button
          type="button"
          className="road-above"
          aria-pressed={above}
          aria-label="See the town from above"
          onClick={() => town.setAbove(!above)}>
          <Bird aria-hidden />
          <span>From above</span>
        </button>
      )}
      {route && <RouteSign on={route} near={near} />}
      <div className="road-strip" data-route={route ?? undefined}>
        <div aria-hidden>
          {arches.map((at, i) => (
            <i
              key={BARANGAYS[i].id}
              data-calls={(route && BARANGAYS[i].stops.some((id) => callsAt(route, id))) || undefined}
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
        disabled={!nextStop(route, near, -1) && !lost}
        onClick={() => town.step(-1)}>
        <i />
      </button>
      <button
        type="button"
        className="road-step"
        aria-label={route && next ? `Next stop: ${calledAt(next)}` : "Next stop"}
        disabled={!next}
        onClick={() => town.step(1)}>
        {route && next && (
          <span>
            <small>Next</small>
            {calledAt(next)}
          </span>
        )}
        <i />
      </button>
    </footer>
  );
}
