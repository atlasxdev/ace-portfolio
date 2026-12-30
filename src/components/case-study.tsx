import { curly } from "@/lib/typography";

/**
 * The four beats a hiring manager reads a piece of work for, lifted out of the
 * prose and put above it. The post underneath still argues the case properly;
 * this is for someone deciding in ten seconds whether to read it.
 *
 * Renders nothing unless a post declares them.
 */
export function CaseStudy(beats: { problem?: string; constraint?: string; decision?: string; outcome?: string }) {
  const frames = [
    { label: "Problem", body: beats.problem },
    { label: "Constraint", body: beats.constraint },
    { label: "Decision", body: beats.decision },
    { label: "Outcome", body: beats.outcome },
  ].filter((f): f is { label: string; body: string } => Boolean(f.body));

  if (!frames.length) return null;

  return (
    <dl className="story-beats">
      {frames.map((frame) => (
        <div key={frame.label}>
          <dt>{frame.label}</dt>
          <dd>{curly(frame.body)}</dd>
        </div>
      ))}
    </dl>
  );
}
