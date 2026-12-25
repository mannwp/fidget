"use client";
import { useRef, useState } from "react";
import { calm, clamp, fit, spring, useLoop, type Spring } from "@/lib/fidget";

export interface GaltonBin {
  label: string;
  /** How many fell in this group. */
  value: number;
}
export interface GaltonChartProps {
  /** Three to twelve groups, in order. */
  data: GaltonBin[];
  /** What is counted, for screen readers. */
  label: string;
  /** How many each bead stands for. Default: enough that the fullest group holds about sixty beads. It is raised when that group would need more than 120. */
  each?: number;
  /** Formats values. Default: English number format, because the server cannot know the visitor's. */
  format?: (value: number) => string;
  /** Colour of the group you are reading. Default a warm red. */
  accent?: string;
  className?: string;
}

interface Bead {
  bin: number;
  /** When it is let go, in seconds. */
  at: number;
  /** Which way it goes at each row of pins: 0 left, 1 right. */
  way: number[];
  /** Its place in the pile. */
  row: number;
  col: number;
  jig: number;
}
/** Balls lie in the dips between the ones below, so every other row holds one fewer. */
const seat = (k: number, across: number) => {
  const pair = Math.floor(k / (across * 2 - 1));
  const rest = k - pair * (across * 2 - 1);
  return rest < across ? { row: pair * 2, col: rest } : { row: pair * 2 + 1, col: rest - across + 0.5 };
};
const HOP = 0.1;
const [TOP, PINS, FOOT, SIDE] = [34, 0.42, 32, 14];

