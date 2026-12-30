import type { Transition } from "motion/react";

/** Anything that opens, closes or arrives in the chat: quick, and easing out. */
export const QUICK: Transition = { duration: 0.17, ease: [0.2, 0.8, 0.3, 1] };
