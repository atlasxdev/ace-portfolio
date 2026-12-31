"use client";

import {
  ArrowLeftRight,
  Boxes,
  Database,
  Infinity as Loop,
  KeyRound,
  type LucideIcon,
  ShoppingCart,
  Store as Shop,
  Terminal,
  Webhook,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import { useParked, useTap, useTown, useTownState } from "@/components/town/context";
import { Stop, Title } from "@/components/town/stop";
import { COMPACT } from "@/components/town/stops/work/compact";
import { Spot } from "@/components/town/stops/work/spot";
import { Mark, Tools } from "@/components/town/tools";
import { Button } from "@/components/ui/button";
import { SHELVES, usedIn, WIDE } from "@/data/shelves";
import { SERVICES } from "@/data/services";
import type { Tech } from "@/data/stacks";
import { writeToAce } from "@/lib/mail";
import { cn } from "@/lib/utils";
import { projectHref } from "@/town/road";

const never = () => () => {};

/** The ones that aren't a product, so they've no logo. */
const ICONS: Record<string, LucideIcon> = {
  SQL: Database,
  Shell: Terminal,
  "REST APIs": ArrowLeftRight,
  Webhooks: Webhook,
  Authentication: KeyRound,
  "E-commerce configuration": ShoppingCart,
  "Inventory management": Boxes,
  "Storefront design": Shop,
  "CI/CD": Loop,
};

/** Long words that may break in the middle on a small label. */
const SOFT: Record<string, string> = {
  Authentication: "Authenti\u00adcation",
  "E-commerce configuration": "E\u2011commerce configu\u00adration",
  "Inventory management": "Inventory manage\u00adment",
};

function Picture({ name }: { name: string }) {
  const Icon = ICONS[name];
  return Icon ? <Icon className="mark" aria-hidden /> : <Mark name={name} on="store" />;
}

/**
 * Everything I build with, in the sari-sari store: every tool on a shelf with
 * its kind. Taking one down says which projects it was used in.
 */
export function Store() {
  const town = useTown();
  const [taken, setTaken] = useState<Tech | null>(null);

  const take = (tool: Tech) => {
    setTaken(tool === taken ? null : tool);
    if (tool !== taken) town.hop("tindera", 0.8);
  };
  useTap((id) => {
    if (id !== "tindera") return false;
    // she picks the next one for you
    const all = SHELVES.flat().flatMap((bay) => bay.group.items);
    take(all[(taken ? all.indexOf(taken) + 1 : 0) % all.length]);
    return true;
  });

  return (
    <Stop id="store" still>
      <div className="store" data-pin="store" data-em={WIDE * 2}>
        <div className="store-name">
          <Title of="store">Everything I build with</Title>
          <p>Grouped by what it&rsquo;s for.</p>
        </div>
        <div className="shelves" data-scrolls>
          {SHELVES.map((bays) => (
            <div key={bays[0].group.group} className="shelf">
              {bays.map(({ group: { group, items }, x, w, shade }) => (
                <section
                  key={group}
                  style={
                    {
                      "--x": `${(x / WIDE) * 100}%`,
                      "--w": `${(w / WIDE) * 100}%`,
                      "--n": items.length,
                      "--shade": shade,
                    } as React.CSSProperties
                  }>
                  <h3>
                    <span>{group}</span>
                  </h3>
                  <ul>
                    {items.map((tool) => (
                      <li key={tool.name}>
                        <button type="button" aria-pressed={tool === taken} onClick={() => take(tool)}>
                          <Picture name={tool.name} />
                          <span>{SOFT[tool.name] ?? tool.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ))}
        </div>
        <div className="slate" role="status">
          {taken ? <Uses tool={taken} /> : <p>Tap a tool, and it says here where I used it.</p>}
        </div>
      </div>
    </Stop>
  );
}

/** Where a tool was used, going by the projects' own pages. */
function Uses({ tool }: { tool: Tech }) {
  const { projects, here } = usedIn(tool);
  return (
    <>
      <strong>{tool.name}</strong>
      {projects.length > 0 || here ? (
        <ul>
          {projects.map((title) => (
            <li key={title}>
              <Link href={projectHref(title)} scroll={false}>
                {title}
              </Link>
            </li>
          ))}
          {here && <li>This website</li>}
        </ul>
      ) : (
        <p>
          Not in one of the projects here.{" "}
          <button type="button" onClick={() => writeToAce(`Hi Ace, what have you used ${tool.name} for?`)}>
            Ask me about it
          </button>
        </p>
      )}
    </>
  );
}

/**
 * What I do, as a workshop: a machine for each service that runs when you tap
 * it, and a job sheet with what you get, where I've done it and what with.
 */
export function Workshop() {
  const town = useTown();
  const plain = useTownState((s) => s.plain);
  const parked = useParked("talyer");
  const [on, setOn] = useState(0);
  /** On a phone the jobs are a list, and any number of them can be open. */
  const phone = useTownState((s) => s.phone);
  const [read, setRead] = useState<number[]>([]);
  const toggle = (n: number) => setRead((was) => (was.includes(n) ? was.filter((one) => one !== n) : [...was, n]));
  // Without scripts or 3D there are no machines to tap, so every sheet is laid out to read.
  const scripts = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  const start = (n: number) => {
    setOn(n);
    town.run(n);
  };
  useTap((id) => {
    const tapped = /^good(\d)$/.exec(id);
    if (!tapped) return false;
    start(Number(tapped[1]));
    return true;
  });
  // The one on the sheet is running as you pull up, so it's plain that they do.
  const arrive = useEffectEvent(() => town.run(on));
  useEffect(() => {
    if (parked) arrive();
  }, [parked]);

  return (
    <Stop id="talyer" still>
      <ul className="machines">
        {SERVICES.map(({ name }, i) => (
          <Spot key={name} id={`good${i}`} out={3.4}>
            <button type="button" aria-pressed={i === on} onClick={() => start(i)}>
              {/* Hyphens that don't break, so "End-to-end" stays on one line. */}
              {name.replace(/-to-/g, "\u2011to\u2011")}
            </button>
          </Spot>
        ))}
      </ul>
      <div className="job">
        <Title of="talyer">What I do</Title>
        {/* All of them stay on the page, hidden or not, so search engines read every one. */}
        <div aria-live="polite" data-scrolls>
          {SERVICES.map(({ name, line, projects, tools }, i) => (
            <article
              key={name}
              hidden={scripts && !plain && i !== on}
              data-open={(phone && read.includes(i)) || undefined}>
              <div>
                <h3>
                  {phone ? (
                    <button
                      type="button"
                      aria-expanded={read.includes(i)}
                      aria-controls={`job-${i}`}
                      onClick={() => toggle(i)}>
                      {name}
                    </button>
                  ) : (
                    name
                  )}
                </h3>
                <p>{line}</p>
                <Button
                  className={cn(COMPACT, "mt-3")}
                  onClick={() =>
                    writeToAce(`Hi Ace, I need help with ${name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}.`)
                  }>
                  Ask me about this
                </Button>
              </div>
              <div id={`job-${i}`}>
                <h4>Where I&rsquo;ve done it</h4>
                <ul className="job-done">
                  {projects.map((title) => (
                    <li key={title}>
                      <Link href={projectHref(title)} scroll={false}>
                        {title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <h4>What with</h4>
                <Tools names={tools} on={`job${i}`} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </Stop>
  );
}
