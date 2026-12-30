"use client";

import { useState, useSyncExternalStore } from "react";

import { useTap, useTown, useTownState } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Stop, Title } from "@/components/town/stop";
import { COMPACT } from "@/components/town/stops/work/compact";
import { Spot } from "@/components/town/stops/work/spot";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

const [VIZSERVE, LAMINA] = DATA.work;

/** The map's landmarks in the order its road meets them: which job, which line of it, what came of it, and how high the flag stands. */
const MARKS = [
  { job: LAMINA, line: 0, head: "Sign-up, off paper", up: 4.6 },
  { job: LAMINA, line: 1, head: "Drafts that wait for you", up: 5 },
  { job: VIZSERVE, line: 0, head: "1,539 applications", up: 5 },
  { job: VIZSERVE, line: 1, head: "3 days to same-day", up: 4.6 },
  { job: VIZSERVE, line: 2, head: "Response rates up 25%", up: 4.6 },
  { job: VIZSERVE, line: 3, head: "Days to minutes", up: 5.4 },
  { job: VIZSERVE, line: 4, head: "One checkout", up: 4.4 },
];

type Job = (typeof DATA.work)[number];
const span = (job: Job) => `${job.start} to ${job.end.replace("Present", "now")}`;
const lineOf = (job: Job, n: number) => job.description.split("\n")[n].replace(/^- /, "");

const never = () => () => {};

/** Experience as a paper map: a landmark for each thing that came of a job, and the jeepney drives between them. */
export function ExperienceMap() {
  const town = useTown();
  const [mark, setMark] = useState(0);
  const last = mark === MARKS.length - 1;
  // Without scripts or 3D there's no driving between them, so all seven are laid out to read.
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
    const tapped = /^mark(\d)$/.exec(id);
    if (!tapped) return false;
    drive(Number(tapped[1]));
    return true;
  });

  return (
    <Stop id="office" still>
      <Title of="office" className="sr-only">
        Experience
      </Title>
      {/* Printed on the paper itself. The legend says the same, so these are only for the eyes. */}
      {[
        { pin: "lamina", job: LAMINA },
        { pin: "vizserve", job: VIZSERVE },
      ].map(({ pin, job }) => (
        <div key={pin} className="map-print" data-pin={pin} aria-hidden>
          <b>{job.company}</b>
          <span>{span(job)}</span>
        </div>
      ))}
      <ul className="flags">
        {MARKS.map(({ head, up }, i) => (
          <Spot key={head} id={`mark${i}`} up={up} over>
            <button type="button" aria-pressed={i === mark} onClick={() => drive(i)}>
              {head}
            </button>
          </Spot>
        ))}
      </ul>
      <div className="legend">
        {/* All seven stay on the page, hidden or not, so search engines read every one. */}
        <div aria-live="polite">
          {MARKS.map(({ job, line, head }, i) => (
            <article key={head} hidden={scripts && !plain && i !== mark}>
              <p className="who">
                <strong>{job.company}</strong> {job.title}, {span(job)}. {job.location}.
                {job.previousTitle && ` Before that: ${job.previousTitle.replace(" – ", " to ")}.`}
              </p>
              <h3>{head}</h3>
              <p>
                <Rich text={lineOf(job, line)} />
              </p>
              <div className="links">
                <a href={job.href} target="_blank" rel="noopener">
                  Company site
                </a>
              </div>
            </article>
          ))}
        </div>
        <div className="legend-drive">
          <Button
            variant="outline"
            className={cn(COMPACT, "text-ink hover:bg-[#f0e2c2] portrait:px-5")}
            aria-label="Drive back to the one before"
            disabled={!mark}
            onClick={() => drive(mark - 1)}>
            Back
          </Button>
          <Button className={cn(COMPACT, "portrait:flex-1 portrait:px-2.5")} onClick={() => drive(last ? 0 : mark + 1)}>
            {last ? "Back to the start" : "Drive to the next one"}
          </Button>
        </div>
      </div>
    </Stop>
  );
}
