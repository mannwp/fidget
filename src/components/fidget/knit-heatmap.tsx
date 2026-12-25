"use client";
import { useRef, useState } from "react";
import { clamp, fit, spring, useLoop, type Spring } from "@/lib/fidget";

export interface KnitHeatmapProps {
  /** What is counted, for screen readers. */
  label: string;
  /** The first day, as "2026-01-05". */
  start: string;
  /** One number a day from the first day on. */
  values: number[];
  /** Yarn from none to most, as "#rrggbb". Two or more. Default cream to dark red. */
  yarn?: string[];
  /** Says a day's number. Default: the number itself. */
  format?: (value: number) => string;
  className?: string;
}

const DAY = 864e5;
const TOP = 26;
/** Room for the shadow and for wool that is pushed out, on each side. */
const PAD = 8;

/** The size of one stitch, and of the plain border knitted round the days. */
const gauge = (w: number, h: number, weeks: number) => [(w - PAD * 2) / (weeks * 2 + 2), (h - TOP - PAD * 2) / 16];

/** Daily activity as a strip of knitting. Every day is four stitches, and the wool gives where you touch it. */
export function KnitHeatmap({ label, start, values, yarn = ["#e9e2d3", "#efc3a0", "#e08963", "#c04a38", "#7d2230"], format = String, className }: KnitHeatmapProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [held, setAt] = useState<number | null>(null);
  const at = held === null ? null : Math.min(held, values.length - 1);
  const pull = useRef<Spring>({ x: 0, v: 0 });
  // The cloth as it lies untouched, so that only the stitches near the pointer are drawn while it moves.
  const flat = useRef<{ key: string; cloth: HTMLCanvasElement } | null>(null);
  const spot = useRef<[Spring, Spring]>([{ x: NaN, v: 0 }, { x: 0, v: 0 }]);
  const first = Date.parse(`${start.slice(0, 10)}T00:00Z`);
  // Weeks start on Monday, and the first one may be cut short.
  const lead = (new Date(first).getUTCDay() + 6) % 7 || 0;
  const weeks = Math.max(1, Math.ceil((values.length + lead) / 7));
  const high = Math.max(...values.map((v) => v || 0), 1);
  const shade = (v: number) => (v > 0 ? clamp(Math.ceil((v / high) * (yarn.length - 1)), 1, yarn.length - 1) : 0);
  const day = (i: number, options: Intl.DateTimeFormatOptions) => new Date(first + i * DAY).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

  useLoop(
    root,
    (dt) => {
      const [x, y] = spot.current;
      let moving = spring(pull.current, at === null ? 0 : 1, 210, 15, dt);
      if (at !== null) {
        const [tx, ty] = [Math.floor((at + lead) / 7) + 0.5, ((at + lead) % 7) + 0.5];
        if (Number.isNaN(x.x) || pull.current.x < 0.02) [x.x, y.x, x.v, y.v] = [tx, ty, 0, 0];
        moving = spring(x, tx, 260, 24, dt) || moving;
        moving = spring(y, ty, 260, 24, dt) || moving;
      }
      return moving;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      const [sw, sh] = gauge(w, h, weeks);
      const [cw, ch] = [sw * 2, sh * 2];
      const [mx, my] = [PAD + sw + spot.current[0].x * cw, TOP + PAD + sh + spot.current[1].x * ch];
      const reach = Math.max(cw, ch) * 2.4;
      const wool = yarn.map((c) => [0, 1, 2].map((lot) => stitch(sw, sh, c, lot)));
      const held: (() => void)[] = [];
      // Bottom row last, because each stitch comes out through the one below it.
      const knit = (g: CanvasRenderingContext2D, pull: number, r0: number, r1: number, c0: number, c1: number) => {
        for (let r = Math.max(-1, r0); r < Math.min(15, r1); r++)
          for (let c = Math.max(-1, c0); c <= Math.min(weeks * 2, c1); c++) {
            const inside = r >= 0 && r < 14 && c >= 0 && c < weeks * 2;
            const i = inside ? (c >> 1) * 7 + (r >> 1) - lead : -1;
            let [x, y] = [PAD + (c + 1.5) * sw, TOP + PAD + (r + 1.5) * sh];
            const [dx, dy] = [x - mx, y - my];
            const d = Math.hypot(dx, dy) || 1;
            let grow = 1;
            if (pull && d < reach * 1.8) {
              // The wool is pushed up from behind: stitches on top grow and the ones around are drawn aside.
              const near = Math.exp(-((d / reach) ** 2) * 2.6) * pull;
              x += (dx / d) * near * Math.min(d, reach) * 0.3;
              y += (dy / d) * near * Math.min(d, reach) * 0.3;
              grow += near * 0.34;
            }
            // No two stitches made by hand are the same.
            const luck = Math.abs(Math.sin((r + 2) * 127.1 + (c + 2) * 311.7) * 43758.5) % 1;
            const s = wool[i >= 0 && i < values.length ? shade(values[i]) : 0][Math.floor(luck * 3)];
            x += (luck - 0.5) * sw * 0.07;
            const put = (by: number) => g.drawImage(s, x - (sw * 1.5 * by) / 2, y - (sh * 2.3 * by) / 2, sw * 1.5 * by, sh * 2.3 * by);
            // It passes from one day to the next as the spot under the wool moves, and sinks when that does.
            const away = Math.max(Math.abs((c >> 1) + 0.5 - spot.current[0].x), Math.abs((r >> 1) + 0.5 - spot.current[1].x));
            const up = i >= 0 ? clamp(pull, 0, 1.2) * clamp(1.15 - away, 0, 1) : 0;
            if (up > 0.02) held.push(() => put(grow + up * 0.2));
            else put(grow);
          }
      };
      const key = [w, h, g.canvas.width, yarn, values, lead].join("|");
      if (flat.current?.key !== key) {
        const cloth = Object.assign(document.createElement("canvas"), { width: g.canvas.width, height: g.canvas.height });
        const on = cloth.getContext("2d", { willReadFrequently: true })!;
        on.setTransform(g.getTransform());
        knit(on, 0, -1, 15, -1, weeks * 2);
        flat.current = { key, cloth };
      }
      g.globalCompositeOperation = "copy";
      g.drawImage(flat.current.cloth, 0, 0, w, h);
      g.globalCompositeOperation = "source-over";
      if (!pull.current.x) return;
      // Past this the wool lies as it did.
      const far = reach * 1.8;
      const [left, top] = [mx - far, my - far];
      g.save();
      g.beginPath();
      g.rect(left, top, far * 2, far * 2);
      g.clip();
      g.clearRect(left, top, far * 2, far * 2);
      const [c0, r0] = [Math.floor((left - PAD) / sw - 1.5), Math.floor((top - TOP - PAD) / sh - 1.5)];
      knit(g, pull.current.x, r0 - 2, r0 + Math.ceil((far * 2) / sh) + 4, c0 - 2, c0 + Math.ceil((far * 2) / sw) + 4);
      g.restore();
      // The day being read lies on top of the rest, with a shadow under it.
      if (!held.length) return;
      g.save();
      g.shadowColor = "#1a0f1499";
      g.shadowBlur = 9 * pull.current.x;
      g.shadowOffsetY = 3 * pull.current.x;
      for (const put of held) put();
      g.restore();
      for (const put of held) put();
    },
  );

  const aim = (e: React.PointerEvent) => {
    const b = canvas.current!.getBoundingClientRect();
    const [sw, sh] = gauge(b.width, b.height, weeks);
    const week = Math.floor((e.clientX - b.left - PAD - sw) / (sw * 2));
    const row = Math.floor((e.clientY - b.top - TOP - PAD - sh) / (sh * 2));
    const i = week * 7 + row - lead;
    setAt(row >= 0 && row < 7 && week >= 0 && week < weeks && i >= 0 && i < values.length ? i : null);
  };
  // The same box while the data is on its way, so that the loop has it to watch.
  if (!values.length) return <div ref={root} role="img" aria-label={label} className={`fg-knit ${className ?? ""}`}><style href="fg-knit" precedence="fidget">{css}</style></div>;
  const says = (i: number) => `${day(i, { weekday: "short", day: "numeric", month: "short" })}: ${format(values[i] || 0)}`;
  const last = values.length - 1;
  // A month is named over its first full week, when there is room for the name.
  const months: { week: number; name: string }[] = [];
  for (let k = lead ? 1 : 0; k < weeks; k++) {
    const i = k * 7 - lead;
    if (i > last || new Date(first + i * DAY).getUTCDate() > 7 || k > weeks - 2) continue;
    months.push({ week: k, name: day(i, { month: "short" }) });
  }
  return (
    <div ref={root} className={`fg-knit ${className ?? ""}`} onPointerDown={aim} onPointerMove={aim} onPointerLeave={() => setAt((was) => (root.current?.contains(document.activeElement) ? was : null))}>
      <style href="fg-knit" precedence="fidget">{css}</style>
      <div className="fg-knit-cloth">
        <canvas ref={canvas} aria-hidden="true" />
        <input type="range" aria-label={label} min={0} max={last} value={at ?? last} aria-valuetext={says(at ?? last)} onChange={(e) => setAt(+e.target.value)} onFocus={() => setAt((was) => was ?? last)} onBlur={() => setAt(null)} />
        {months.map((m) => <span key={m.week} aria-hidden="true" style={{ left: `calc(${PAD}px + (100% - ${PAD * 2}px) * ${(m.week * 2 + 1) / (weeks * 2 + 2)})` }}>{m.name}</span>)}
      </div>
      <p aria-hidden="true">{at === null ? label : says(at)}</p>
    </div>
  );
}

