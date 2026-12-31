"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import { useTap, useTown, useTownState } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Stop, Title } from "@/components/town/stop";
import { useLoading } from "@/components/town/stops/nearby";
import { COMPACT } from "@/components/town/stops/work/compact";
import { Spot } from "@/components/town/stops/work/spot";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

/** Milestones with a picture in public/town/art (j0.jpg, j1.jpg…). Raise it as pictures are added. */
const PICTURES = 7;

const MILESTONES = DATA.journey.map((m) => ({
  ...m,
  when: m.dates.replace(/ [–-] /, " to "),
  title: m.title.replace(" — ", ", ").replace(": Multimedia Booking System", ", a multimedia booking system"),
  /** For the flag on the map, which has room for a few words. */
  flag: {
    when: m.dates.replace(/ [–-] /, " to ").replace(/([A-Z][a-z]{2})[a-z]* to ([A-Z][a-z]{2})[a-z]*/, "$1 to $2"),
    what: "short" in m ? m.short : m.title,
  },
}));
const LAST = MILESTONES.length - 1;

const never = () => () => {};

/** The journey as a roadmap: every milestone on one road, dated, and the jeepney drives between them. */
export function Roadmap() {
  const town = useTown();
  const loading = useLoading("roadmap");
  const [mark, setMark] = useState(0);
  // Without scripts or 3D there's no driving between them, so they're all laid out to read.
  const scripts = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const plain = useTownState((s) => s.plain);

  const drive = (n: number) => {
    setMark(n);
    town.setMark(n);
  };
  useTap((id) => {
    const tapped = /^mark(\d+)$/.exec(id);
    if (!tapped) return false;
    drive(Number(tapped[1]));
    return true;
  });

  // `/journey#milestone-3` opens on the third.
  const open = useEffectEvent(() => {
    const n = Number(/^#milestone-(\d+)$/.exec(location.hash)?.[1]) - 1;
    if (n in MILESTONES) drive(n);
  });
  useEffect(() => {
    const go = () => open();
    go();
    addEventListener("popstate", go);
    return () => removeEventListener("popstate", go);
  }, []);

  return (
    <Stop id="roadmap" still>
      <Title of="roadmap" className="sr-only">
        How I got here
      </Title>
      {/* Printed on the paper itself, for the eyes only. */}
      <div className="map-print" data-pin="roadmap" aria-hidden>
        <b>How I got here</b>
        <span>From the first line of code to now</span>
      </div>
      <ul className="flags">
        {MILESTONES.map(({ title, flag }, i) => (
          <Spot key={title} id={`mark${i}`} up={i % 2 ? 5 : 4.2} over>
            <button type="button" aria-pressed={i === mark} onClick={() => drive(i)}>
              <b>{flag.when}</b>
              {flag.what}
            </button>
          </Spot>
        ))}
      </ul>
      <div className="legend">
        {/* All of them stay on the page, hidden or not, so search engines read every one. */}
        <div aria-live="polite" data-scrolls>
          {MILESTONES.map((m, i) => (
            <article key={m.title} id={`milestone-${i + 1}`} hidden={scripts && !plain && i !== mark}>
              {i < PICTURES && (
                <Image
                  src={`/town/art/j${i}.jpg`}
                  alt=""
                  width={960}
                  height={640}
                  sizes="220px"
                  loading={i === mark ? loading : "lazy"}
                />
              )}
              <div>
                <p className="who">
                  <strong>{m.when}</strong> {m.location}
                </p>
                <h3>
                  <Rich text={m.title} />
                </h3>
                {m.links.length > 0 && (
                  <div className="links">
                    {m.links.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                        See the {link.type.toLowerCase()}
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <p>
                <Rich text={m.description} />
              </p>
            </article>
          ))}
        </div>
        <div className="legend-drive">
          <Button
            variant="outline"
            className={cn(COMPACT, "text-ink hover:bg-[#f0e2c2] portrait:px-5")}
            aria-label="Drive back to the milestone before"
            disabled={!mark}
            onClick={() => drive(mark - 1)}>
            Back
          </Button>
          <Button
            className={cn(COMPACT, "portrait:flex-1 portrait:px-2.5")}
            onClick={() => drive(mark === LAST ? 0 : mark + 1)}>
            {mark === LAST ? "Back to the start" : "Drive to the next one"}
          </Button>
        </div>
      </div>
    </Stop>
  );
}
