"use client";

import Image from "next/image";
import Link from "next/link";

import { Rich } from "@/components/town/rich";
import { Panel, Stop, Title } from "@/components/town/stop";
import { swing } from "@/components/town/stops/swing";
import { DATA } from "@/data/resume";
import { hrefOf, type ProjectId } from "@/town/road";

/** What each line of a job was about, in the order the lines come in the data, and the project it became. */
const ABOUT: Record<string, { what: string; at?: ProjectId }[]> = {
  "VizServe Private Limited": [
    { what: "Admissions portal", at: "school" },
    { what: "Hiring pipeline", at: "hiring" },
    { what: "Background checks", at: "hiring" },
    { what: "School records", at: "records" },
    { what: "Online store", at: "store" },
  ],
  "Lamina Studios": [{ what: "Driver registration" }, { what: "Forms that save" }],
};

/** Experience: a company ID for each job, on its lanyard, with everything done there on it. */
export function Jobs() {
  return (
    <Stop id="office">
      <Panel className="jobs">
        <Title of="office" className="sr-only">
          Experience
        </Title>
        <ul className="ids">
          {DATA.work.map((job) => (
            <li key={job.company} className="id" onPointerEnter={(e) => swing(e, 0.3)}>
              <div className="id-company">
                <Image src={job.logoUrl} alt="" width={128} height={128} sizes="64px" />
                <p>
                  <a href={job.href} target="_blank" rel="noopener">
                    {job.company}
                  </a>
                  <span>{job.location}</span>
                </p>
              </div>
              <h3>{job.title}</h3>
              <p className="id-dates">
                <strong>
                  {job.start} to {job.end.replace("Present", "now")}
                </strong>
                {job.previousTitle && <span>Before that: {job.previousTitle.replace(" – ", " to ")}</span>}
              </p>
              <ul className="id-did">
                {job.description.split("\n").map((line, i) => {
                  const about = ABOUT[job.company]?.[i];
                  return (
                    <li key={line}>
                      {about && <b>{about.at ? <Link href={hrefOf(about.at)}>{about.what}</Link> : about.what}</b>}{" "}
                      <Rich text={line.replace(/^- /, "")} />
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </Panel>
    </Stop>
  );
}
