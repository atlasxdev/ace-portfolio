import { Fragment } from "react";

/** The site's copy as it's written in src/data: **bold**, `code`, and straight apostrophes turned into curly ones. */
export function Rich({ text }: { text: string }) {
  return text
    .replace(/'/g, "’")
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/)
    .map((part, i) => {
      if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
      return <Fragment key={i}>{part}</Fragment>;
    });
}
