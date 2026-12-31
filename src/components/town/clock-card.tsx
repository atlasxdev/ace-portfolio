"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useTown, useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { hourInCalamba, sayHour } from "@/town/clock";
import { HERO } from "@/town/road";

type Clock = {
  open: boolean;
  setOpen: (open: boolean) => void;
  preview: number | null;
  setPreview: (h: number | null) => void;
};
const ClockContext = createContext<Clock | null>(null);

const everySecond = (fn: () => void) => {
  const id = setInterval(fn, 1000);
  return () => clearInterval(id);
};
/** "4:05 PM" in Calamba, or nothing until the page is running, since the server's copy could be hours old. */
const useNow = () =>
  useSyncExternalStore(
    everySecond,
    () => sayHour(hourInCalamba()),
    () => "",
  );

export function ClockProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  return <ClockContext value={{ open, setOpen, preview, setPreview }}>{children}</ClockContext>;
}

function useClock() {
  const clock = useContext(ClockContext);
  if (!clock) throw new Error("The clock needs <ClockProvider> around it");
  const now = useNow();
  return { ...clock, time: clock.preview === null ? now : sayHour(clock.preview) };
}

/** The time in the header, once you've driven off the hill where the card is. On a phone it's in the first picture's sky. */
export function ClockButton({ className }: { className?: string }) {
  const { open, setOpen, time } = useClock();
  const away = useTownState((s) => s.near !== HERO || s.lost || s.above);
  return (
    <button
      type="button"
      data-clock=""
      className={cn("clock-button", className)}
      data-home={!away || undefined}
      aria-expanded={open}
      aria-controls="clock"
      onClick={() => setOpen(!open)}>
      <b>{time}</b> <span>in Calamba</span>
    </button>
  );
}

/** The time in Calamba on one solid card, and a slider that shows the town in any other light. */
export function ClockCard() {
  const town = useTown();
  const { open, setOpen, preview, setPreview, time } = useClock();
  const away = useTownState((s) => s.near !== HERO || s.lost || s.above);
  const slider = useRef<HTMLInputElement>(null);

  useEffect(() => town.setHour(preview), [town, preview]);

  // While it's live the sun keeps moving on its own.
  useEffect(() => {
    if (preview === null && slider.current) slider.current.value = String(hourInCalamba());
  }, [preview, time]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest("[data-clock]"))
        setOpen(false);
    };
    addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", close);
    };
  }, [open, setOpen]);

  return (
    <section
      id="clock"
      data-clock=""
      className="clock-card"
      data-shut={(away && !open) || undefined}
      data-open={open || undefined}
      aria-label="Time in Calamba">
      <p className="clock-time">{time || " "}</p>
      <div className="clock-sky">
        <i />
        <input
          ref={slider}
          type="range"
          min="0"
          max="23.95"
          step="0.05"
          defaultValue="12"
          aria-label="Time of day in the town"
          aria-valuetext={time}
          onChange={(e) => setPreview(e.target.valueAsNumber)}
        />
      </div>
      <p className="clock-marks" aria-hidden>
        <span>6 AM</span>
        <span>Noon</span>
        <span>6 PM</span>
      </p>
      <div className="clock-foot">
        <p data-live={preview === null || undefined}>
          {preview === null ? "Live from Calamba, Laguna" : "Just a preview"}
        </p>
        {preview !== null && (
          <Button
            size="sm"
            onClick={() => {
              setPreview(null);
              slider.current?.focus();
            }}>
            Back to now
          </Button>
        )}
      </div>
    </section>
  );
}
