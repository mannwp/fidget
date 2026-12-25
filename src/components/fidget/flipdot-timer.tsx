"use client";
import { useEffect, useRef, useState } from "react";
import { calm, clamp, fit, useLoop } from "@/lib/fidget";

export interface FlipdotTimerProps {
  /** Accessible name, such as "Time until you can ask again". */
  label: string;
  /** Seconds to count down from. A new number starts again. To repeat the same one, change the key. */
  seconds: number;
  /** Set to false to pause. Default true. */
  running?: boolean;
  /** Called once, when it reaches zero. */
  onDone?: () => void;
  /** What screen readers hear at zero. Default "Time is up". */
  doneText?: string;
  /** Colour of the bright side of a disc. Default a yellow green. */
  color?: string;
  /** Pixels from one disc to the next. It shrinks to fit a narrow place. Default 13. */
  pitch?: number;
  className?: string;
}

// Five columns to a digit, each a number whose lowest bit is the top row.
const DIGITS = [[62, 65, 65, 65, 62], [0, 66, 127, 64, 0], [66, 97, 81, 73, 70], [33, 65, 69, 75, 49], [24, 20, 18, 127, 16], [39, 69, 69, 69, 57], [60, 74, 73, 73, 48], [1, 113, 9, 5, 3], [54, 73, 73, 73, 54], [6, 73, 73, 41, 30]];
const ROWS = 9;
const TURN = 0.17;

const two = (n: number) => String(n).padStart(2, "0");
/** 65 is "01:05", and 3665 is "01:01:05" when hours are wanted. */
const clock = (s: number, hours: boolean) => `${hours ? `${two(Math.floor(s / 3600))}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
/** One number for every column of the sign, with an empty one at each end. */
const columns = (text: string) => [0, ...[...text].flatMap((c) => [...(c === ":" ? [20] : DIGITS[+c]), 0])];

/** A countdown on a flip-dot sign. Each second only the discs that differ turn over, one column after another. */
export function FlipdotTimer({ label, seconds, running = true, onDone, doneText = "Time is up", color = "#d6ea3c", pitch = 13, className }: FlipdotTimerProps) {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0;
  const [left, setLeft] = useState(total);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const discs = useRef<{ x: number; to: number; wait: number }[]>([]);
  const shown = useRef("");
  const time = useRef({ total, ms: total * 1000, done: false });
  const ended = useRef(onDone);
  const text = clock(left, total >= 3600);
  const wide = columns(text);

  useEffect(() => {
    ended.current = onDone;
  });
  useEffect(() => {
    if (time.current.total !== total) time.current = { total, ms: total * 1000, done: false };
    const t = time.current;
    // Counts towards a moment, because timers run late in a background tab and stop while a laptop sleeps.
    const end = Date.now() + t.ms;
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      clearTimeout(timer);
      if (running) t.ms = Math.max(0, end - Date.now());
      const now = Math.ceil(t.ms / 1000);
      setLeft(now);
      if (!running || t.done) return;
      if (now) timer = setTimeout(look, t.ms - (now - 1) * 1000);
      else {
        t.done = true;
        ended.current?.();
      }
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => {
      if (running) t.ms = Math.max(0, end - Date.now());
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [total, running]);

  useLoop(
    root,
    (dt) => {
      if (shown.current !== text) {
        shown.current = text;
        if (discs.current.length !== wide.length * ROWS) discs.current = Array.from({ length: wide.length * ROWS }, () => ({ x: 0, to: 0, wait: 0 }));
        let first = -1;
        wide.forEach((bits, c) => {
          for (let r = 0; r < ROWS; r++) {
            const d = discs.current[c * ROWS + r];
            const to = r && (bits >> (r - 1)) & 1 ? 1 : 0;
            if (to === d.to) continue;
            if (first < 0) first = c;
            // A disc that is already turning goes straight back.
            if (d.x === d.to) d.wait = (c - first) * 0.022 + r * 0.003;
            d.to = to;
          }
        });
      }
      let moving = false;
      for (const d of discs.current) {
        if (d.x === d.to) continue;
        if (calm()) d.x = d.to;
        else if (d.wait > 0) d.wait -= dt;
        else d.x = clamp(d.x + (d.to > d.x ? dt : -dt) / TURN, 0, 1);
        moving ||= d.x !== d.to;
      }
      return moving;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      const p = w / wide.length;
      g.clearRect(0, 0, w, h);
      discs.current.forEach((d, i) => {
        const [x, y] = [(Math.floor(i / ROWS) + 0.5) * p, ((i % ROWS) + 0.5) * p];
        // Slow to leave and quick to land, the way a magnet pulls it over.
        const turn = Math.cos(Math.PI * d.x * d.x * (3 - 2 * d.x));
        g.fillStyle = "#050506";
        g.beginPath();
        g.arc(x, y, p * 0.46, 0, 7);
        g.fill();
        // Every disc hangs on a slanted pin, so it gets narrow across the slant.
        const face = (dy: number, fill: string, r = 0.42) => {
          g.fillStyle = fill;
          g.beginPath();
          g.ellipse(x, y + dy, p * r, p * r * Math.max(0.09, Math.abs(turn)), -Math.PI / 4, 0, 7);
          g.fill();
        };
        if (turn > 0) {
          face(-p * 0.02, "#3a3b40");
          face(p * 0.03, "#222327", 0.41);
        } else {
          face(0, color);
          // A light from above leaves the lower edge a little darker.
          g.globalAlpha = 0.22;
          face(0, "#000");
          g.globalAlpha = 1;
          face(-p * 0.035, color, 0.4);
        }
      });
    },
  );

  return (
    <div ref={root} role="timer" aria-label={label} className={`fg-dots ${className ?? ""}`} style={{ width: wide.length * pitch + 20 }}>
      <style href="fg-dots" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" style={{ aspectRatio: `${wide.length}/${ROWS}` }} />
      <span className="fg-dots-text">{text}</span>
      <span role="status" className="fg-dots-text">{left ? "" : doneText}</span>
    </div>
  );
}

const css = `
.fg-dots{direction:ltr;position:relative;box-sizing:border-box;max-width:100%;padding:10px;border-radius:12px;background:#121316;box-shadow:0 0 0 1px #0006,0 1px 0 #ffffff24 inset,0 16px 30px -14px #0009}
.fg-dots canvas{display:block;width:100%}
.fg-dots-text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`;
