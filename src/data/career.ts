import { DATA } from "@/data/resume";

/**
 * The city on Experience, from the jobs in resume.tsx, with no 3D in it. A job
 * is a building and each role in it is some more floors; what was done there
 * stands around it as landmarks. Everything goes up in the year it began.
 */
export type Job = (typeof DATA.work)[number];
export type Did = Job["did"][number];
export type Landmark = "school" | "hiring" | "checks" | "records" | "shop";

type At = [x: number, z: number];
type Place = { id: string; year: number; wide: At; tall: At };
/** Some floors of a job's building. `up` is how many are under them. */
export type Floors = Place & { job: number; role: number; up: number; floors: number; across: number; wall: string };
export type Sight = Place & { job: number; did: number; kind: Landmark };

const yearOf = (date: string) => Number(/\d{4}/.exec(date)![0]);

/** What was done in a job, with the parts that not every one has. */
export const didIn = (job: Job) =>
  job.did as readonly (Did & { landmark?: Landmark; sign?: string; project?: string })[];

/** The oldest job is on the left, as on a timeline. */
const JOB_AT: { wide: At; tall: At }[] = [
  { wide: [-15.5, -6], tall: [-12.4, -13] },
  { wide: [-2, -6], tall: [1, -14] },
];
/** Two rows to the right of them on a wide screen, and in front of them on a tall one. */
const SIGHT_AT: { wide: At; tall: At }[] = [
  { wide: [10.5, 0], tall: [-13.2, 1] },
  { wide: [22.5, 0], tall: [-4.4, 1] },
  { wide: [34.5, 0], tall: [4.4, 1] },
  { wide: [17, -17], tall: [12.8, -13] },
  { wide: [29, -17], tall: [13.2, 1] },
];
/** More than there's a place for go on to the right, where the camera can't see them all until it's moved back. */
const placed = <T extends { wide: At; tall: At }>(list: T[], i: number) => {
  const at = list[Math.min(i, list.length - 1)];
  const on = Math.max(0, i - list.length + 1) * 12;
  return { wide: [at.wide[0] + on, at.wide[1]] as At, tall: [at.tall[0] + on, at.tall[1]] as At };
};

const FIRST = 3;
const MORE = 2;
export const FLOORS: Floors[] = DATA.work.toReversed().flatMap((job, i) => {
  const first = yearOf(job.roles.at(-1)!.start);
  // a few months is a small building
  const short = job.roles.length === 1 && yearOf(job.roles[0].end.replace("Present", "9999")) === first;
  return job.roles.toReversed().map((role, k) => ({
    id: `work${DATA.work.length - 1 - i}-${k}`,
    job: DATA.work.length - 1 - i,
    role: job.roles.length - 1 - k,
    year: yearOf(role.start),
    // a promotion is two more floors
    up: k && FIRST + (k - 1) * MORE,
    floors: short ? 2 : k ? MORE : FIRST,
    across: short ? 7.4 : 10.4,
    wall: job.wall,
    ...placed(JOB_AT, i),
  }));
});

export const SIGHTS: Sight[] = DATA.work
  .flatMap((job, j) =>
    didIn(job).flatMap(({ landmark, project }, i) => {
      const dates = DATA.projects.find((p) => p.title === project)?.dates ?? job.roles.at(-1)!.start;
      return landmark ? [{ id: `did${j}-${i}`, job: j, did: i, kind: landmark, year: yearOf(dates) }] : [];
    }),
  )
  .sort((a, b) => a.year - b.year)
  .map((sight, i) => ({ ...sight, ...placed(SIGHT_AT, i) }));

/** Everything in the city in the order it went up, the job before what was done in it. */
export const BUILT: Place[] = [...FLOORS, ...SIGHTS].sort((a, b) => a.year - b.year);
export const CITY = BUILT.map((b) => b.id);
export const YEARS = [...new Set(BUILT.map((b) => b.year))];
