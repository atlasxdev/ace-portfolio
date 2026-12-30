"use client";

import { useEffect, useRef, useState } from "react";

import { DATA } from "@/data/resume";

/**
 * Calendly's inline booking widget, shown over the end of the road. The widget
 * script is loaded on mount rather than site-wide, so only visitors who go
 * to book pay for it.
 */

const WIDGET_SRC = "https://assets.calendly.com/assets/external/widget.js";

type CalendlyGlobal = { initInlineWidget: (opts: { url: string; parentElement: HTMLElement }) => void };

/** Loads Calendly's widget script once and resolves with its global. */
let widgetScript: Promise<CalendlyGlobal> | null = null;
function loadCalendly() {
  widgetScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () => resolve((window as unknown as { Calendly: CalendlyGlobal }).Calendly);
    script.onerror = () => {
      widgetScript = null;
      reject(new Error("Calendly widget failed to load"));
    };
    document.body.appendChild(script);
  });
  return widgetScript;
}

/** How long to wait before offering a way around it: a blocker can stop the calendar without an error. */
const SLOW = 8000;

export function CalendlyEmbed() {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"waiting" | "slow" | "here" | "failed">("waiting");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    // Calendly says so when the calendar is on screen.
    const heard = (e: MessageEvent) => {
      if (e.origin === "https://calendly.com" && e.data?.event === "calendly.event_type_viewed") setState("here");
    };
    addEventListener("message", heard);
    const slow = setTimeout(() => setState((now) => (now === "waiting" ? "slow" : now)), SLOW);
    loadCalendly()
      .then((Calendly) => {
        if (cancelled) return;
        // The cookie banner would cover half the calendar, and the heading above already says what the call is.
        const url = `${DATA.contact.calendly}?hide_gdpr_banner=1&hide_event_type_details=1`;
        Calendly.initInlineWidget({ url, parentElement: el });
      })
      .catch(() => !cancelled && setState("failed"));
    return () => {
      cancelled = true;
      removeEventListener("message", heard);
      clearTimeout(slow);
      el.innerHTML = "";
    };
  }, []);

  return (
    <div>
      {state !== "here" && (
        <p role="status" className="px-8 pb-6 text-muted-foreground portrait:px-4.5">
          {state === "waiting" && <>Getting the free times&hellip;</>}
          {state === "slow" && <>The calendar is taking a while. </>}
          {state === "failed" && <>The booking calendar didn&rsquo;t load. </>}
          {state !== "waiting" && (
            <a
              href={DATA.contact.calendly}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground underline">
              Open it on Calendly
            </a>
          )}
        </p>
      )}
      <div ref={ref} className={state === "failed" ? "hidden" : "h-150 max-h-[calc(100dvh-190px)] w-full"} />
    </div>
  );
}
