"use client";
import { useEffect, useRef, useState } from "react";
import { calm, clamp, fit, tone, useLoop } from "@/lib/fidget";

export interface HarpPoint {
  label: string;
  value: number;
}
export interface HarpChartProps {
  /** At least two points, in order. */
  data: HarpPoint[];
  /** What the chart shows, for screen readers. */
  label: string;
  /** Formats values. Default: English number format, because the server cannot know the visitor's. */
  format?: (value: number) => string;
  /** Pixels between strings. Default 5. */
  spacing?: number;
  /** Lets the strings ring out when plucked. Default false. */
  sound?: boolean;
  /** Colour of the string you are touching. Default a warm red. */
  accent?: string;
  className?: string;
}

const [TOP, BOTTOM] = [56, 34];
const SCALE = [0, 2, 4, 7, 9];

/** An area chart strung like a harp. Run the pointer across and the values ring. */
export function HarpChart(props: HarpChartProps) {
  // Data is often still on its way, or has holes in it.
  const data = props.data.filter((d) => Number.isFinite(d.value));
  if (data.length > 1) return <Harp {...props} data={data} />;
  return (
    <div role="img" aria-label={props.label} className={`fg-harp ${props.className ?? ""}`}>
      <style href="fg-harp" precedence="fidget">{css}</style>
    </div>
  );
}

