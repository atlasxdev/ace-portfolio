"use client";

import { usePathname, useRouter } from "next/navigation";
import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { Volume2, VolumeX } from "lucide-react";
import { DeferredChat } from "@/components/deferred-chat";
import { AgFace } from "@/components/ag-face";
import { Mailbox } from "@/components/mailbox";
import { AboveCard, AboveSigns } from "@/components/town/above";
import { InfoPanel } from "@/components/town/info";
import { ClockCard, ClockProvider } from "@/components/town/clock-card";
import { TownContext, type TownState } from "@/components/town/context";
import { Header } from "@/components/town/header";
import { PhoneFoot } from "@/components/town/phone";
import { RoadBar } from "@/components/town/road-bar";
import { HandOver } from "@/components/town/signs";
import { StopAt } from "@/components/town/stops";
import type { PostCard } from "@/components/town/stops/blog";
import { DATA } from "@/data/resume";
import { isMuted, onMuted, setMuted } from "@/lib/ag-sounds";
import { openChat } from "@/lib/chat-events";
import { Drive } from "@/town/drive";
import { tourOf } from "@/town/guide";
import { isPhone, onPhone } from "@/town/phone";
import { HERO, hrefOf, projectHref, PROJECTS, STOPS, stopAt, stopFor } from "@/town/road";

/** What the browser tab says at each address, as each page's own metadata has it. */
const TITLES: Record<string, string> = {
  "/projects": "Projects",
  "/tech-stacks": "Tech Stacks",
  "/journey": "Journey",
  "/blog": "Blog",
  "/schedule": "Schedule a call",
};

/** Sets the address bar and the tab for the stop you're parked at. */
function label(id: string) {
  const href = hrefOf(id);
  const { pathname, hash } = location;
  // an address that opens something at this stop, `/projects#marginalia` or `/schedule`, stays as it is
  const inside = stopFor(pathname, hash) === id && (pathname === href || pathname === "/schedule");
  if (!inside && pathname + hash !== href) history.replaceState(null, "", href);
  const title = TITLES[(inside ? pathname : href).split("#")[0]];
  document.title = title ? `${title} | ${DATA.name}` : `${DATA.name} - Full-Stack & Automation Engineer`;
}

const isPost = (pathname: string) => pathname.startsWith("/blog/");
const OVER = new Set(["/schedule", ...PROJECTS.map((p) => projectHref(p.title))]);
/** Whether an address opens something over the page. On a phone the page under it stays where it is. */
const opensOver = (pathname: string, hash: string) => isPost(pathname) || OVER.has(pathname + hash);
const never = () => () => {};

/** Reads one thing about the drive, so passing a stop doesn't draw the whole page again. */
const useDrive = <T,>(town: Drive, pick: (s: TownState) => T) =>
  useSyncExternalStore(
    town.subscribe,
    () => pick(town.getState()),
    () => pick(town.initial),
  );

/** The words at every stop. They only change with the posts, so a drive never draws them again. */
const Stops = memo(function Stops({ ids, posts }: { ids: string; posts: PostCard[] }) {
  return ids.split(" ").map((id) => <StopAt key={id} id={id} posts={posts} />);
});

/**
 * The whole site: one road through Calamba. It lives in the root layout, so
 * going from page to page is a drive and never a reload; each route only adds
 * its metadata, and blog posts open as a page over the town.
 */
