"use client";

import { useRef, useState, type PointerEvent } from "react";

import { Stop, Title } from "@/components/town/stop";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";

type Point = [x: number, y: number];

/** One stroke of chalk, with a few specks knocked out of it so it looks dusty. */
function rub(ctx: CanvasRenderingContext2D, from: Point, to: Point) {
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = "#fff8dc";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(to[0] + (Math.random() - 0.5) * 6, to[1] + (Math.random() - 0.5) * 6, 1.6, 1.6);
  }
}

/** Education, on a blackboard you can draw on with a mouse. */
export function Blackboard() {
  const slate = useRef<HTMLCanvasElement>(null);
  const chalk = useRef<Point | null>(null);
  const [drawn, setDrawn] = useState(false);

  const pointOf = (e: PointerEvent, canvas: HTMLCanvasElement): Point => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };

  function pickUp(e: PointerEvent<HTMLDivElement>) {
    const canvas = slate.current;
    if (!canvas || e.pointerType !== "mouse" || e.button) return;
    if (e.target instanceof Element && e.target.closest("a, button")) return;
    // Resizing a canvas also clears it, so only when the board's own size has changed.
    const box = canvas.getBoundingClientRect();
    const width = Math.round(box.width * devicePixelRatio);
    const height = Math.round(box.height * devicePixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.scale(devicePixelRatio, devicePixelRatio);
    }
    chalk.current = pointOf(e, canvas);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function draw(e: PointerEvent<HTMLDivElement>) {
    const ctx = slate.current?.getContext("2d");
    if (!chalk.current || !ctx) return;
    const to = pointOf(e, ctx.canvas);
    rub(ctx, chalk.current, to);
    chalk.current = to;
    setDrawn(true);
  }

  function putDown() {
    chalk.current = null;
  }

  function wipe() {
    const canvas = slate.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setDrawn(false);
  }

  return (
    <Stop id="campus">
      {/* The same two boxes as <Panel>, but the whole board has to feel the chalk, frame and all. */}
      <div
        className="panel chalk"
        onPointerDown={pickUp}
        onPointerMove={draw}
        onPointerUp={putDown}
        onPointerCancel={putDown}>
        <div className="in">
          <Title of="campus">Education</Title>
          {DATA.education.map((place) => (
            <div key={place.school} className="school">
              <h3>
                <a href={place.href} target="_blank" rel="noopener noreferrer">
                  {place.school}
                </a>
              </h3>
              <p>{place.degree}</p>
              <p className="school-years">
                {place.start} to {place.end}
              </p>
            </div>
          ))}
        </div>
        <canvas ref={slate} className="chalk-slate" aria-hidden />
        {drawn && (
          <Button size="sm" className="chalk-wipe bg-[#fff8dc] bg-none" onClick={wipe}>
            Wipe the board
          </Button>
        )}
      </div>
    </Stop>
  );
}
