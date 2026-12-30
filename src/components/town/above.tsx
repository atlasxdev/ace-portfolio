"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { AgFace } from "@/components/ag-face";
import { useTown, useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { APPROACH } from "@/data/approach";
import { DATA } from "@/data/resume";
import { SERVICES } from "@/data/services";
import { STACK_GROUPS } from "@/data/stacks";
import { BARANGAYS, HERO } from "@/town/road";

const TOOLS = STACK_GROUPS.reduce((n, g) => n + g.items.length, 0);

/** How much there is at each barangay, in a few words. */
const HOLDS: Record<string, string> = {
  projects: `${DATA.projects.length} projects`,
  experience: `${DATA.work.length} jobs`,
  recognition: `${DATA.awards.length} awards`,
  approach: `${APPROACH.length} steps`,
  stacks: `${TOOLS} tools, ${SERVICES.length} services`,
  certifications: `${DATA.certifications.length} certificates`,
  education: "Degree and training",
  journey: `${DATA.journey.length} milestones`,
  contact: "Write or book a call",
};

/** A sign over every barangay, for when you look down on the town. Pressing one lands there. */
export function AboveSigns({ posts }: { posts: number }) {
  const town = useTown();
  const above = useTownState((s) => s.above);
  if (!above) return null;
  const places = [
    { id: HERO, label: "Home", href: "/", color: "var(--ink)", holds: "Where the road starts" },
    ...BARANGAYS.map((b) => ({
      id: b.id,
      label: b.label,
      href: b.page ?? `/#${b.id}`,
      color: b.color,
      holds: b.id === "blog" ? `${posts} posts` : HOLDS[b.id],
      stop: b.stops[0],
    })),
  ];
  return (
    <nav aria-label="The barangays, from above">
      <ul className="above-signs">
        {places.map(({ id, label, href, color, holds, ...place }) => (
          <li key={id} data-over={id} style={{ "--c": color } as React.CSSProperties}>
            <Link
              href={href}
              // with a keyboard, the camera goes along to the one you're on
              onFocus={(e) =>
                e.currentTarget.matches(":focus-visible") && town.flyTo("stop" in place ? place.stop! : HERO)
              }>
              <b>{label}</b>
              <span>{holds}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** What to do up here, and the way back down. */
export function AboveCard() {
  const above = useTownState((s) => s.above);
  return above ? <Card /> : null;
}

function Card() {
  const town = useTown();
  const tall = useTownState((s) => s.tall);
  const back = useRef<HTMLButtonElement>(null);

  // The button that got you here is gone, and this one will be gone too: whoever is using a keyboard is taken along.
  useEffect(() => {
    let keys = Boolean(document.querySelector(":focus-visible"));
    const typed = () => void (keys = true);
    const pointed = () => void (keys = false);
    addEventListener("keydown", typed, true);
    addEventListener("pointerdown", pointed, true);
    back.current?.focus({ preventScroll: true });
    return () => {
      removeEventListener("keydown", typed, true);
      removeEventListener("pointerdown", pointed, true);
      const lost = !document.activeElement || document.activeElement === document.body;
      if (keys && lost) document.querySelector<HTMLElement>(".road-here")?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="above-card">
      <AgFace className="w-14 [@media(max-aspect-ratio:1/1)]:w-11" />
      <p>{tall ? "Swipe" : "Scroll"} to fly. Tap a sign to land.</p>
      <Button ref={back} variant="ink" size="sm" onClick={() => town.setAbove(false)}>
        Back to the road
      </Button>
    </div>
  );
}
