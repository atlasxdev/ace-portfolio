/**
 * Curls the straight quotes a post is typed with, the way a paper would set
 * them. `before` is the character the text follows, when it carries on from
 * another element.
 */
export const curly = (text: string, before = " ") =>
  text.replace(/'/g, "’").replace(/"/g, (_, at: number) => (/[\s([{—–-]/.test(at ? text[at - 1] : before) ? "“" : "”"));

/** "Aug 8, 2026". Read as UTC, so the server and the browser print the same day. */
export const shortDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** How long a post takes to read, leaving out its code and its comments. */
export const minutes = (mdx: string) => {
  const words = mdx
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .split(/\s+/)
    .filter((word) => /\w/.test(word)).length;
  return Math.max(1, Math.round(words / 220));
};
