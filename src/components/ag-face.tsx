import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Ag, the clay pot who rides on the jeepney's roof, wherever the town isn't
 * drawing it in 3D: the chat, and the buttons that open it. It's always
 * square, so a width sizes it. While it's thinking it bobs.
 */
export function AgFace({ thinking = false, className }: { thinking?: boolean; className?: string }) {
  return (
    <span className={cn("ag-face w-9 shrink-0", thinking && "ag-bob", className)} aria-hidden>
      <Image src="/town/art/ag.png" alt="" width={150} height={170} />
    </span>
  );
}
