"use client";

import Image from "next/image";

import { Panel, Stop, Title } from "@/components/town/stop";
import { useLoading } from "@/components/town/stops/nearby";
import { swing } from "@/components/town/stops/swing";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";

/** Most of the logos in DATA are white, made for dark plates. These have a dark copy beside them for paper. */
const INKED = new Set([
  "/certs/anthropic.svg",
  "/certs/codebility.svg",
  "/certs/freecodecamp.svg",
  "/certs/mongodb.svg",
]);
const onPaper = (logo: string) => (INKED.has(logo) ? logo.replace(/\.svg$/, "-ink.svg") : logo);

/** The certifications, pegged on a washing line. */
export function Certificates() {
  const loading = useLoading("line");
  return (
    <Stop id="line">
      <Panel className="washline">
        <Title of="line" className="sr-only">
          Certifications
        </Title>
        <svg className="washline-rope" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
          <path d="M0 0 Q50 18 100 0" fill="none" stroke="#3a3f4a" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul>
          {DATA.certifications.map((cert) => (
            <li key={cert.title} className="cert" onPointerEnter={swing}>
              <span className="cert-logo">
                <Image src={onPaper(cert.logoUrl)} alt="" fill sizes="170px" loading={loading} />
              </span>
              <h3>{cert.title}</h3>
              <p>
                Issued by{" "}
                <a href={cert.issuerUrl} target="_blank" rel="noopener noreferrer">
                  {cert.issuer}
                </a>
              </p>
              <p>{cert.date.replace(" – ", " to ")}</p>
              <Button asChild size="sm" className="px-5">
                <a
                  href={cert.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Verify ${cert.title}`}>
                  Verify
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </Stop>
  );
}