/** A histogram that is poured. Beads bounce down through pins and pile up into your data. */
export function GaltonChart({ data, label, each, format = (v) => v.toLocaleString("en"), accent = "#e5391f", className }: GaltonChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLOListElement>(null);
  const time = useRef(0);
  const made = useRef<{ key: string; beads: Bead[]; across: number; tall: number; end: number }>({ key: "", beads: [], across: 1, tall: 1, end: 0 });
  const tall = useRef<Spring>({ x: NaN, v: 0 });
  // How far each group is coloured in, and how far the others are held back.
  const lit = useRef<number[]>([]);
  const hush = useRef(0);
  const [held, setAt] = useState<number | null>(null);
  const n = data.length;
  const at = held === null ? null : Math.min(held, n - 1);
  const high = Math.max(0, ...data.map((d) => d.value || 0));
  const unit = Math.max(each ?? high / 60, high / 120, 1e-9);

  const pour = () => {
    const key = `${unit}|${data.map((d) => d.value)}`;
    const across = n > 8 ? 4 : 5;
    if (made.current.key === key) return made.current;
    // The same data always falls the same way.
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const all = data.flatMap((d, bin) => Array.from({ length: Math.round(Math.max(0, d.value || 0) / unit) }, () => bin));
    const mix = <T,>(list: T[]) => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    };
    const full = data.map(() => 0);
    // Balls that are still wanted stay where they are, in the pile or in the air. Only the extra ones are poured.
    const old = made.current;
    const kept = new Map(old.across === across && old.beads[0]?.way.length === n - 1 ? old.beads.map((b) => [`${b.bin} ${b.row} ${b.col}`, b]) : []);
    let extra = 0;
    const beads = mix(all).map((bin) => {
      const spot = seat(full[bin]++, across);
      return kept.get(`${bin} ${spot.row} ${spot.col}`) ?? { bin, ...spot, at: time.current + (extra++ / Math.max(all.length, 1)) * 2.6 + rand() * 0.03, way: mix(Array.from({ length: n - 1 }, (_, r) => (r < bin ? 1 : 0))), jig: rand() - 0.5 };
    });
    made.current = { key, beads, across, tall: Math.max(1, seat(Math.max(0, ...full) - 1, across).row + 1), end: beads.reduce((last, b) => Math.max(last, b.at), 0) + n * HOP + 1 };
    return made.current;
  };

  useLoop(
    root,
    (dt) => {
      const { end, tall: rows } = pour();
      let moving = spring(tall.current, rows, 90, 19, dt, 0.01);
      const ease = (was: number, to: number) => {
        const x = calm() || Math.abs(to - was) < 0.01 ? to : was + (to - was) * (1 - Math.exp(-dt * 16));
        moving ||= x !== to;
        return x;
      };
      hush.current = ease(hush.current, at === null ? 0 : 1);
      for (let i = 0; i < n; i++) lit.current[i] = ease(lit.current[i] ?? 0, +(i === at));
      if (calm()) time.current = Math.max(time.current, end);
      if (time.current >= end) return moving;
      time.current += dt;
      return true;
    },
    () => {
      const { beads, across, tall: rowsNow } = pour();
      const f = fit(canvas.current);
      if (!f || !n) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      const bin = (w - SIDE * 2) / n;
      // As many names as there is room for, and always the one being read.
      g.font = getComputedStyle(names.current!).font;
      const every = Math.ceil((Math.max(...data.map((d) => g.measureText(d.label).width)) + 6) / bin);
      [...names.current!.children].forEach((li, i) => li.toggleAttribute("data-off", i !== at && (i % every > 0 || (at !== null && Math.abs(i - at) < every))));
      const floor = h - FOOT;
      const top = h * PINS;
      const rows = n - 1;
      const gap = (top - TOP - 8) / Math.max(rows, 1);
      const size = Math.min((bin - 5) / across, (floor - top - 16) / ((tall.current.x || rowsNow) * 0.87 + 0.13), 13);
      const r = size / 2;
      // Pins: row k has k+1 of them, half a step apart, which is what spreads the balls.
      const x = (row: number, rights: number) => w / 2 + (rights - row / 2) * bin;
      const rod = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
        for (const [dx, dy, width, color] of [[1.6, 2.4, wide + 0.6, "#4a3a2426"], [0, 0, wide, "#8a6b35"], [-wide * 0.16, -wide * 0.16, wide * 0.42, "#ecd49a"]] as const) {
          g.strokeStyle = color;
          g.lineWidth = width;
          g.beginPath();
          g.moveTo(x0 + dx, y0 + dy);
          g.lineTo(x1 + dx, y1 + dy);
          g.stroke();
        }
      };
      g.lineCap = "round";
      const mouth = Math.max(9, r * 2.1);
      for (const s of [-1, 1]) {
        rod(w / 2 + s * (mouth + 30), 9, w / 2 + s * mouth, TOP - 15, 3);
        rod(w / 2 + s * mouth, TOP - 15, w / 2 + s * mouth, TOP - 9, 3);
      }
      for (let i = 1; i < n; i++) rod(SIDE + i * bin, top + 8, SIDE + i * bin, floor, 1.6);
      const pin = sprite(2.6, "#a5803f");
      for (let k = 0; k < rows; k++)
        for (let j = 0; j <= k; j++) {
          g.fillStyle = "#4a3a242e";
          g.beginPath();
          g.ellipse(x(k, j) + 2, TOP + k * gap + 3, 3, 2.3, 0.7, 0, 7);
          g.fill();
          g.drawImage(pin, x(k, j) - 3.6, TOP + k * gap - 3.6, 7.2, 7.2);
        }
      rod(SIDE - 4, floor + 1.5, w - SIDE + 4, floor + 1.5, 3);

      const steel = sprite(r, "#969ba2");
      const red = sprite(r, accent);
      const t = time.current;
      for (const b of beads) {
        const age = t - b.at;
        if (age < 0) continue;
        const endX = SIDE + (b.bin + 0.5) * bin + (b.col - (across - 1) / 2) * size;
        const endY = floor - r - b.row * size * 0.87;
        let [px, py] = [endX, endY];
        const step = age / HOP;
        const k = Math.floor(step);
        if (k < rows) {
          const u = step - k;
          let rights = 0;
          for (let i = 0; i < k; i++) rights += b.way[i];
          const from = x(k, rights) + (k ? 0 : b.jig * 4);
          px = from + (x(k + 1, rights + b.way[k]) - from) * u;
          // A small hop off each pin, then the drop to the next.
          py = TOP - r - 2 + (k + u * u * 1.5 - u * 0.5) * gap;
        } else {
          const y0 = TOP - r - 2 + rows * gap;
          const fall = age - rows * HOP;
          const need = Math.sqrt((2 * Math.max(endY - y0, 1)) / 1900);
          const u = Math.min(1, fall / need);
          px = SIDE + (b.bin + 0.5) * bin + (endX - (SIDE + (b.bin + 0.5) * bin)) * u;
          py = y0 + (endY - y0) * u * u;
          // One short bounce on the pile.
          const after = (fall - need) / 0.13;
          if (after > 0 && after < 1) py -= 4 * after * (1 - after) * 5;
        }
        const warm = lit.current[b.bin] ?? 0;
        const solid = 1 - 0.58 * hush.current * (1 - warm);
        g.globalAlpha = solid;
        if (k < rows || py < endY) {
          // In the air it is away from the board, so its shadow falls further off.
          g.fillStyle = "#4a3a2420";
          g.beginPath();
          g.arc(px + r * 0.7, py + r, r * 0.95, 0, 7);
          g.fill();
        }
        const ball = (c: HTMLCanvasElement) => g.drawImage(c, px - r - 1, py - r - 1, size + 2, size + 2);
        if (warm < 1) ball(steel);
        if (warm > 0) {
          g.globalAlpha = solid * warm;
          ball(red);
        }
      }
      g.globalAlpha = 1;
    },
  );

  const aim = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    setAt(clamp(Math.floor(((e.clientX - b.left - SIDE) / (b.width - SIDE * 2)) * n), 0, n - 1));
  };
  const read = data[at ?? 0];
  const total = data.reduce((sum, d) => sum + (d.value || 0), 0);
  // The same box while the data is on its way, so that the loop has it to watch and the page does not jump.
  if (!read) return <div ref={root} role="img" aria-label={label} className={`fg-galton ${className ?? ""}`}><style href="fg-galton" precedence="fidget">{css}</style></div>;
  return (
    <div ref={root} className={`fg-galton ${className ?? ""}`} onPointerDown={aim} onPointerMove={aim} onPointerLeave={() => setAt((was) => (root.current?.contains(document.activeElement) ? was : null))}>
      <style href="fg-galton" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <input type="range" aria-label={label} min={0} max={n - 1} value={at ?? 0} aria-valuetext={`${read.label}: ${format(read.value)}`} onChange={(e) => setAt(+e.target.value)} onFocus={() => setAt((was) => was ?? 0)} onBlur={() => setAt(null)} />
      <ol ref={names} aria-hidden="true">{data.map((d, i) => <li key={i} data-on={i === at || undefined}>{d.label}</li>)}</ol>
      <output aria-hidden="true"><b>{format(at === null ? total : read.value)}</b>{at === null ? "in all" : `${Math.round((read.value / (total || 1)) * 100)}%`}</output>
    </div>
  );
}

