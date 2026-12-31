import { STACK_GROUPS } from "@/data/stacks";
import { LOGOS } from "@/lib/logos";
import { slug } from "@/town/road";

/**
 * Logos shown from their file in public/logos: the ones that only come as a
 * picture, the elephant, whose outline Chrome paints as a white box when it's
 * small and tilted, and the ones made of blurs and see-through colours, which
 * are slow enough to draw that they'd hold up the drive.
 */
const FILES: Record<string, string> = {
  zustand: "zustand.png",
  hitpay: "hitpay.png",
  gohighlevel: "gohighlevel.png",
  manatal: "manatal.png",
  fathom: "fathom.png",
  postgresql: "postgresql.svg",
  gemini: "gemini.png",
  vite: "vite.png",
  vitest: "vitest.png",
  zod: "zod.png",
  supabase: "supabase.png",
};

const LOGO_OF = new Map(STACK_GROUPS.flatMap((g) => g.items.map((tool) => [tool.name, tool.logo])));

/**
 * A tool's logo, or nothing for one without a mark of its own.
 *
 * <BrandLogo> isn't used here because it swaps to a brand's white mark at
 * night, and a tool's logo always sits on white: the chip itself, or the small
 * white plate town.css puts behind it after dark.
 */
export function Mark({ name, on }: { name: string; on: string }) {
  const logo = LOGO_OF.get(name) ?? "";
  if (FILES[logo])
    // eslint-disable-next-line @next/next/no-img-element -- a few hundred bytes, already the right size
    return <img src={`/logos/${FILES[logo]}`} alt="" width={36} height={36} loading="lazy" className="mark shrink-0" />;
  const art = LOGOS[logo];
  if (!art) return null;
  const svg = "one" in art ? art.one : art.light;
  return (
    <span
      aria-hidden
      className="mark shrink-0 [&>svg]:block"
      // Each copy gets gradients of its own: a shared id finds the first one on
      // the page, and that one paints nothing while its stop is out of sight.
      dangerouslySetInnerHTML={{ __html: svg.replaceAll("lg-", `${on}-${slug(name)}-`) }}
    />
  );
}

/** Tools by name, each with its logo if it has one. `on` says which list this is, since a tool can be on several. */
export function Tools({ names, on }: { names: readonly string[]; on: string }) {
  return (
    <ul className="tools">
      {names.map((name) => (
        <li key={name}>
          <Mark name={name} on={on} />
          {name}
        </li>
      ))}
    </ul>
  );
}
