# Ace Guevarra — Professional Portfolio

My portfolio is a low poly 3D town: Calamba, Laguna, beside its lake. There's one road through it, and you drive it by jeepney. Every section of the site is a barangay with its own welcome arch, and every project is a building.

## What's in it

- **The town**: scroll, swipe, use the arrow keys or drag the road bar to drive. It's drawn with [three.js](https://threejs.org/), and everything in it is modelled in code, so there are no 3D model files.
- **Real pages**: the words are ordinary HTML in front of the town. `/projects`, `/journey`, `/tech-stacks`, `/blog` and `/schedule` keep their own addresses, and the other sections live at `/#experience`, `/#contact` and so on.
- **Calamba time**: the light follows the hour in Calamba, wherever you're reading from. The page's colours change with it, and night is the dark theme.
- **Films**: a project with a film plays it on a billboard beside its building. The films are made with [Remotion](https://www.remotion.dev/) in `video/`.
- **Ag**: the clay pot on the jeepney's roof is also the chat, which answers questions about my work with Gemini.
- **Contact**: the message form sends through [Resend](https://resend.com/) and is guarded by Cloudflare Turnstile. Calls are booked at `/schedule`.

## Tech stack

- **Framework**: [Next.js 16](https://nextjs.org/) (React 19, TypeScript)
- **3D**: [three.js](https://threejs.org/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/)
- **Blog**: MDX through [Content Collections](https://www.content-collections.dev/)
- **AI**: [@google/genai](https://www.npmjs.com/package/@google/genai) (Gemini API)
- **Deployment**: [Vercel](https://vercel.com/)

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data/resume.tsx` | Everything the site says about me: projects, work, journey, certificates |
| `src/town/road.ts` | The order of the road: barangays, stops, and which building each project gets |
| `src/town/kit.ts` | The small kit every shape is built with |
| `src/town/things.ts`, `places.ts` | The buildings, arches, people and plants |
| `src/town/touchables.ts` | The parts you can pick up, tap and move |
| `src/town/world.ts` | Puts the town together and draws it, with `land.ts`, `sky.ts`, `light.ts`, `jeep.ts` and `lots.ts` |
| `src/town/clock.ts` | Calamba time, and which of the four looks it gives the page |
| `src/components/town/` | The page around the town: header, road bar, clock |
| `src/components/town/stops/` | The words at each stop |
| `src/styles/` | Styles for the town's own objects. The colours are in `src/app/globals.css` |
| `content/` | Blog posts |
| `src/lib/og.tsx`, `public/town/og/` | Link previews |
| `video/` | The project films |

The road's plan has no 3D in it, and three.js is only downloaded after the page has been drawn.

## Adding a project

1. Add it to `projects` in `src/data/resume.tsx`.
2. Give it a building: a short id and the project's exact title in `PROJECT_AT` in `src/town/road.ts`. The build stops if a project has no building.
3. Model the building under the same id in `src/town/places.ts`. Until you do, it borrows the plain lot.

If it has a film, put the `.mp4`, a `-540p.mp4` copy and a poster in `public/projects/`, then fill in `video` on the project.

## Getting Started Locally

1. **Clone the repository**:
   ```bash
   git clone https://github.com/aceguevarra/ace-portfolio.git
   ```

2. **Install dependencies**:
   ```bash
   npm install
   # or
   pnpm install
   ```

3. **Set up Environment Variables**:
   Create a `.env.local` file. The site runs without any of these; each one turns on the part it's for:
   ```env
   # Ag's chat
   GOOGLE_GENERATIVE_AI_API_KEY=
   # the contact form
   RESEND_API_KEY=
   CONTACT_TO=
   # its spam check
   TURNSTILE_SECRET_KEY=
   NEXT_PUBLIC_TURNSTILE_SITE_KEY=
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Configuration**:
   Update your professional details in `src/data/resume.tsx`.

## License

This project is licensed under the [MIT License](./LICENSE).
