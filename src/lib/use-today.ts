"use client";

import { useSyncExternalStore } from "react";

const inCalamba = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

const everyMinute = (fn: () => void) => {
  const timer = setInterval(fn, 60_000);
  return () => clearInterval(timer);
};

export const BLANK = "\u00a0";

/**
 * Writes out today's date in Calamba. Pages are built ahead of time, so the
 * server's date would be stale: until the browser takes over it's a blank that
 * holds the line's height.
 */
export function useToday() {
  const today = useSyncExternalStore(everyMinute, inCalamba, () => null);
  return (format: Intl.DateTimeFormatOptions) =>
    today ? new Date(today).toLocaleDateString("en-US", { ...format, timeZone: "UTC" }) : BLANK;
}
