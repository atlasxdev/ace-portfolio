"use client";

import Link from "next/link";
import { useEffect } from "react";

import { useTown } from "@/components/town/context";
import { Scene } from "@/components/town/scene";
import { Button } from "@/components/ui/button";

/** An address that doesn't exist: the jeepney is sent to where the road runs out. */
export function RoadClosed() {
  const town = useTown();
  useEffect(() => {
    town.setLost(true);
    return () => town.setLost(false);
  }, [town]);

  return (
    <div className="panel road-closed">
      <Scene of="lost" />
      <div className="in">
        <h1>Road closed</h1>
        <p>The page you&rsquo;re looking for doesn&rsquo;t exist or may have been moved.</p>
        <div className="links">
          <Button asChild>
            <Link href="/">Go to Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