export function Town({ posts, children }: { posts: PostCard[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  /** The last address the drive itself set, so hearing about it again doesn't turn the jeepney round. */
  const ours = useRef("");
  const [town] = useState(
    () =>
      new Drive(
        stopFor(pathname) ?? "",
        isPost(pathname),
        (id) => {
          ours.current = hrefOf(id).split("#")[0];
          label(id);
        },
        (href) => router.push(href),
      ),
  );
  const ready = useDrive(town, (s) => s.ready);
  const lost = useDrive(town, (s) => s.lost);
  const page = useDrive(town, (s) => s.page);
  const plain = useDrive(town, (s) => s.plain);
  const tall = useDrive(town, (s) => s.tall);
  const muted = useSyncExternalStore(onMuted, isMuted, () => false);

  // The homepage is sent whole. The other pages are sent with their own part of
  // the road, and the rest of it is added once the page is running.
  const running = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const phone = useSyncExternalStore(onPhone, isPhone, () => false);
  const home = town.initial.opened === HERO;
  const brgy = stopAt(town.initial.opened)?.brgy;
  const drawn = running || home ? STOPS : STOPS.filter((s) => s.brgy && s.brgy === brgy && !town.initial.page);
  const ids = [...(running || home ? [HERO] : []), ...drawn.map((s) => s.id)].join(" ");

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const road = useRef<HTMLElement>(null);
  const length = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const ag = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);

  // Before it's painted, because the page has just had the rest of its sections put in above this one.
  useLayoutEffect(() => {
    if (!running) return;
    const page = document.documentElement.dataset;
    if (!phone) {
      delete page.phone;
      page.js = "";
      return;
    }
    delete page.js;
    page.phone = "";
    return town.stroll(root.current!, stopFor(location.pathname, location.hash) ?? HERO);
  }, [town, running, phone]);

  useEffect(() => {
    if (!running) return;
    const back = () => {
      const id = stopFor(location.pathname, location.hash);
      if (id && !(phone && opensOver(location.pathname, location.hash))) town.show(id);
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [town, running, phone]);

  useEffect(() => {
    if (!running || phone) return;
    let here = true;
    town.mount(
      {
        root: root.current!,
        canvas: canvas.current!,
        road: road.current!,
        length: length.current!,
        view: view.current!,
        slider: slider.current!,
        ag: ag.current!,
        bubble: bubble.current!,
      },
      stopFor(location.pathname, location.hash) ?? HERO,
    );
    // the words are up; now the town can come
    import("@/town/load").then(
      (scenery) => here && town.attach(scenery),
      () => here && town.fail(),
    );
    return () => {
      here = false;
      town.unmount();
    };
  }, [town, running, phone]);

  useEffect(() => {
    if (ours.current === pathname) return;
    ours.current = pathname;
    const id = stopFor(pathname, location.hash);
    if (!id || (phone && opensOver(pathname, location.hash))) return;
    if (town.heading() !== id || phone) town.show(id);
  }, [town, pathname, phone]);

  // Without 3D the page is an ordinary one, and the styles go by this.
  useEffect(() => {
    if (plain) delete document.documentElement.dataset.js;
  }, [plain]);

  /** Links to places on the road drive there; everything else goes to the router. */
  function follow(e: React.MouseEvent) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
    const id = stopFor(a.pathname, a.hash);
    if (!id || isPost(a.pathname) || town.away()) return;
    e.preventDefault();
    ours.current = a.pathname;
    if (a.pathname + a.hash !== location.pathname + location.hash) {
      history.pushState(null, "", a.pathname + a.hash);
      // the browser only says so by itself when it follows the link
      dispatchEvent(new HashChangeEvent("hashchange"));
    }
    if (phone && opensOver(a.pathname, a.hash)) return;
    town.show(id);
  }

  return (
    <TownContext value={town}>
      <div className="contents" onClickCapture={follow}>
        <div ref={root} className="town" data-ready={ready || undefined} data-lost={lost || undefined} inert={page}>
          <canvas ref={canvas} className="town-canvas" aria-hidden />
          <ClockProvider>
            <Header />
            <ClockCard />
            <main
              ref={road}
              className="road"
              aria-label={phone ? undefined : "The road through town. Scroll sideways to drive."}>
              <div ref={length} className="road-length">
                <div ref={view} className="road-view">
                  {ids && <Stops ids={ids} posts={posts} />}
                  <AboveSigns posts={posts.length} />
                </div>
              </div>
            </main>
          </ClockProvider>
          <PhoneFoot />
          <button
            ref={ag}
            type="button"
            className="ag"
            aria-label={tall ? "Ask Ag, the assistant on the jeepney" : "Pet Ag, the clay pot on the jeepney"}
            onClick={() => {
              // a phone has no room for Ag's card, so there it goes straight to the chat
              if (!tall) return town.pet();
              town.say("Hi, I’m Ag.", { happy: true });
              openChat();
            }}
          />
          {/* What Ag says. At a stop it's a card, with a question that Ag will answer, and Ag to look after. */}
          <div ref={bubble} className="ag-bubble">
            <button type="button" className="ag-bubble-face" aria-label="Pet Ag" onClick={town.pet}>
              <AgFace className="w-21 [@media(max-height:680px),(max-width:1180px)]:w-14" />
            </button>
            <span className="ag-line" role="status" />
            <span className="ag-does">
              <button
                type="button"
                className="ag-ask"
                onClick={() => openChat(tourOf(town.getState().near, town.getState().route)?.ask)}
              />
              <HandOver className="ag-hand" />
              <button type="button" className="ag-care" aria-label="Feed Ag" title="Feed Ag" onClick={town.feed}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M3 12 6 5l4-3 5 1 4 4 2 5z" fill="#fff" />
                  <path d="m10 2 5 1 4 4 2 5h-8z" fill="#d8dfe0" />
                  <path d="M1 12h22l-4 7-3 3H8l-3-3z" fill="#ffc22e" />
                  <path d="M13 12h10l-4 7-3 3h-4z" fill="#e39a12" />
                </svg>
              </button>
              <button
                type="button"
                className="ag-care ag-sound"
                aria-label="Ag’s sounds"
                aria-pressed={!muted}
                title={muted ? "Turn Ag’s sounds on" : "Turn Ag’s sounds off"}
                onClick={() => setMuted(!muted)}>
                {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
              </button>
            </span>
          </div>
          <AboveCard />
          <InfoPanel posts={posts} />
          <RoadBar slider={slider} />
        </div>
        {children}
        <DeferredChat />
        <Mailbox />
      </div>
    </TownContext>
  );
}
