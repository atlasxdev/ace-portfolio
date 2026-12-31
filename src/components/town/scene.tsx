import Image from "next/image";

const LIGHTS = ["dawn", "day", "dusk", "night"];

/**
 * A picture of the town, for the page a phone gets (public/town/scenes, taken
 * from the town itself). There's one for every light, and the styles show the
 * one for now; being lazy, the others are never sent for.
 *
 * More than one of a place are laid over each other as it grows: everything up
 * to `on` shows.
 */
export function Scene({ of, on = 0 }: { of: string | string[]; on?: number }) {
  return (
    <div className="scene" aria-hidden>
      {[of]
        .flat()
        .map((name, i) =>
          LIGHTS.map((light) => (
            <Image
              key={name + light}
              src={`/town/scenes/${name}-${light}.webp`}
              alt=""
              width={1080}
              height={name === "hero" ? 916 : 810}
              unoptimized
              data-light={light}
              data-later={i > on || undefined}
            />
          )),
        )}
    </div>
  );
}