function Harp({ data, label, format = (v) => v.toLocaleString("en"), spacing = 5, sound = false, accent = "#e5391f", className }: HarpChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strings = useRef<{ a: number; t: number; dir: number }[]>([]);
  const last = useRef<number | null>(null);
  const [held, setAt] = useState<number | null>(null);
  const at = held === null ? null : Math.min(held, data.length - 1);
  const [size, setSize] = useState({ w: 520, h: 280 });
  const high = Math.max(...data.map((d) => d.value));
  const low = Math.min(0, ...data.map((d) => d.value));

  // Monotone cubic between points, so the crown of the strings never overshoots the data.
  const height = (u: number) => {
    const p = clamp(u, 0, 1) * (data.length - 1);
    const i = Math.min(data.length - 2, Math.floor(p));
    const y = data.map((d) => (d.value - low) / (high - low || 1));
    const slope = (k: number) => {
      if (k <= 0 || k >= y.length - 1) return 0;
      const [a, b] = [y[k] - y[k - 1], y[k + 1] - y[k]];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    const t = p - i;
    const [t2, t3] = [t * t, t * t * t];
    return y[i] * (2 * t3 - 3 * t2 + 1) + slope(i) * (t3 - 2 * t2 + t) + y[i + 1] * (3 * t2 - 2 * t3) + slope(i + 1) * (t3 - t2);
  };

  const wake = useLoop(
    root,
    (dt) => {
      let moving = false;
      for (const s of strings.current) {
        if (s.a < 0.04) continue;
        s.t += dt;
        s.a *= Math.exp(-dt * 2.1);
        moving = true;
      }
      return moving;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      const floor = h - BOTTOM;
      const n = strings.current.length;
      const ink = getComputedStyle(g.canvas).color;
      const here = at === null ? null : Math.round((at / (data.length - 1)) * (n - 1));
      for (let i = 0; i < n; i++) {
        const x = 1 + (i / (n - 1)) * (w - 2);
        const y = floor - height(i / (n - 1)) * (floor - TOP);
        const long = floor - y;
        const st = strings.current[i];
        const pitch = 26 + 2400 / (long + 26);
        const swing = st.a * Math.sin(st.t * pitch) * st.dir;
        const near = i === here ? 1 : 0;
        g.globalAlpha = near ? 1 : 0.62;
        g.strokeStyle = near ? accent : ink;
        g.lineWidth = near ? 1.5 : 0.8;
        g.beginPath();
        g.moveTo(x, y);
        // Fundamental plus a little second harmonic, which is what makes it look like a string and not a wave.
        const two = st.a * 0.34 * Math.sin(st.t * pitch * 2.02) * st.dir;
        g.bezierCurveTo(x + (swing + two) * 1.33, y + long * 0.33, x + (swing - two) * 1.33, y + long * 0.66, x, floor);
        g.stroke();
        if (st.a > 0.8) {
          // The blur a fast string leaves on the eye.
          g.globalAlpha = Math.min(0.13, st.a * 0.02);
          g.fillStyle = ink;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + st.a * 2, y + long / 2, x, floor);
          g.quadraticCurveTo(x - st.a * 2, y + long / 2, x, y);
          g.fill();
        }
        g.globalAlpha = 1;
        g.fillStyle = near ? accent : ink;
        g.beginPath();
        g.arc(x, y, near ? 3 : 1.15, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.9;
      g.fillStyle = ink;
      g.fillRect(0, floor, w, 1);
    },
  );

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(root.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const n = Math.max(8, Math.round(size.w / Math.max(1, spacing)));
    if (strings.current.length !== n) strings.current = Array.from({ length: n }, () => ({ a: 0, t: 0, dir: 1 }));
  }, [size, spacing]);

  const pluck = (i: number, force: number) => {
    const s = strings.current[i];
    if (!s || calm()) return;
    s.a = clamp(force, 1.2, 7);
    s.t = 0;
    s.dir = force < 0 ? -1 : 1;
    const long = height(i / (strings.current.length - 1));
    const note = Math.round((1 - long) * 14);
    if (sound && i % 3 === 0) tone(196 * 2 ** ((SCALE[note % 5] + 12 * Math.floor(note / 5)) / 12), 1.1, "triangle", 0.035);
  };
  const move = (e: React.PointerEvent) => {
    const b = canvas.current!.getBoundingClientRect();
    const u = clamp((e.clientX - b.left) / b.width, 0, 1);
    const x = u * (strings.current.length - 1);
    const was = last.current ?? x;
    const step = Math.sign(x - was);
    for (let i = step > 0 ? Math.ceil(was) : Math.floor(was); step && (step > 0 ? i <= x : i >= x); i += step) pluck(i, 2.2 + Math.abs(x - was) * 0.9);
    last.current = x;
    setAt(Math.round(u * (data.length - 1)));
    wake();
  };
  // As many labels as there is room for.
  const every = Math.ceil(data.length / Math.max(2, Math.floor(size.w / 48)));
  const point = at === null ? null : data[at];
  // Clear the tallest string under the number, not just the one being read.
  const crown = at === null ? 0 : Math.max(...[-34, -17, 0, 17, 34].map((d) => height(at / (data.length - 1) + d / size.w)));
  return (
    <div
      ref={root}
      className={`fg-harp ${className ?? ""}`}
      onPointerDown={move}
      onPointerMove={move}
      onPointerLeave={() => {
        last.current = null;
        // Someone reading by keyboard keeps their place.
        setAt((was) => (root.current?.contains(document.activeElement) ? was : null));
      }}
    >
      <style href="fg-harp" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" onTransitionEnd={wake} />
      <input
        type="range"
        aria-label={label}
        min={0}
        max={data.length - 1}
        value={at ?? data.length - 1}
        aria-valuetext={`${data[at ?? data.length - 1].label}: ${format(data[at ?? data.length - 1].value)}`}
        onChange={(e) => {
          const i = +e.target.value;
          setAt(i);
          pluck(Math.round((i / (data.length - 1)) * (strings.current.length - 1)), 5);
          wake();
        }}
        onFocus={() => setAt((was) => was ?? data.length - 1)}
        onBlur={() => setAt(null)}
      />
      <ol aria-hidden="true">
        {data.map((d, i) => (
          <li key={i} data-on={i === at || undefined} style={{ left: `${(i / (data.length - 1)) * 100}%`, translate: i ? (i < data.length - 1 ? "-50%" : "-100%") : undefined }}>{i % every ? "" : d.label}</li>
        ))}
      </ol>
      {point && at !== null && (
        <output aria-hidden="true" style={{ left: `clamp(38px,${(at / (data.length - 1)) * 100}%,calc(100% - 38px))`, top: size.h - BOTTOM - crown * (size.h - BOTTOM - TOP) }}>
          {format(point.value)}
        </output>
      )}
    </div>
  );
}

const css = `
.fg-harp{direction:ltr;position:relative;width:520px;max-width:100%;height:280px;touch-action:pan-y}
.fg-harp canvas{position:absolute;inset:0;width:100%;height:100%;transition:color .01s}
.fg-harp input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.fg-harp:has(input:focus-visible){outline:2px solid currentColor;outline-offset:8px;border-radius:4px}
.fg-harp ol{position:absolute;left:0;right:0;bottom:0;height:20px;margin:0;padding:0;list-style:none;font-size:14px;line-height:20px;pointer-events:none}
.fg-harp li{position:absolute;white-space:nowrap;opacity:.66}
.fg-harp li[data-on]{opacity:1;font-weight:620}
.fg-harp output{position:absolute;translate:-50% calc(-100% - 12px);font-size:22px;font-weight:620;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums;pointer-events:none;animation:fg-harp .16s}
@keyframes fg-harp{from{opacity:0}}
`;