const sprites = new Map<string, HTMLCanvasElement>();
/** One bead, drawn once for each size and colour. */
function sprite(r: number, color: string) {
  // Close sizes share one, or a pile that is changing size would draw a new one each frame.
  r = Math.ceil(r * 2) / 2;
  const key = `${r}${color}`;
  let c = sprites.get(key);
  if (c) return c;
  if (sprites.size > 40) sprites.clear();
  c = document.createElement("canvas");
  const s = 3;
  c.width = c.height = Math.ceil((r * 2 + 2) * s);
  const g = c.getContext("2d")!;
  g.scale(s, s);
  g.translate(r + 1, r + 1);
  // A polished ball shows the room: sky above, a dark band at the horizon, and light coming back up off the board.
  g.beginPath();
  g.arc(0, 0, Math.max(r - 0.2, 0.5), 0, 7);
  g.clip();
  const mix = (to: string, by: number) => `color-mix(in oklab,${color},${to} ${by}%)`;
  const room = g.createLinearGradient(-r * 0.35, -r, r * 0.35, r);
  room.addColorStop(0, mix("#fff", 62));
  room.addColorStop(0.36, mix("#fff", 26));
  room.addColorStop(0.55, mix("#14100c", 38));
  room.addColorStop(0.72, mix("#14100c", 12));
  room.addColorStop(1, mix("#fff", 22));
  g.fillStyle = room;
  g.fillRect(-r, -r, r * 2, r * 2);
  const edge = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r);
  edge.addColorStop(0, "#14100c00");
  edge.addColorStop(1, "#14100c59");
  g.fillStyle = edge;
  g.fillRect(-r, -r, r * 2, r * 2);
  const spot = g.createRadialGradient(-r * 0.34, -r * 0.42, 0, -r * 0.34, -r * 0.42, r * 0.42);
  spot.addColorStop(0, "#fff");
  spot.addColorStop(0.35, "#ffffffb0");
  spot.addColorStop(1, "#fff0");
  g.fillStyle = spot;
  g.fillRect(-r, -r, r * 2, r * 2);
  sprites.set(key, c);
  return c;
}

const css = `
.fg-galton{direction:ltr;position:relative;width:500px;max-width:100%;height:350px;box-sizing:border-box;border-radius:10px;color:#2a241b;background:linear-gradient(#fdfbf5,#f3efe4);box-shadow:inset 0 0 0 1px #cbbd9d,inset 0 0 0 5px #fffdf8,inset 0 0 0 6px #ddd2ba,inset 0 8px 18px #6b55300f,0 1px 2px #4a3a2433,0 14px 26px -16px #4a3a2480;touch-action:pan-y}
.fg-galton canvas{position:absolute;inset:0;width:100%;height:100%}
.fg-galton input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.fg-galton:has(:focus-visible){outline:2px solid currentColor;outline-offset:4px}
.fg-galton ol{position:absolute;inset:auto 14px 8px;display:flex;height:20px;margin:0;padding:0;list-style:none;font-size:14px;line-height:20px;text-align:center;pointer-events:none}
.fg-galton li{flex:1 1 0;display:flex;justify-content:center;min-width:0;white-space:nowrap;opacity:.66;font-variant-numeric:tabular-nums}
.fg-galton li[data-on]{opacity:1;font-weight:620}
.fg-galton li[data-off]{visibility:hidden}
.fg-galton output{position:absolute;left:20px;top:20px;display:grid;gap:5px;font-size:14px;line-height:1;pointer-events:none;font-variant-numeric:tabular-nums}
.fg-galton b{font-size:26px;font-weight:620;letter-spacing:-.02em}
`;
