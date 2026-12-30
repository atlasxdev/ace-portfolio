import type { Town } from "@/components/town/context";

/** Drives to the signboard and puts the cursor in the form once you're there. */
export function writeToAce(town: Town) {
  const focus = () => {
    const { parked, tall } = town.getState();
    if (parked !== "lot") return;
    stop();
    // on a phone that would throw the keyboard over the form before it's been read
    if (!tall) document.querySelector<HTMLElement>('[data-stop="lot"] [name="name"]')?.focus({ preventScroll: true });
  };
  const stop = town.subscribe(focus);
  // they went somewhere else instead
  setTimeout(stop, 6000);
  town.go("lot");
  focus();
}
