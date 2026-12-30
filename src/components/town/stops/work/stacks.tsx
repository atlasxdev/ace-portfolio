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
import { useState } from "react";

import { useTap, useTown } from "@/components/town/context";
import { Stop, Title } from "@/components/town/stop";
import { COMPACT } from "@/components/town/stops/work/compact";
import { Spot } from "@/components/town/stops/work/spot";
import { Mark } from "@/components/town/tools";
import { Button } from "@/components/ui/button";
import { SHELVES, usedIn, WIDE } from "@/data/shelves";
import { CAPABILITIES, type Tech } from "@/data/stacks";
import { writeToAce } from "@/lib/mail";
import { cn } from "@/lib/utils";
import { projectHref } from "@/town/road";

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

const GOODS = CAPABILITIES.flat();

/** What I do, laid out on a mat: what you put in the bayong goes into a message to me. */
export function Goods() {
  const town = useTown();
  /** In the order they went in, which is the order the message lists them. */
  const [picked, setPicked] = useState<number[]>([]);
  const count = picked.length;

  const pick = (n: number) => {
    const inside = !picked.includes(n);
    setPicked(inside ? [...picked, n] : picked.filter((p) => p !== n));
    town.setGood(n, inside);
    // The bayong feels it land.
    if (inside) setTimeout(() => town.hop("bayong", 0.5), 400);
  };
  useTap((id) => {
    const good = /^good(\d)$/.exec(id);
    if (!good) return false;
    pick(Number(good[1]));
    return true;
  });
  const ask = () => {
    writeToAce(`Hi Ace, I need help with:\n${picked.map((n) => `- ${GOODS[n]}`).join("\n")}\n`);
  };

  return (
    <Stop id="talyer" still>
      <ul className="goods">
        {GOODS.map((name, i) => (
          <Spot key={name} id={`good${i}`} out={1.9}>
            <button type="button" aria-pressed={picked.includes(i)} onClick={() => pick(i)}>
              {/* Hyphens that don't break, so "End-to-end" stays on one line. */}
              {name.replace(/-to-/g, "‑to‑")}
            </button>
          </Spot>
        ))}
      </ul>
      <div className="bagbar">
        <Title of="talyer">What I do</Title>
        <p role="status">
          {count
            ? `${count} in the bayong. Tap one again to put it back.`
            : "Take what you need. It all goes in the bayong, then into a message to me."}
        </p>
        {count > 0 && (
          <Button className={cn(COMPACT, "portrait:px-4")} onClick={ask}>
            Ask me about {count === 1 ? "it" : count === 2 ? "both" : `these ${count}`}
          </Button>
        )}
      </div>
    </Stop>
  );
}
