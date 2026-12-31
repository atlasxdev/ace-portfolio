"use client";

import { useTownState } from "@/components/town/context";
import { Scene } from "@/components/town/scene";
import { cn } from "@/lib/utils";
import { stopAt } from "@/town/road";

/**
 * One stop on the road: a full-screen section the town slides past as you
 * drive. `still` ones don't slide, because their words are laid on things in
 * the town (`data-pin`, `data-spot`) and move with those instead.
 *
 * The town finds these by `data-stop`, moves them, and sets `data-there` while
 * you're close enough to read and `data-off` when you're not. A phone gets a
 * picture of it over the words instead.
 */
export function Stop({
  id,
  still = false,
  scene = <Scene of={id} />,
  className,
  children,
}: {
  id: string;
  still?: boolean;
  scene?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const stop = stopAt(id)!;
  const here = useTownState((s) => s.opened === id);
  return (
    <section
      data-stop={id}
      data-off={here ? undefined : ""}
      data-there={here ? "" : undefined}
      aria-label={stop.name}
      className={cn("stop", still ? "still" : `at-${stop.kind}`, className)}>
      {scene}
      {children}
    </section>
  );
}

/** The panel beside a building. `className` says what it's made of: "pad", "paper", "envelope"… */
export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("panel", className)}>
      <div className="in">{children}</div>
    </div>
  );
}

/** Words on the lake, for arches. */
export function Words({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("words", className)}>{children}</div>;
}

/** A page's title: an h1 at the stop the page opened on, an h2 everywhere else. */
export function Title({ of, className, children }: { of: string; className?: string; children: React.ReactNode }) {
  const Tag = useTownState((s) => s.opened === of) ? "h1" : "h2";
  return <Tag className={className}>{children}</Tag>;
}
