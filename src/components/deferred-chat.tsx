"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { OPEN_CHAT_EVENT } from "@/lib/chat-events";

const Chatbot = dynamic(() => import("@/components/chatbot"), { ssr: false });

/**
 * The chat, loaded once the page is up instead of with it, so it doesn't hold
 * back the first paint on slow phones. Asking for it early (a button, ⌘K, "/")
 * loads it straight away and opens it once it's there.
 */
export function DeferredChat() {
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (ready) return;

    const load = () => setReady(true);
    const openChat = () => {
      setPending(true);
      load();
    };
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const t = e.target as HTMLElement | null;
      const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((mod && e.key.toLowerCase() === "k") || (e.key === "/" && !mod && !e.altKey && !typing)) {
        e.preventDefault();
        openChat();
      }
    };

    // After the load event, then whenever the main thread is free.
    // Safari has no requestIdleCallback.
    const hasIdle = typeof window.requestIdleCallback === "function";
    let idle = 0;
    const schedule = () => {
      idle = hasIdle ? window.requestIdleCallback(load, { timeout: 3000 }) : window.setTimeout(load, 1500);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    window.addEventListener(OPEN_CHAT_EVENT, openChat);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("load", schedule);
      window.removeEventListener(OPEN_CHAT_EVENT, openChat);
      window.removeEventListener("keydown", onKey);
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [ready]);

  return ready ? <Chatbot openOnMount={pending} /> : null;
}
