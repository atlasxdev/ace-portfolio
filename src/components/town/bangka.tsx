"use client";

import { X } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { AgFace } from "@/components/ag-face";
import { useTown, useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { type Catch, FISH, KINDS, NOTES } from "@/data/calamba";
import { cn } from "@/lib/utils";
import type { Angling, Fishing, Stage } from "@/town/fishing";

// it knows the shape of the lake, which nobody needs until they're on it
const Chart = dynamic(() => import("@/components/town/chart").then((m) => m.Chart), { ssr: false });

/** What the one button does, at each point of it. The space bar does the same. */
const DOES: Record<Stage, string> = {
  sail: "Go to the fish",
  going: "On the way",
  here: "Cast",
  wait: "Wait for it",
  bite: "Pull!",
  caught: "Got it!",
};

/** The card at the bottom while you're out on the lake: what Ag says, what's in the boat, and the line. */
export default function BangkaCard() {
  const town = useTown();
  const sea = town.sea();
  return sea && <Aboard sea={sea} />;
}

function Aboard({ sea }: { sea: Fishing }) {
  const town = useTown();
  const picked = useTownState((s) => s.picked !== null);
  const { stage, line, fish, last, notes, note } = useSyncExternalStore(sea.subscribe, sea.getState, sea.getState);
  const does = useRef<HTMLButtonElement>(null);

  // The button that got you here is gone, so whoever is using a keyboard goes on from the one that fishes.
  useEffect(() => does.current?.focus({ preventScroll: true }), []);

  return (
    <>
      <div className="above-card bangka-card" data-beside={picked || undefined} data-note={note !== null || undefined}>
        <AgFace className="w-14 [@media(max-aspect-ratio:1/1)]:w-12" />
        <p role="status">{line}</p>
        <Kept fish={fish} last={last} notes={notes} sea={sea} />
        <Button
          ref={does}
          variant={stage === "bite" ? "red" : "secondary"}
          className={cn("bangka-does", stage !== "bite" && "bg-[#fffaf0] text-[#0d2f3a] hover:bg-white")}
          aria-disabled={stage === "going" || stage === "caught"}
          data-stage={stage}
          // a fish won't wait for you to let go of the button
          onPointerDown={() => stage === "bite" && sea.act()}
          onClick={() => stage !== "going" && stage !== "caught" && sea.act()}>
          {DOES[stage]}
        </Button>
        <Button variant="ink" className="bangka-back" onClick={town.ashore}>
          <span>Back to shore</span>
          <X className="size-5" aria-hidden />
        </Button>
      </div>
      <Chart sea={sea} />
      {note !== null && <Bottle key={note} note={note} found={notes.length} sea={sea} />}
    </>
  );
}

/** What's in the boat. */
function Kept({ fish, last, notes, sea }: Pick<Angling, "fish" | "last" | "notes"> & { sea: Fishing }) {
  return (
    <ul className="kept" aria-label="In the boat">
      {KINDS.map((k) => (
        <li key={k} data-new={last === k || undefined} title={FISH[k].name}>
          <Art of={k} />
          <b key={fish[k]}>{fish[k]}</b>
          <span className="sr-only">{FISH[k].name}</span>
        </li>
      ))}
      <li data-new={last === "bottle" || undefined}>
        <button
          type="button"
          disabled={!notes.length}
          title="Notes about Ace"
          aria-label={`Notes about Ace: ${notes.length} of ${NOTES.length} found`}
          onClick={() => sea.read(notes[notes.length - 1])}>
          <Art of="bottle" />
          <b key={notes.length}>
            {notes.length}/{NOTES.length}
          </b>
        </button>
      </li>
    </ul>
  );
}

/** What was in the bottle: something Ace did, on a sheet of paper. */
function Bottle({ note, found, sea }: { note: number; found: number; sea: Fishing }) {
  const { text, label, href } = NOTES[note];
  return (
    <aside className="note" aria-labelledby="note-text" data-scrolls>
      <Art of="bottle" />
      <h2>A note from Ace</h2>
      <p id="note-text">{text}</p>
      <div>
        <Button asChild size="sm">
          <Link href={href} scroll={false}>
            {label}
          </Link>
        </Button>
        <span>
          {found} of {NOTES.length} found
        </span>
      </div>
      <Button variant="ghost" size="icon" className="note-shut" aria-label="Close" onClick={() => sea.read(null)}>
        <X className="size-5" aria-hidden />
      </Button>
    </aside>
  );
}

/** Each of them in a few flat facets, the way everything here is made. They're about 44 by 24. */
function Art({ of }: { of: Catch }) {
  return (
    <svg viewBox="0 0 44 24" className="kept-art" aria-hidden>
      {of === "tilapia" && (
        <>
          <path d="m9 12-7-7v14z" fill="#5f6d63" />
          <path d="m14 5 7-4 11 4z" fill="#6f7d72" />
          <path d="M9 12 18 4h13l10 8z" fill="#93a28d" />
          <path d="m9 12 9 8h13l10-8z" fill="#d6d1ba" />
          <path d="M18 4h3v16h-3zM25 4h3v16h-3z" fill="#5f6d63" opacity=".75" />
          <path d="M34 8h3v3h-3z" fill="#1b1c22" />
        </>
      )}
      {of === "bangus" && (
        <>
          <path d="M9 12 1 3l4 9-4 9z" fill="#7f9ab0" />
          <path d="m19 7 4-6 5 6z" fill="#7f9ab0" />
          <path d="m8 12 11-5h13l11 5z" fill="#6f93af" />
          <path d="m8 12 11 6h13l11-6z" fill="#eef4f7" />
          <path d="M35 9h3v3h-3z" fill="#1b1c22" />
        </>
      )}
      {of === "kanduli" && (
        <>
          <path d="M9 12 1 6l3 6-3 7z" fill="#5d5249" />
          <path d="m18 8 4-7 6 6z" fill="#5d5249" />
          <path d="M8 12 24 6h9l6 6z" fill="#8a7c6d" />
          <path d="m8 12 16 6h9l6-6z" fill="#dccfb9" />
          <path d="m35 13 8 1-1 1-7 0zM33 15l7 6-1 1-7-6z" fill="#4b413a" />
          <path d="M32 8h3v3h-3z" fill="#1b1c22" />
        </>
      )}
      {of === "bottle" && (
        <>
          <path d="M3 6h23l7 3h5v6h-5l-7 3H3z" fill="#8fd6b4" />
          <path d="M3 6h23l7 3H3z" fill="#b9ecd5" />
          <path d="M38 8h5v8h-5z" fill="#a9743e" />
          <path d="M7 9h15v7H7z" fill="#fff6dc" />
          <path d="M9 11h11v1.4H9zM9 13.6h7V15H9z" fill="#d23a2a" />
        </>
      )}
    </svg>
  );
}
