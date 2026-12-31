/**
 * A phone gets an ordinary page to scroll, with pictures of the town in it,
 * instead of a drive through the town itself. It's told by the size of the
 * screen, held either way up; a tablet has room for the town.
 */
export const PHONE = "(max-width: 767px), (max-width: 960px) and (max-height: 499px) and (pointer: coarse)";

export const isPhone = () => matchMedia(PHONE).matches;

export function onPhone(fn: () => void) {
  const screen = matchMedia(PHONE);
  screen.addEventListener("change", fn);
  return () => screen.removeEventListener("change", fn);
}
