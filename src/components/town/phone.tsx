"use client";

import { CalendarDays, Download, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { useTownState } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DATA } from "@/data/resume";
import { BARANGAYS, hrefOf, stopAt } from "@/town/road";

/** Every section, in the order they're on the page. */
const SECTIONS = [
  { label: "Home", href: "/", color: "var(--sun)", at: undefined },
  { label: "About me", href: hrefOf("home"), color: "#c8631f", at: "home" },
  ...BARANGAYS.map((b) => ({ label: b.label, href: b.page ?? `/#${b.id}`, color: b.color, at: b.id })),
];

/** What only the page on a phone has. The styles keep it off every other one. */
export function PhoneMenu() {
  const [open, setOpen] = useState(false);
  const here = useTownState((s) => stopAt(s.near)?.brgy?.id ?? stopAt(s.near)?.id);
  const shut = () => setOpen(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="phone-menu">
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
        Menu
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className="phone-list"
        aria-label="Sections"
        // picking one scrolls away from the button, so the page shouldn't be pulled back to it
        onCloseAutoFocus={(e) => e.preventDefault()}>
        <nav aria-label="Sections">
          {SECTIONS.map(({ label, href, color, at }) => (
            <Link
              key={href}
              href={href}
              scroll={false}
              style={{ "--c": color } as React.CSSProperties}
              aria-current={here === at ? "location" : undefined}
              onClickCapture={shut}>
              {label}
            </Link>
          ))}
        </nav>
        <Button asChild size="sm">
          <a href={DATA.resume.href} download={DATA.resume.file} onClick={shut}>
            <Download className="size-4.5" aria-hidden />
            Download my resume
          </a>
        </Button>
        <Button asChild size="sm" variant="secondary">
          <Link href="/schedule" scroll={false} onClickCapture={shut}>
            <CalendarDays className="size-4.5" aria-hidden />
            Schedule a call
          </Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
}

/** How far down the page you are, as the jeepney on its road. */
export function PhoneRoad() {
  return (
    <div className="phone-road" aria-hidden>
      <Image src="/town/mini.png" alt="" width={88} height={55} />
    </div>
  );
}

export function PhoneFoot() {
  return (
    <footer className="phone-foot">
      <Image src="/town/mini.png" alt="" width={88} height={55} />
      <p>
        <b>Want to drive the jeepney?</b> Open this site on a computer and the whole town is there to explore.
      </p>
      <p>
        {DATA.name}, {DATA.location}
      </p>
    </footer>
  );
}
