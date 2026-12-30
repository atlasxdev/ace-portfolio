import { useTownState } from "@/components/town/context";
import { STOPS } from "@/town/road";

/** Where a stop comes on the road. The hero isn't in STOPS, so it's -1: just before the first. */
const place = (id: string) => STOPS.findIndex((stop) => stop.id === id);

/**
 * How to load the pictures at a stop: right away from the stop before or
 * after it, and lazily from anywhere else. Lazy alone would leave them blank
 * as you pull up, because browsers don't look ahead inside the clipped road.
 * All lazy until the town is up, so none of them hold it back.
 */
export const useLoading = (id: string) =>
  useTownState((s) => (s.ready && Math.abs(place(s.near) - place(id)) < 2 ? "eager" : "lazy"));
