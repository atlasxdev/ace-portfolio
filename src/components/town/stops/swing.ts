import type { PointerEvent } from "react";

const SWAY = [0, 3.4, -2.2, 1.2, -0.5, 0];

/** Swings a hanging thing when the pointer brushes past it, away from the side it came in on. Big ones swing less. */
export function swing(e: PointerEvent<HTMLElement>, much = 1) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const thing = e.currentTarget;
  const box = thing.getBoundingClientRect();
  const side = e.clientX < box.left + box.width / 2 ? 1 : -1;
  const rest = parseFloat(getComputedStyle(thing).getPropertyValue("--r")) || 0;
  thing.animate(
    SWAY.map((sway) => ({ rotate: `${rest + sway * side * much}deg` })),
    { duration: 900, easing: "ease-out" },
  );
}
