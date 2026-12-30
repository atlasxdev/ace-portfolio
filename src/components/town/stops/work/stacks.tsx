"use client";

import { useState } from "react";

import { useTap, useTown } from "@/components/town/context";
import { Stop, Title, Words } from "@/components/town/stop";
import { COMPACT } from "@/components/town/stops/work/compact";
import { Spot } from "@/components/town/stops/work/spot";
import { Button } from "@/components/ui/button";
import { CAPABILITIES, STACK_GROUPS } from "@/data/stacks";
import { prefillMessage } from "@/lib/prefill";
import { cn } from "@/lib/utils";

/** The way into Stacks. */
export function StacksGate() {
  return (
    <Stop id="arch-stacks">
      <Words>
        <Title of="arch-stacks">Everything I build with</Title>
        <p>The full set, grouped by what it’s for. Each group has its own stall at the market.</p>
      </Words>
    </Stop>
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
    prefillMessage(`Hi Ace, I need help with:\n${picked.map((n) => `- ${GOODS[n]}`).join("\n")}\n`);
    town.go("lot");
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

/** Three stalls at the market, and every tool on them by name. */
export function Stalls({ n }: { n: number }) {
  return (
    <Stop id={`m${n}`} className="stalls">
      <Words>
        {STACK_GROUPS.slice(n * 3, n * 3 + 3).map(({ group, items }) => (
          <div key={group}>
            <h3>{group}</h3>
            <p>{items.map((tool) => tool.name).join(", ")}</p>
          </div>
        ))}
      </Words>
    </Stop>
  );
}
