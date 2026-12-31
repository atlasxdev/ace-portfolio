"use client";

import { ArrowUpRight, ChevronDown, Download, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";

import { AgFace } from "@/components/ag-face";
import { useTown, useTownState } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { TOWNS } from "@/data/calamba";
import { type Entry, type Go, infoAt, type PlaceInfo, type Post } from "@/data/places";
import { writeToAce } from "@/lib/mail";

/** What there is to read about the building you tapped from above, beside the town so you can go on to the next. */
export function InfoPanel({ posts }: { posts: Post[] }) {
  const picked = useTownState((s) => s.picked);
  const info = picked === null ? null : infoAt(picked);
  return info ? <Info key={info.place.id} {...info} posts={posts} /> : null;
}

/** The blog's posts, as rows like the rest. */
const asEntries = (posts: Post[]): Entry[] =>
  posts.map((p) => ({
    id: `post-${p.slug}`,
    title: p.title,
    meta: new Date(p.publishedAt).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }),
    links: [{ label: "", href: `/blog/${p.slug}` }],
  }));

function Info({ place, part, entry, posts }: { place: PlaceInfo; part?: string; entry?: string; posts: Post[] }) {
  const town = useTown();
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const parts = useMemo(() => (place.id === "blog" ? [{ entries: asEntries(posts) }] : place.parts), [place, posts]);

  // Whoever got here with a keyboard reads on from here, and goes back to the sign after.
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    // pulling up at a town opens it by itself, and then the keys go on steering
    if (town.sea()?.getState().port !== place.id) title.current?.focus({ preventScroll: true });
    return () => {
      const lost = !document.activeElement || document.activeElement === document.body;
      if (lost && from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [town, place.id]);

  // Brings what the tapped building is about into the panel, once whatever was open has shut.
  useEffect(() => {
    const at = entry ?? part;
    if (!at) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = setTimeout(
      () => {
        const el = box.current?.querySelector<HTMLElement>(`[data-about="${at}"]`);
        if (!el) return;
        const view = box.current!.getBoundingClientRect();
        const { top, bottom, height } = el.getBoundingClientRect();
        const above = top - view.top - 12;
        if (above > 0 && bottom <= view.bottom) return;
        // it all shows if it can, and otherwise it starts at the top
        const by = above < 0 || height > view.height - 24 ? above : bottom - view.bottom + 12;
        box.current!.scrollBy({ top: by, behavior: calm ? "instant" : "smooth" });
      },
      calm ? 0 : 230,
    );
    return () => clearTimeout(wait);
  }, [entry, part]);

  return (
    <aside className="info" aria-labelledby="info-title" data-scrolls>
      <header>
        <h2 id="info-title" ref={title} tabIndex={-1}>
          {place.title}
        </h2>
        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => town.pick(null)}>
          <X className="size-5" aria-hidden />
        </Button>
      </header>
      <div ref={box} className="info-in">
        {place.told && <AgFace className="info-ag w-16" />}
        {place.lead?.split("\n\n").map((p) => (
          <p key={p}>
            <Rich text={p} />
          </p>
        ))}
        {parts.map(({ id, title, lines, entries }) => (
          <section key={id ?? "all"} data-about={id}>
            {title && <h3>{title}</h3>}
            {lines && (
              <ul className="info-lines">
                {lines.map(({ what, when }) => (
                  <li key={what}>
                    <b>{what}</b> {when}
                  </li>
                ))}
              </ul>
            )}
            <Accordion
              type="single"
              collapsible
              value={entries.some((e) => e.id === entry) ? entry : ""}
              // opening a row goes to its building, and shutting it leaves you where you are
              onValueChange={(id) => (id ? town.pick(id) : town.pick(place.id, true))}>
              {entries.map((e) => (
                <Row key={e.id} {...e} />
              ))}
            </Accordion>
          </section>
        ))}
      </div>
      <footer>
        {place.told ? (
          <Where place={place} />
        ) : (
          <Button asChild size="sm" className="w-full">
            <Link href={place.href}>Go to {place.label === "Home" ? "About me" : place.label}</Link>
          </Button>
        )}
      </footer>
    </aside>
  );
}

/** A real place is on a real map, and the lake is one you can go out on. */
function Where({ place }: { place: PlaceInfo }) {
  const town = useTown();
  const boat = useTownState((s) => s.boat);
  if (place.id === "lake" && !boat)
    return (
      <Button size="sm" className="w-full" onClick={town.board}>
        Take the bangka
      </Button>
    );
  if (boat && TOWNS.some((t) => t.id === place.id) && town.sea()?.getState().port !== place.id)
    return (
      <Button size="sm" className="w-full" onClick={() => town.sailTo(place.id)}>
        Sail to {place.label}
      </Button>
    );
  return (
    <Button asChild size="sm" className="w-full">
      <a href={place.href} target="_blank" rel="noopener noreferrer">
        See it on Google Maps
        <ArrowUpRight className="size-5" aria-hidden />
      </a>
    </Button>
  );
}

const outside = (href: string) => /^(https?:|\/certs\/)/.test(href);

function To({ href, children, ...rest }: { href: string } & React.ComponentProps<"a">) {
  if (outside(href))
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  return href.startsWith("mailto:") ? (
    <a href={href} {...rest}>
      {children}
    </a>
  ) : (
    <Link href={href} scroll={false} {...rest}>
      {children}
    </Link>
  );
}

function Row({ id, title, meta, text, links = [] }: Entry) {
  const words = (
    <span>
      <b>
        <Rich text={title} />
      </b>
      {meta && <small>{meta}</small>}
    </span>
  );
  if (!text) {
    const [go] = links as (Go | undefined)[];
    // the mailbox is a thing in the town and not an address
    if (!go)
      return (
        <button type="button" className="info-row" onClick={() => writeToAce()}>
          {words}
        </button>
      );
    if (go.file)
      return (
        <a href={go.href} download={go.file} className="info-row">
          {words}
          <Download aria-hidden />
        </a>
      );
    return (
      <To href={go.href} className="info-row">
        {words}
        {outside(go.href) && <ArrowUpRight aria-hidden />}
      </To>
    );
  }
  return (
    <AccordionItem value={id} data-about={id}>
      <AccordionTrigger className="info-row">
        {words}
        <ChevronDown aria-hidden />
      </AccordionTrigger>
      <AccordionContent>
        <p>
          <Rich text={text} />
        </p>
        {links.length > 0 && (
          <div className="info-links">
            {links.map(({ label, href, about }) => (
              <To key={href} href={href}>
                {label}
                {about && <span className="sr-only">, {about}</span>}
              </To>
            ))}
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}
