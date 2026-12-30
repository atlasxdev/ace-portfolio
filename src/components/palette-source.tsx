import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "/source" in the chat: what the site is built with. */

const STACK: [string, string][] = [
  ["Framework", "Next.js 16 and React 19"],
  ["The town", "three.js, with every building, tree and jeepney modelled in code"],
  ["Styling", "Tailwind CSS v4 on a small set of colours that follow the time of day"],
  ["Motion", "Motion, for this chat"],
  ["Blog", "MDX, compiled with Content Collections"],
  ["Ag", "Gemini Flash-Lite, with two other Gemini Flash models as backup. Answers appear as they're written"],
  ["Contact form", "Resend"],
  ["Hosting", "Vercel, with Analytics and Speed Insights"],
];

export function PaletteSource() {
  return (
    <div className="flex flex-col px-4 py-6 lg:px-8">
      <h2 className="text-h3">How this site is built</h2>
      <dl className="mt-4 flex flex-col gap-3">
        {STACK.map(([k, v]) => (
          <div key={k} className="flex flex-col sm:flex-row sm:gap-5">
            <dt className="shrink-0 font-bold sm:w-32">{k}</dt>
            <dd className="text-muted-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <a
        href="https://github.com/atlasxdev/ace-portfolio"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-6 w-fit")}>
        See the code on GitHub
      </a>
    </div>
  );
}
