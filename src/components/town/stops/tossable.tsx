"use client";

import { useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent } from "react";

/** How far you have to drag it, in pixels, before letting go throws it. */
const FAR = 110;

type Pull = { dx: number; held: boolean };

/**
 * Something you can drag aside with a mouse. Let go past FAR and it's thrown
 * off that way, then it's back in its place by the time you return; let go
 * sooner and it springs back. A plain click is a tap.
 */
export function Tossable({
  onTap,
  onToss,
  ...props
}: ComponentProps<"div"> & { onTap: () => void; onToss: (way: "left" | "right") => void }) {
  const from = useRef<number | null>(null);
  const dragged = useRef(false);
  const [pull, setPull] = useState<Pull | null>(null);

  function grab(e: PointerEvent<HTMLDivElement>) {
    dragged.current = false;
    if (e.pointerType !== "mouse" || e.button) return;
    if (e.target instanceof Element && e.target.closest("a")) return;
    from.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function drag(e: PointerEvent<HTMLDivElement>) {
    if (from.current === null) return;
    const dx = e.clientX - from.current;
    if (!dragged.current) {
      if (Math.abs(dx) <= 5) return;
      dragged.current = true;
      getSelection()?.removeAllRanges();
    }
    setPull({ dx, held: true });
  }

  function drop(e: PointerEvent<HTMLDivElement>) {
    if (from.current === null) return;
    const dx = e.clientX - from.current;
    from.current = null;
    if (!dragged.current) return;
    if (e.type === "pointercancel" || Math.abs(dx) < FAR) {
      setPull(null);
      return;
    }
    setPull({ dx, held: false });
    onToss(dx < 0 ? "left" : "right");
    setTimeout(() => setPull(null), 900);
  }

  function tap(e: MouseEvent<HTMLDivElement>) {
    if (dragged.current || String(getSelection())) return;
    if (e.target instanceof Element && e.target.closest("a")) return;
    onTap();
  }

  return (
    <div
      {...props}
      data-held={pull?.held ? "" : undefined}
      style={pull ? (pull.held ? pulled(pull.dx) : thrown(pull.dx)) : undefined}
      onPointerDown={grab}
      onPointerMove={drag}
      onPointerUp={drop}
      onPointerCancel={drop}
      onClick={tap}
    />
  );
}

const pulled = (dx: number) => ({ translate: `${dx}px ${Math.abs(dx) * 0.06}px`, rotate: `${dx * 0.025}deg` });
const thrown = (dx: number) => ({ translate: `${Math.sign(dx) * 70}vw 60px`, rotate: `${Math.sign(dx) * 22}deg` });
