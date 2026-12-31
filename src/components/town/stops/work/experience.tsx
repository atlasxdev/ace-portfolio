"use client";

import { Download } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useTap, useTown, useTownState } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Scene } from "@/components/town/scene";
import { Panel, Stop, Title } from "@/components/town/stop";
import { Spot } from "@/components/town/stops/work/spot";
import { Button } from "@/components/ui/button";
import { BUILT, CITY, didIn, FLOORS, SIGHTS, YEARS } from "@/data/career";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { projectHref } from "@/town/road";

type Pick = { job: number; did: number | null };
const NOW = YEARS[YEARS.length - 1];
/** The city in each of those years. */
const GROWN = YEARS.map((_, i) => `office-${i}`);
const until = (year: number) => BUILT.filter((b) => b.year <= year).map((b) => b.id);
const when = ({ start, end }: { start: string; end: string }) => `${start} to ${end.replace("Present", "now")}`;
/** With its months cut short, for a sign. */
const brief = (dates: string) => dates.replace(/([A-Z][a-z]{2})[a-z]+(?= \d)/g, "$1");
/** The building a job's sign is on: its newest floors, or all it had by then. */
const topOf = (job: number, year: number) => FLOORS.filter((f) => f.job === job && f.year <= year).at(-1);

/**
 * Experience: a city that has grown since the first job. Each job is a
 * building, a promotion put more floors on it, and the landmarks round it are
 * what was done there. The panel has the rest of whichever one you pick.
 */
