"use client";

import { CalendarDays, Download, Mail } from "lucide-react";
import Link from "next/link";

import { AgFace } from "@/components/ag-face";
import { useTown, useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";
import { writeToAce } from "@/lib/mail";
import { cn } from "@/lib/utils";
import { tourOf } from "@/town/guide";
import { hrefOf } from "@/town/road";
import { type Paint, type RouteId, ROUTES } from "@/town/routes";

/** A route's paints, for the styles of anything that looks like its signboard. */
export const paintOf = ({ board, lit, letters, shade, words }: Paint) =>
  ({ "--board": board, "--lit": lit, "--letters": letters, "--shade": shade, "--words": words }) as React.CSSProperties;

/**
 * The jeepney's signboards, one for each kind of visitor. Pick one and the
 * jeepney wears it, and only pulls up where that visitor has something to see.
 */
export function Signs({ className, onPick }: { className?: string; onPick?: () => void }) {
  const town = useTown();
  const on = useTownState((s) => s.route);
  return (
    <ul className={cn("placards", className)}>
      {ROUTES.map(({ id, sign, via, paint, stops }) => (
        <li key={id}>
          {/* a real link to its first stop, for a page with no jeepney */}
          <Link
            href={hrefOf(stops[0].id)}
            scroll={false}
            className="placard"
            style={paintOf(paint)}
            aria-current={on === id || undefined}
            onClick={() => {
              town.take(id);
              onPick?.();
            }}>
            <b>{sign}</b>
            <span>{on === id ? "On the jeepney now" : via}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Both of them have to fit side by side on a phone that's on its side. */
const SMALL =
  "[@media(max-height:480px)]:min-h-9 [@media(max-height:480px)]:px-2.5 [@media(max-height:480px)]:text-[14px]";

const DOWNLOAD = (
  <Button asChild variant="ink" size="sm" className={SMALL}>
    <a href={DATA.resume.href} download={DATA.resume.file}>
      <Download className="size-4.5" aria-hidden />
      Get the resume
    </a>
  </Button>
);

const write = (label: string) => (
  <Button variant="ink" size="sm" className={SMALL} onClick={() => writeToAce()}>
    <Mail className="size-4.5" aria-hidden />
    {label}
  </Button>
);

/** What each visitor came for. */
const HANDED: Record<RouteId, React.ReactNode> = {
  hiring: (
    <>
      {DOWNLOAD}
      {write("Message Ace")}
    </>
  ),
  build: (
    <Button asChild variant="ink" size="sm" className={SMALL}>
      <Link href="/schedule" scroll={false}>
        <CalendarDays className="size-4.5" aria-hidden />
        Book a 15-minute call
      </Link>
    </Button>
  ),
  code: (
    <Button asChild variant="ink" size="sm" className={SMALL}>
      <a href={DATA.contact.social.GitHub.url} target="_blank" rel="noopener noreferrer">
        See Ace’s GitHub
      </a>
    </Button>
  ),
  look: write("Say hi to Ace"),
};

/** The buttons Ag hands over at the end of a route. */
export function HandOver({ className }: { className?: string }) {
  const route = useTownState((s) => s.route);
  return route && <span className={className}>{HANDED[route]}</span>;
}

/** The same on a phone, which has no room for Ag's own card: it takes the place of the board at the top of the post. */
export function EndCard() {
  const route = useTownState((s) => s.route);
  if (!route) return null;
  return (
    <div className="end-card">
      <AgFace className="w-16" />
      <p>{tourOf("lot", route)!.line}</p>
      <HandOver className="end-hand" />
    </div>
  );
}
