"use client";

import { createContext, useContext, useEffect, useEffectEvent, useSyncExternalStore } from "react";

import type { Fishing } from "@/town/fishing";
import type { RouteId } from "@/town/routes";

/**
 * What a stop's words can ask of the town around them. One stable object for
 * the whole visit: every call is safe before the 3D has loaded (and if it
 * never does), and is caught up on once it's there.
 */
export type Town = {
  /** Drives to a stop, by its id in src/town/road.ts. */
  go(id: string, now?: boolean): void;
  /** Lifts the camera to look down on the town, or comes back down to the nearest stop. */
  setAbove(on: boolean): void;
  /** From above, goes over to a stop without coming down. */
  flyTo(id: string): void;
  /** From above, opens what there is to read about a building or a barangay (see src/data/places.ts), or shuts it. It goes there too, unless it's to `stay`. */
  pick(id: string | null, stay?: boolean): void;
  /** From above, goes in closer or further out. */
  zoom(by: number): void;
  /** From above, gets in the bangka on the lake, or out of it. */
  board(): void;
  ashore(): void;
  /** In the bangka, sails to a town on the lake, or back to Calamba. */
  sailTo(id: string): void;
  /** The bangka and what's in it, once there's a lake to go out on (see src/town/fishing.ts). */
  sea(): Fishing | null;
  /** Drives one stop on or back: on a route, to the next one it calls at. */
  step(by: 1 | -1): void;
  /** Hangs a route's signboard on the jeepney, so it only pulls up at that route's stops, or takes it off. */
  take(route: RouteId | null): void;
  /** Makes a thing in the town hop: a landmark, a machine, the tindera. */
  hop(id: string, height?: number): void;
  /** Sends the jeepney to a landmark on the Experience map. */
  setMark(n: number): void;
  /** How far up the house is, 0 to 4. */
  setStage(n: number): void;
  /** Which buildings of the city on Experience are up, by their ids in src/data/career.ts. New ones grow. */
  setCity(ids: string[], now?: boolean): void;
  /** Runs a machine in the workshop. */
  run(n: number): void;
  /** Ag says something from the jeepney's roof, happily if you like. */
  say(line: string, opts?: { ms?: number; happy?: boolean }): void;
  /** Pets Ag, or gives it a scoop of rice. It minds if you overdo either. */
  pet(): void;
  feed(): void;
  /** The hour to light the town by, or null for the time in Calamba now. */
  setHour(hour: number | null): void;
  /** The road ends here: for an address that doesn't exist. */
  setLost(lost: boolean): void;
  /** Something is open over the town (a post, a film, the chat), so it stops listening. */
  setCovered(who: string, covered: boolean): void;
  /** Hears taps on things in the town by id ("good3", "stage2"). Return true if it was yours. */
  onTap(fn: (id: string) => boolean | void): () => void;
  subscribe(fn: () => void): () => void;
  getState(): TownState;
  /** The state the page was first drawn with, on the server and in the browser alike. */
  initial: TownState;
};

export type TownState = {
  /** The stop this visit opened on. */
  opened: string;
  /** The nearest stop. */
  near: string;
  /** The stop you're parked at, or null while driving. */
  parked: string | null;
  /** A tall, narrow screen: words go under the town rather than beside it. */
  tall: boolean;
  /** The route whose signboard is on the jeepney, if one is. */
  route: RouteId | null;
  /** The 3D is up. */
  ready: boolean;
  /** There's no 3D and never will be: the page reads as an ordinary one. */
  plain: boolean;
  /** And it's the one made for a phone (see src/town/phone.ts). */
  phone: boolean;
  lost: boolean;
  /** You're looking down on the town from high up. */
  above: boolean;
  /** From above, the building or the barangay you're reading about. */
  picked: string | null;
  /** The rest of Calamba is there too, past the start of the road. */
  wide: boolean;
  /** You're in the bangka. */
  boat: boolean;
  /** A whole page, a blog post, lies over the town. */
  page: boolean;
  /** Where each barangay is along the road, 0 to 1, for the road bar. */
  arches: number[];
};

export const TownContext = createContext<Town | null>(null);

export function useTown() {
  const town = useContext(TownContext);
  if (!town) throw new Error("useTown must be used inside <Town>");
  return town;
}

/** Reads one thing about the town, and re-renders only when that changes. */
export function useTownState<T>(pick: (s: TownState) => T): T {
  const town = useTown();
  return useSyncExternalStore(
    town.subscribe,
    () => pick(town.getState()),
    () => pick(town.initial),
  );
}

/** Whether the jeepney is parked at this stop. */
export const useParked = (id: string) => useTownState((s) => s.parked === id);

/** Hears taps on things in the town. */
export function useTap(fn: (id: string) => boolean | void) {
  const town = useTown();
  const heard = useEffectEvent(fn);
  useEffect(() => town.onTap((id) => heard(id)), [town]);
}

/** Tells the town something is open over it for as long as `open` is true. */
export function useCover(who: string, open: boolean) {
  const town = useTown();
  useEffect(() => {
    town.setCovered(who, open);
    return () => town.setCovered(who, false);
  }, [town, who, open]);
}
