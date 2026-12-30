"use client";

import { useTown } from "@/components/town/context";

/**
 * A sign that follows a thing in the town, by that thing's id. The town moves
 * it (so never give it a style of its own), and pointing at it makes the thing
 * hop. `up` and `out` are how far above and in front of it the sign hangs.
 */
export function Spot({
  id,
  up,
  out,
  over = false,
  children,
}: {
  id: string;
  up?: number;
  out?: number;
  /** Stands on the spot rather than hanging from it. */
  over?: boolean;
  children: React.ReactNode;
}) {
  const town = useTown();
  return (
    <li
      data-spot={id}
      data-up={up}
      data-out={out}
      className={over ? "over" : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") town.hop(id, 0.7);
      }}>
      {children}
    </li>
  );
}
