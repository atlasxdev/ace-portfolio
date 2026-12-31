"use client";

import Image from "next/image";
import Link from "next/link";

import { AgFace } from "@/components/ag-face";
import { ClockButton } from "@/components/town/clock-card";
import { useTownState } from "@/components/town/context";
import { PhoneMenu, PhoneRoad } from "@/components/town/phone";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";
import { openChat } from "@/lib/chat-events";
import { writeToAce } from "@/lib/mail";
import { stopAt } from "@/town/road";

const NAV = [
  { label: "Home", href: "/", brgy: undefined },
  { label: "Projects", href: "/projects", brgy: "projects" },
  { label: "Experience", href: "/#experience", brgy: "experience" },
  { label: "Journey", href: "/journey", brgy: "journey" },
  { label: "Stacks", href: "/tech-stacks", brgy: "stacks" },
  { label: "Blog", href: "/blog", brgy: "blog" },
];

export function Header() {
  const here = useTownState((s) => (s.lost ? null : stopAt(s.near)?.brgy?.id));

  return (
    <header className="town-head">
      <Link href="/" aria-label={`${DATA.name}, home`} className="flex-none">
        <Image src="/town/logo.png" alt="" width={69} height={44} priority />
      </Link>
      <nav aria-label="Pages" className="town-nav">
        {NAV.map(({ label, href, brgy }) => (
          <Link key={href} href={href} className="town-nav-link" aria-current={here === brgy ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      <ClockButton />
      <button type="button" className="ask-ag" onClick={() => openChat()}>
        <AgFace className="size-8" />
        <span>Ask Ag</span>
      </button>
      <Button asChild variant="red" className="town-message min-h-12 px-5.5 text-[16px] tall:hidden">
        <Link
          href="/#contact"
          onClick={(e) => {
            e.preventDefault();
            writeToAce();
          }}>
          Message me
        </Link>
      </Button>
      <PhoneMenu />
      <PhoneRoad />
    </header>
  );
}
