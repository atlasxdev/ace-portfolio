/** The light over the town follows the time in Calamba, wherever you're reading from. */

export type Phase = "night" | "dawn" | "day" | "dusk";

/** The hour in Calamba now, 0 to 24. The Philippines is UTC+8 all year. */
export function hourInCalamba() {
  const d = new Date(Date.now() + 8 * 36e5);
  return d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
}

/** Which of the four looks the page wears at that hour. */
export const phaseOf = (h: number): Phase =>
  h < 5.43 || h >= 18.06 ? "night" : h < 7.2 ? "dawn" : h < 16.9 ? "day" : "dusk";

/** 13.5 → "1:30 PM" */
export function sayHour(h: number) {
  const m = Math.floor(h * 60 + 1e-6);
  const hour = Math.floor(m / 60) % 24;
  return `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

/** Today in Calamba, in whichever parts you ask for. */
export const dateInCalamba = (parts: Intl.DateTimeFormatOptions) =>
  new Date().toLocaleDateString("en-US", { timeZone: "Asia/Manila", ...parts });

/**
 * Runs before the first paint, so the page never flashes the wrong light.
 * `data-js` tells the styles that the town is on its way; without it the page
 * reads as an ordinary one.
 */
export const LIGHT_SCRIPT = `(function(){var d=new Date(Date.now()+288e5),h=d.getUTCHours()+d.getUTCMinutes()/60,e=document.documentElement;e.dataset.js="";e.dataset.t=h<5.43||h>=18.06?"night":h<7.2?"dawn":h<16.9?"day":"dusk"})()`;
