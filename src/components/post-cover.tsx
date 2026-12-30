import Image from "next/image";

/**
 * A post's photograph, printed in dots of black ink. A post without one prints
 * nothing: the story runs across the space instead, as it would in a paper.
 */
export function PostCover({ src, sizes, first = false }: { src?: string; sizes: string; first?: boolean }) {
  if (!src) return null;
  return (
    <div className="halftone">
      {/* `first`: the biggest thing on the page as it opens, so it can't wait its turn. */}
      <Image src={src} alt="" fill sizes={sizes} {...(first && { loading: "eager", fetchPriority: "high" })} />
    </div>
  );
}
