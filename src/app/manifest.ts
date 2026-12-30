import type { MetadataRoute } from "next";

import { DATA } from "@/data/resume";

/**
 * Web app manifest. Mostly this is what a phone reads when someone adds the
 * site to their home screen, and what Chrome uses for the install prompt and
 * the address-bar theming.
 *
 * `background_color` is the sky at the horizon, so an installed copy opens on
 * the same colour the town is drawn over. `theme_color` is the road bar's ink,
 * the one paint that's on screen at every hour.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${DATA.name} — Full-Stack & Automation Engineer`,
    short_name: DATA.name,
    description: DATA.description,
    start_url: "/",
    display: "standalone",
    background_color: "#bfe3ee",
    theme_color: "#0d2f3a",
    categories: ["portfolio", "technology", "productivity"],
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon", type: "image/png", sizes: "180x180" },
    ],
  };
}
