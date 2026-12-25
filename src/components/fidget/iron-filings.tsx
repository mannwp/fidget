"use client";
import { useEffect, useId, useRef } from "react";
import { calm, clamp, fit, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";

export interface IronFilingsProps {
  /** Accessible name for the group. */
  label: string;
  /** 2 to 5 short options. */
  options: { value: string; label: string }[];
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled. Default: the first option. */
  defaultValue?: string;
  /** Called with the next value. */
  onChange?: (value: string) => void;
  /** Form field name. */
  name?: string;
  /** Filings per 100 square pixels. Default 2.6. */
  density?: number;
  className?: string;
}

type Filing = { hx: number; hy: number; x: number; y: number; a: number; s: number; j: number };

/** A segmented control with a bar magnet under the selection. The filings trace its field. */
export function IronFilings({ label, options, value, defaultValue, onChange, name, density = 2.6, className }: IronFilingsProps) {
  const first = defaultValue ?? options[0]?.value ?? "";
  const [now, set] = useValue(value, first, onChange);
  const at = options.findIndex((o) => o.value === now);
  const words = options.map((o) => o.label).join();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const magnet = useRef<HTMLSpanElement>(null);
  const cells = useRef<(HTMLLabelElement | null)[]>([]);
  const dust = useRef<Filing[]>([]);
  const area = useRef({ w: 0, h: 0 });
  const x = useRef<Spring>({ x: 0, v: 0 });
  const half = useRef(40);
  const placed = useRef(false);

  const wake = useLoop(
    root,
    (dt) => {
      const cell = cells.current[at];
      if (!cell) return false;
      const goal = cell.offsetLeft + cell.offsetWidth / 2;
      if (!placed.current) x.current.x = goal;
      const rate = placed.current && !calm() ? dt : 10;
      let moving = spring(x.current, goal, 130, 15, dt, 0.05);
      half.current += (cell.offsetWidth / 2 - half.current) * clamp(rate * 12, 0, 1);
      if (Math.abs(cell.offsetWidth / 2 - half.current) > 0.1) moving = true;
      const { h } = area.current;
      const my = h / 2;
      const [ax, bx] = [x.current.x - half.current + 6, x.current.x + half.current - 6];
      for (const f of dust.current) {
        const [d1x, d1y, d2x, d2y] = [f.x - ax, f.y - my, f.x - bx, f.y - my];
        const r1 = d1x * d1x + d1y * d1y + 120;
        const r2 = d2x * d2x + d2y * d2y + 120;
        const gx = d2x / r2 - d1x / r1;
        const gy = d2y / r2 - d1y / r1;
        const pull = clamp(Math.hypot(gx, gy) * 34, 0, 1);
        // Friction: a filing only turns while the field is strong enough, so the magnet leaves a trail.
        const grab = clamp((pull - 0.1) * 26, 0, 22);
        if (grab > 0) {
          let turn = Math.atan2(gy, gx) + f.j * (1 - pull) * 0.6 - f.a;
          turn -= Math.PI * Math.round(turn / Math.PI);
          const step = turn * clamp(grab * rate, 0, 1);
          f.a += step;
          if (Math.abs(step) > 0.002) moving = true;
        }
        const near = r1 < r2 ? [d1x, d1y, r1] : [d2x, d2y, r2];
        const k = clamp(2600 / near[2], 0, 1) * 0.32;
        const tx = f.hx - near[0] * k;
        const ty = f.hy - near[1] * k;
        f.x += (tx - f.x) * clamp(rate * 7, 0, 1);
        f.y += (ty - f.y) * clamp(rate * 7, 0, 1);
        f.s += (pull - f.s) * clamp(rate * 9, 0, 1);
        if (Math.abs(tx - f.x) > 0.15) moving = true;
      }
      placed.current = true;
      return moving;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      const m = magnet.current;
      if (m) {
        m.style.width = `${(half.current * 2).toFixed(1)}px`;
        m.style.transform = `translate(${(x.current.x - half.current).toFixed(1)}px,-50%) rotate(${clamp(x.current.v * 0.006, -7, 7).toFixed(2)}deg)`;
        m.style.visibility = at < 0 ? "hidden" : "visible";
      }
      g.clearRect(0, 0, w, h);
      g.lineCap = "round";
      g.strokeStyle = getComputedStyle(g.canvas).color;
      for (let band = 0; band < 4; band++) {
        g.beginPath();
        for (const f of dust.current) {
          if (Math.min(3, (f.s * 4) | 0) !== band) continue;
          const l = 1.7 + f.s * 5.4;
          const [dx, dy] = [Math.cos(f.a) * l, Math.sin(f.a) * l];
          g.moveTo(f.x - dx, f.y - dy);
          g.lineTo(f.x + dx, f.y + dy);
        }
        g.globalAlpha = [0.2, 0.36, 0.6, 0.85][band];
        g.lineWidth = [0.7, 0.8, 1, 1.15][band];
        g.stroke();
      }
      // Fade towards the edges.
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-in";
      g.translate(w / 2, h / 2);
      g.scale(w / 2, h / 2);
      const fade = g.createRadialGradient(0, 0, 0.45, 0, 0, 1);
      fade.addColorStop(0, "#000");
      fade.addColorStop(1, "#0000");
      g.fillStyle = fade;
      g.fillRect(-1, -1, 2, 2);
      g.globalCompositeOperation = "source-over";
    },
  );
  useEffect(() => {
    // Kept here, because the observer can still call once after React has cleared the ref.
    const box = root.current!;
    const lay = () => {
      const { clientWidth: w, clientHeight: h } = box;
      area.current = { w, h };
      const quiet = cells.current.flatMap((el) => {
        const t = el?.querySelector("span");
        return el && t ? [[el.offsetLeft + el.offsetWidth / 2, t.offsetWidth / 2 + 7]] : [];
      });
      const gap = Math.sqrt(100 / density);
      const out: Filing[] = [];
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let yy = gap / 2; yy < h; yy += gap)
        for (let xx = gap / 2; xx < w; xx += gap) {
          const [hx, hy] = [xx + (rnd() - 0.5) * gap * 1.5, yy + (rnd() - 0.5) * gap * 1.5];
          if (Math.abs(hy - h / 2) < 15 && quiet.some(([q, r]) => Math.abs(hx - q) < r)) continue; // keep labels readable
          out.push({ hx, hy, x: hx, y: hy, a: rnd() * Math.PI, s: 0, j: rnd() - 0.5 });
        }
      dust.current = out;
      placed.current = false;
      wake();
    };
    lay();
    const ro = new ResizeObserver(() => (box.clientWidth !== area.current.w || box.clientHeight !== area.current.h) ? lay() : wake());
    ro.observe(box);
    for (const el of cells.current) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [density, words, wake]);

  useReset(root, () => value === undefined && set(first));

  return (
    <div ref={root} role="radiogroup" aria-label={label} className={`fg-iron ${className ?? ""}`}>
      <style href="fg-iron" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <span ref={magnet} className="fg-iron-magnet" aria-hidden="true" />
      {options.map((o, i) => (
        <label
          key={o.value}
          ref={(el) => {
            cells.current[i] = el;
          }}
        >
          <input type="radio" name={name ?? id} value={o.value} checked={i === at} onChange={() => set(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

const css = `
.fg-iron{position:relative;display:flex;align-items:center;justify-content:center;gap:6px;width:520px;max-width:100%;height:260px;color:#14161b}
.fg-iron canvas{position:absolute;inset:0;width:100%;height:100%}
.fg-iron-magnet{visibility:hidden;position:absolute;left:0;top:50%;height:44px;border-radius:99px;background:linear-gradient(#4a4d53,#1d1f23 34%,#131417 78%,#26282d);box-shadow:inset 0 1px 0 #ffffff59,inset 0 0 0 .5px #000,0 1px 2px #0005,0 10px 18px -8px #0008}
.fg-iron label{position:relative;min-width:0;padding:11px 24px;font-size:16px;font-weight:560;cursor:pointer;border-radius:8px}
.fg-iron label span{position:relative;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:color .18s}
.fg-iron input{appearance:none;position:absolute;inset:0;margin:0;cursor:pointer;border-radius:8px}
.fg-iron input:focus-visible{outline:3px solid currentColor;outline-offset:4px}
.fg-iron-magnet[style*=visible]~label:has(:checked) span{color:#fff}
@media (max-width:420px){.fg-iron label{padding:12px 16px;font-size:15px}}
@media (forced-colors:active){.fg-iron-magnet{outline:2px solid}}
`;
