"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { useCover, useTown } from "@/components/town/context";

/** The newspaper, back on the road. */
const FRONT_PAGE = "/blog#posts";

/**
 * A post, held open over the town. The story inside is rendered on the server
 * and is a page of its own, so it reads and closes without any JavaScript;
 * this adds what a dialog needs on top.
 */
export function Reader({ slug, children }: { slug: string; children: React.ReactNode }) {
  const router = useRouter();
  const town = useTown();
  const page = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  useCover("post", true);

  useEffect(() => {
    // The part that scrolls, so the arrow keys and space work straight away.
    page.current?.focus({ preventScroll: true });
    // On a phone it's the page itself, which was still where the front page had been scrolled to.
    if (town.getState().phone) scrollTo(0, 0);
    return () => {
      // Closed: back to its headline on the front page, once the town is listening again.
      setTimeout(() => {
        if (location.pathname !== "/blog") return;
        document
          .querySelector<HTMLElement>(`[data-stop="news"] a[href="/blog/${slug}"]`)
          ?.focus({ preventScroll: true });
      });
    };
  }, [slug, town]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The chat can be open on top. It takes the first Escape and marks it handled.
      if (e.key === "Escape" && !e.defaultPrevented) router.push(FRONT_PAGE, { scroll: false });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

  /** Tab goes round the page instead of out into the town behind it. */
  const keepIn = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), [tabindex='0']")];
    const from = document.activeElement;
    const leaving = e.shiftKey ? from === stops[0] || from === page.current : from === stops.at(-1);
    if (!leaving) return;
    e.preventDefault();
    stops.at(e.shiftKey ? -1 : 0)?.focus();
  };

  return (
    // Only a press that starts and ends on the surround closes it, so letting go
    // out there after selecting some text doesn't.
    <div
      className="reader"
      onPointerDown={(e) => {
        pressed.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressed.current && e.target === e.currentTarget) router.push(FRONT_PAGE, { scroll: false });
      }}>
      <div role="dialog" aria-modal="true" aria-labelledby="post-title" className="reader-paper" onKeyDown={keepIn}>
        <Link href={FRONT_PAGE} scroll={false} className="reader-close">
          Close
        </Link>
        <div ref={page} tabIndex={-1} className="reader-page">
          {children}
        </div>
      </div>
    </div>
  );
}