const spun = new Map<string, HTMLCanvasElement>();
/** One stitch: two leaning loops of plied yarn. Drawn once for each size, colour and dye lot, which differ by a shade. */
function stitch(sw: number, sh: number, color: string, lot: number) {
  const key = `${sw.toFixed(1)} ${sh.toFixed(1)} ${color} ${lot}`;
  const had = spun.get(key);
  if (had) return had;
  if (spun.size > 120) spun.clear();
  const c = document.createElement("canvas");
  const [w, h, s] = [sw * 1.5, sh * 2.3, 4];
  [c.width, c.height] = [Math.ceil(w * s), Math.ceil(h * s)];
  const g = c.getContext("2d")!;
  g.scale(s, s);
  g.translate(w / 2, h / 2);
  const tint = (by: number) => {
    const to = by + (lot - 1) * 4;
    return `color-mix(in oklab,${color},${to < 0 ? "#1a0f14" : "#fff"} ${Math.abs(to)}%)`;
  };
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    // From the foot in the middle, out and up to the shoulder.
    g.translate(sw * 0.25, 0);
    g.rotate(Math.atan2(sw * 0.36, sh * 1.25));
    const [a, b] = [sw * 0.275, sh * 0.8];
    const loop = () => {
      g.beginPath();
      g.ellipse(0, 0, a, b, 0, 0, 7);
    };
    g.shadowColor = "#20101460";
    g.shadowBlur = 1.6 * s;
    g.shadowOffsetY = 0.7 * s;
    loop();
    g.fillStyle = tint(-14);
    g.fill();
    g.shadowColor = "transparent";
    g.clip();
    const round = g.createLinearGradient(-a, 0, a, 0);
    round.addColorStop(0, tint(side < 0 ? 22 : -20));
    round.addColorStop(0.45, tint(side < 0 ? 8 : 16));
    round.addColorStop(1, tint(side < 0 ? -26 : -12));
    g.fillStyle = round;
    g.fillRect(-a, -b, a * 2, b * 2);
    // Plies twist round the yarn.
    g.lineWidth = Math.max(0.35, a * 0.2);
    for (let k = -4; k <= 4; k++) {
      g.strokeStyle = k & 1 ? tint(26) : tint(-24);
      g.globalAlpha = 0.42;
      g.beginPath();
      g.moveTo(-a, k * b * 0.27 + a * 0.8);
      g.quadraticCurveTo(0, k * b * 0.27 + a * 0.2, a, k * b * 0.27 - a * 0.8);
      g.stroke();
    }
    g.restore();
  }
  spun.set(key, c);
  return c;
}

const css = `
.fg-knit{direction:ltr;display:grid;gap:10px;width:560px;max-width:100%}
.fg-knit-cloth{position:relative;height:206px;touch-action:pan-y}
.fg-knit canvas{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 1px 1px #2a181c40) drop-shadow(0 8px 9px #2a181c2e)}
.fg-knit input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.fg-knit-cloth:has(:focus-visible){outline:2px solid currentColor;outline-offset:6px;border-radius:4px}
.fg-knit span{position:absolute;top:0;font-size:14px;line-height:20px;opacity:.7;pointer-events:none}
.fg-knit p{margin:0;padding-left:8px;font-size:16px;font-weight:560;line-height:22px;font-variant-numeric:tabular-nums}
`;