export function Jobs() {
  const town = useTown();
  const tall = useTownState((s) => s.tall);
  const phone = useTownState((s) => s.phone);
  const ready = useTownState((s) => s.ready);
  const above = useTownState((s) => s.above);
  const close = useTownState((s) => s.above || s.near === "office");
  const [begun, setBegun] = useState(false);
  const [year, setYear] = useState(NOW);
  const [picked, setPicked] = useState<Pick>({ job: 0, did: null });
  /** On a phone any number of them can be open, so that shutting one never moves the one you tapped. */
  const [read, setRead] = useState<string[]>([]);
  /** The words of the one just opened, on a tall screen. */
  const words = useRef<string>(null);

  // It grows the first time you come near, and is all there if you're looking down on it.
  if (close && !begun) setBegun(true);
  if (above && year !== NOW) setYear(NOW);
  useEffect(() => {
    if (begun) town.setCity(until(year), above);
  }, [town, begun, year, above]);

  const pick = (job: number, did: number | null) => {
    if (phone) {
      const it = `${job}-${did}`;
      setRead((was) => (was.includes(it) ? was.filter((one) => one !== it) : [...was, it]));
      return;
    }
    // on a tall screen, tapping the open one shuts it
    const same = tall && picked.job === job && picked.did === did;
    words.current = tall && did !== null && !same ? `did-${job}-${did}` : null;
    setPicked({ job, did: same ? null : did });
    if (did !== null) town.hop(`did${job}-${did}`, 0.9);
    else for (const f of FLOORS) if (f.job === job) town.hop(f.id, 0.6);
  };
  const see = (to: number) => {
    setYear(to);
    // what's in the panel has to be standing
    const job = FLOORS.find((f) => f.id === until(to).findLast((id) => id.startsWith("work")))!.job;
    if (to < NOW) setPicked({ job, did: null });
  };
  useTap((id) => {
    const floors = FLOORS.find((f) => f.id === id);
    const sight = SIGHTS.find((s) => s.id === id);
    if (floors) pick(floors.job, null);
    else if (sight) pick(sight.job, sight.did);
    return Boolean(floors ?? sight);
  });

  // On a tall screen they can open below what's showing, so bring them into the panel. Not
  // scrollIntoView: that would also scroll the road.
  useEffect(() => {
    const said = words.current && document.getElementById(words.current);
    if (!said) return;
    const panel = said.closest(".in")!;
    const by = said.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + 50;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (by > 0) panel.scrollBy({ top: by, behavior: calm ? "instant" : "smooth" });
  }, [picked]);

  const delay = (id: string) => ({ "--n": CITY.indexOf(id) }) as React.CSSProperties;

  return (
    <Stop id="office" still scene={<Scene of={GROWN} on={YEARS.indexOf(year)} />}>
      <ul className="city-signs" data-begun={(begun && ready) || undefined}>
        {FLOORS.map((f) => {
          const job = DATA.work[f.job];
          const role = job.roles[f.role];
          const at = job.company.replace(/ Private Limited$/, "");
          return (
            <Spot key={f.id} id={f.id} {...(f.up ? { up: f.floors * 2.7 + 2.6, over: true } : { out: f.across * 0.5 })}>
              <button
                type="button"
                className={cn("city-job", f.up > 0 && "newest")}
                style={delay(f.id)}
                data-later={f.year > year || undefined}
                aria-pressed={picked.job === f.job && picked.did === null && f === topOf(f.job, year)}
                onClick={() => pick(f.job, null)}>
                <b>{role.title}</b>
                {/* over a roof there's only room for two lines */}
                {f.up ? (
                  <span>{`${at}, ${brief(when(role))}`}</span>
                ) : (
                  <>
                    <span>{at}</span>
                    <span>{brief(when(role))}</span>
                  </>
                )}
              </button>
            </Spot>
          );
        })}
        {SIGHTS.map((s, i) => {
          const did = didIn(DATA.work[s.job])[s.did];
          // the ones at the back have theirs over the roof, clear of the ones in front
          const back = s.wide[1] < -8;
          return (
            <Spot key={s.id} id={s.id} {...(back ? { up: s.kind === "records" ? 11 : 9.4, over: true } : { out: 4.4 })}>
              <button
                type="button"
                style={delay(s.id)}
                data-i={i}
                data-later={s.year > year || undefined}
                aria-pressed={picked.job === s.job && picked.did === s.did}
                onClick={() => pick(s.job, s.did)}>
                <b>{did.sign}</b>
                <span>{did.what}</span>
              </button>
            </Spot>
          );
        })}
      </ul>

      <Panel className="career">
        <div className="career-top">
          <Title of="office">Where I&rsquo;ve worked</Title>
          <Button
            asChild
            size="sm"
            className="career-resume min-h-8.5 px-3.5 text-[15px] tall:min-h-11 tall:text-[16px] [@media(max-height:680px)_and_(min-aspect-ratio:1/1)]:min-h-7 [@media(max-height:480px)]:px-2.5 [@media(max-height:480px)]:text-[14px]">
            <a href={DATA.resume.href} download={DATA.resume.file}>
              <Download className="size-4.5" aria-hidden />
              Download my resume
            </a>
          </Button>
          <div className="years" role="group" aria-label="The city in">
            {YEARS.map((y) => (
              <button key={y} type="button" aria-pressed={y === year} onClick={() => see(y)}>
                {y === NOW ? "Now" : y}
              </button>
            ))}
          </div>
        </div>
        {DATA.work.map((job, j) => {
          const dids = didIn(job);
          const listed = dids.some((d) => d.landmark);
          const one = picked.job === j ? picked.did : null;
          return (
            // All of them stay on the page, showing or not, so search engines read every one.
            <section
              key={job.company}
              className="career-job"
              data-view={one !== null ? "one" : listed ? "list" : "all"}
              data-on={picked.job === j || undefined}>
              <div className="firm">
                <div className="firm-name">
                  <Image src={job.logoUrl} alt="" width={128} height={128} sizes="48px" />
                  <p>
                    <a href={job.href} target="_blank" rel="noopener">
                      {job.company}
                    </a>
                    <span>{job.location}</span>
                  </p>
                </div>
                <ol className="roles">
                  {job.roles.map((role) => (
                    <li key={role.title}>
                      <h3>{role.title}</h3>
                      <p>{when(role)}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <ul className="dids">
                {dids.map((did, i) => {
                  const on = phone ? read.includes(`${j}-${i}`) : i === one;
                  return (
                    <li key={did.what} data-on={on || undefined}>
                      <h4>
                        {tall || (listed && one === null) ? (
                          <button
                            type="button"
                            aria-expanded={tall ? on : undefined}
                            aria-controls={tall ? `did-${j}-${i}` : undefined}
                            onClick={() => pick(j, i)}>
                            {did.headline}
                          </button>
                        ) : (
                          did.headline
                        )}
                      </h4>
                      <div id={`did-${j}-${i}`}>
                        <p>
                          <Rich text={did.text} />
                        </p>
                        {(did.project || on) && (
                          <div className="did-links">
                            {did.project && (
                              <Link href={projectHref(did.project)} scroll={false}>
                                See the project<span className="sr-only">, {did.project}</span>
                              </Link>
                            )}
                            {on && !tall && (
                              <button type="button" onClick={() => pick(j, null)}>
                                Everything at {job.company.replace(/ Private Limited$/, "")}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </Panel>
    </Stop>
  );
}
