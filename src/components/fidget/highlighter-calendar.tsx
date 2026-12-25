"use client";
import { useEffect, useMemo, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { calm, clamp, fit, useLoop, useValue } from "@/lib/fidget";

export type DateRange = { start: string | null; end: string | null };

export interface HighlighterCalendarProps {
  /** Accessible name, such as "Your stay". */
  label: string;
  /** Month shown first, as "2027-03". */
  month: string;
  /** Controlled range. Dates are "YYYY-MM-DD" strings. */
  value?: DateRange;
  /** Starting range when uncontrolled. */
  defaultValue?: DateRange;
  /** Called when a start or an end is picked. */
  onChange?: (range: DateRange) => void;
  /** Language for month and weekday names. Default "en". */
  locale?: string;
  /** Ink colour. Default highlighter yellow. */
  ink?: string;
  className?: string;
}

const key = (d: Date) => d.toISOString().slice(0, 10);
const day = (s: string) => new Date(`${s}T00:00:00Z`);
const shift = (s: string, n: number) => key(new Date(day(s).getTime() + n * 864e5));
const wobble = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};

/** A date range picker you draw on with a highlighter. The ink pools where the pen stops. */
export function HighlighterCalendar({ label, month, value, defaultValue = { start: null, end: null }, onChange, locale = "en", ink = "#ffe600", className }: HighlighterCalendarProps) {
  const [range, set] = useValue(value, defaultValue, onChange);
  const [page, setPage] = useState(month);
  const [over, setOver] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef(new Map<string, HTMLButtonElement>());
  const pen = useRef({ from: "", at: 0, to: 0, days: [] as string[], rev: false });

  const first = day(`${page}-01`);
  const days = useMemo(() => {
    const d = day(`${page}-01`);
    const lead = (d.getUTCDay() + 6) % 7;
    const n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    return [...Array<null>(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${page}-${String(i + 1).padStart(2, "0")}`)];
  }, [page]);

  // While the end is still open, the stroke follows the pointer.
  const tip = range.end ?? (range.start && over ? over : range.start);
  const [from, to] = range.start && tip ? (tip < range.start ? [tip, range.start] : [range.start, tip]) : [null, null];
  const backwards = !!(range.start && tip && tip < range.start);

  useLoop(
    root,
    (dt) => {
      const p = pen.current;
      if (calm()) p.at = p.to;
      const gap = p.to - p.at;
      p.at += Math.sign(gap) * Math.min(Math.abs(gap), dt * (7 + Math.abs(gap) * 7));
      return Math.abs(p.to - p.at) > 0.001;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      const { days: marked, at } = pen.current;
      const { color, direction } = getComputedStyle(g.canvas);
      const rev = pen.current.rev !== (direction === "rtl");
      // One stroke per week row, each covering part of the pen's travel.
      const rows: { x0: number; x1: number; y: number; h: number; seed: number }[] = [];
      marked.forEach((d, i) => {
        const el = cells.current.get(d);
        const part = clamp(at - i, 0, 1);
        if (!el || part <= 0) return;
        const [l, t, cw, ch] = [el.offsetLeft + 10, el.offsetTop, el.offsetWidth, el.offsetHeight];
        const y = t + ch / 2;
        if (rows.at(-1)?.y !== y) rows.push({ x0: rev ? l + cw : l, x1: 0, y, h: ch, seed: t + 1 });
        rows.at(-1)!.x1 = rev ? l + cw * (1 - part) : l + cw * part;
      });
      for (const r of rows) stroke(g, Math.min(r.x0, r.x1) - 1, Math.max(r.x0, r.x1) + 1, r.y, Math.min(25, r.h * 0.62), r.seed, color);
    },
  );
  useEffect(() => {
    // Only the days on this page. The rest of the range may be months away on either side.
    const seen = from && to ? days.filter((d) => d !== null && d >= from && d <= to).map(String) : [];
    if (backwards) seen.reverse();
    const p = pen.current;
    const start = range.start ?? "";
    const same = p.from === start && p.days[0] === seen[0];
    // Picking the end before the start swaps them. The ink is already there, so it is not drawn again.
    const swapped = seen.length > 0 && seen.length === p.to && seen[0] === p.days[p.to - 1] && seen.at(-1) === p.days[0];
    pen.current = { from: start, days: seen, at: same || swapped ? Math.min(p.at, seen.length + 1) : 0, to: seen.length, rev: backwards };
    if (same && p.rev === backwards && p.at > seen.length) pen.current.days = p.days.slice(0, Math.ceil(p.at));
  }, [from, to, backwards, days, range.start]);

  const pick = (d: string) => {
    if (!range.start || range.end) set({ start: d, end: null });
    else set(d < range.start ? { start: d, end: range.start } : { start: range.start, end: d });
  };
  const turn = (n: number) => {
    const d = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1));
    setPage(key(d).slice(0, 7));
  };
  // The day may be in a month that is only now being drawn.
  const goTo = useRef("");
  useLayoutEffect(() => {
    if (goTo.current) cells.current.get(goTo.current)?.focus();
    goTo.current = "";
  });
  const keys = (e: KeyboardEvent, d: string) => {
    const on = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const step = { ArrowRight: on, ArrowLeft: -on, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = shift(d, step);
    if (!next.startsWith(page)) turn(Math.sign(step));
    setCursor(next);
    setOver(next);
    goTo.current = next;
  };
  const say = (d: string) => day(d).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", calendar: "gregory", timeZone: "UTC" });
  const stop = (cursor?.startsWith(page) && cursor) || (range.start?.startsWith(page) && range.start) || `${page}-01`;

  return (
    <div ref={root} role="group" aria-label={label} className={`fg-high ${className ?? ""}`}>
      <style href="fg-high" precedence="fidget">{css}</style>
      <header>
        <strong aria-live="polite">{first.toLocaleDateString(locale, { month: "long", year: "numeric", calendar: "gregory", timeZone: "UTC" })}</strong>
        <button type="button" aria-label="Previous month" onClick={() => turn(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 5l-5 5 5 5" /></svg></button>
        <button type="button" aria-label="Next month" onClick={() => turn(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg></button>
      </header>
      <div className="fg-high-days" onPointerLeave={() => setOver(null)}>
        <canvas ref={canvas} aria-hidden="true" style={{ color: ink }} />
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden="true">{new Date(Date.UTC(2024, 0, i + 1)).toLocaleDateString(locale, { weekday: "narrow", timeZone: "UTC" })}</span>
        ))}
        {days.map((d, i) =>
          d ? (
            <button
              key={d}
              ref={(el) => {
                if (el) cells.current.set(d, el);
                else cells.current.delete(d);
              }}
              type="button"
              tabIndex={d === stop ? 0 : -1}
              aria-label={say(d)}
              aria-pressed={!!(from && to && d >= from && d <= to && (range.end || d === range.start))}
              onClick={() => pick(d)}
              onKeyDown={(e) => keys(e, d)}
              onPointerEnter={(e) => e.pointerType !== "touch" && setOver(d)}
            >
              {+d.slice(8)}
            </button>
          ) : (
            <i key={`x${i}`} />
          ),
        )}
      </div>
    </div>
  );
}

/** A chisel tip on paper: slanted ends, wet edges, streaks along the stroke, and a dark pool at either stop. */
function stroke(g: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number, seed: number, ink: string) {
  const slant = h * 0.2;
  const n = Math.max(2, Math.ceil((x1 - x0) / 7));
  const lean = wobble(seed) * 2.4;
  const edge = (side: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [x0 + (x1 - x0) * t - side * slant, y + side * (h / 2 + wobble(seed + i * 3.1 + side) * 1.3) + lean * (t - 0.5)];
    });
  const shape = new Path2D();
  const outline = [...edge(-1), ...edge(1).reverse()];
  outline.forEach(([x, yy], i) => (i ? shape.lineTo(x, yy) : shape.moveTo(x, yy)));
  shape.closePath();
  g.save();
  g.clip(shape);
  g.fillStyle = ink;
  g.globalAlpha = 0.8;
  g.fillRect(x0 - 20, y - h, x1 - x0 + 40, h * 2);
  // Streaks from the felt.
  for (let k = 0; k < 11; k++) {
    g.globalAlpha = 0.05 + Math.abs(wobble(seed + k * 7.7)) * 0.16;
    g.fillStyle = k % 3 ? ink : "#fff";
    g.fillRect(x0 - 20, y - h / 2 + (h * k) / 11 + wobble(seed + k), x1 - x0 + 40, 1 + Math.abs(wobble(k + seed)) * 1.4);
  }
  g.globalCompositeOperation = "multiply";
  for (const [x, dir] of [[x0, 1], [x1, -1]] as const) {
    const pool = g.createLinearGradient(x - dir * slant, 0, x + dir * 11, 0);
    pool.addColorStop(0, ink);
    pool.addColorStop(1, `rgb(from ${ink} r g b / 0)`);
    g.globalAlpha = 0.55;
    g.fillStyle = pool;
    g.fillRect(x0 - 20, y - h, x1 - x0 + 40, h * 2);
  }
  g.globalAlpha = 0.5;
  g.strokeStyle = ink;
  g.lineWidth = 2.4;
  g.stroke(shape);
  g.restore();
}

const css = `
.fg-high{box-sizing:border-box;width:352px;max-width:100%;padding:20px 20px 18px;border-radius:16px;background:#fff;color:#17191d;box-shadow:0 0 0 .5px #1d222b26,0 1px 2px #1d222b14,0 24px 48px -28px #1d222b59}
.fg-high header{display:flex;align-items:center;gap:2px;padding:0 0 10px 8px}
.fg-high header strong{flex:1;font-size:17px;font-weight:620;letter-spacing:-.01em}
.fg-high header button{appearance:none;display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:10px;background:none;color:inherit;cursor:pointer}
.fg-high header svg{width:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.fg-high header svg:dir(rtl){scale:-1 1}
.fg-high-days{position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px}
.fg-high-days canvas{position:absolute;inset:0 -10px;z-index:1;width:calc(100% + 20px);height:100%;pointer-events:none;mix-blend-mode:multiply}
.fg-high-days span{padding:4px 0 8px;text-align:center;font-size:13px;color:#61666f}
.fg-high-days button{appearance:none;height:40px;padding:0;border:0;background:none;color:inherit;font-family:inherit;font-size:15px;font-weight:480;font-variant-numeric:tabular-nums;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-high button:focus-visible{outline:2px solid #17191d;outline-offset:-3px;border-radius:9px}
@media (hover:hover){.fg-high header button:hover{background:#17191d0d}}
/* With the colours of the system the ink would be as dark as the dates under it. */
@media (forced-colors:active){.fg-high-days canvas{forced-color-adjust:none}}
`;
