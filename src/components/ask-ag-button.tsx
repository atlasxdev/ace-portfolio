"use client";

import { AgFace } from "@/components/ag-face";
import { Button } from "@/components/ui/button";
import { OPEN_CHAT_EVENT } from "@/lib/chat-events";

/** Opens the chat on a blog post, where it starts on questions about that post. */
export function AskAgButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="font-sans"
      onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))}>
      <AgFace />
      Ask Ag about this
    </Button>
  );
}
