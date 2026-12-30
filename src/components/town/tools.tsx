import { STACK_GROUPS } from "@/data/stacks";
import { LOGOS } from "@/lib/logos";
import { slug } from "@/town/road";

const LOGO_OF = new Map(STACK_GROUPS.flatMap((g) => g.items.map((tool) => [tool.name, tool.logo])));

/**
 * A tool's logo, or nothing for one without a mark of its own.
 *
 * <BrandLogo> isn't used here because it swaps to a brand's white mark at
 * night, and a tool's logo always sits on white: the chip itself, or the small
 * white plate town.css puts behind it after dark.
 */
function Mark({ name, on }: { name: string; on: string }) {
  const art = LOGOS[LOGO_OF.get(name) ?? ""];
  if (!art) return null;
  const svg = "one" in art ? art.one : art.light;
  return (
    <span
      aria-hidden
      className="shrink-0 [&>svg]:block"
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
