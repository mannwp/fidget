"use client";
import { useId, useRef } from "react";
import { clamp, fit, spring, useLoop, type Spring } from "@/lib/fidget";

export interface FrostProgressProps {
  /** Visible label. */
  label: string;
  /** 0 to 100. */
  value: number;
  /** Shows the percentage. Default true. */
  showValue?: boolean;
  /** Height of the glass in pixels. Default 52. */
  height?: number;
  className?: string;
}

type Twig = { x0: number; y0: number; x1: number; y1: number; born: number; wide: number; light: number };

/** Ice ferns: a stem that curves gently, with side branches at sixty degrees, and theirs at sixty again. */
function grow(w: number, h: number) {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out: Twig[] = [];
  const branch = (x: number, y: number, angle: number, length: number, born: number, level: number, bend: number) => {
    const step = 3.1 - level * 0.45;
    let side = rnd() < 0.5 ? 1 : -1;
    for (let gone = 0; gone < length; gone += step) {
      const left = 1 - gone / length;
      const [nx, ny] = [x + Math.cos(angle) * step, y + Math.sin(angle) * step];
      born += step * (level ? 0.34 : 0.62);
      out.push({ x0: x, y0: y, x1: nx, y1: ny, born, wide: [0.85, 0.6, 0.45][level] * (0.45 + left * 0.55), light: [0.95, 0.66, 0.44][level] * (0.55 + left * 0.45) });
      [x, y] = [nx, ny];
      angle += bend + (rnd() - 0.5) * 0.05;
      if (y < -3 || y > h + 3 || x > w + 8) return;
      if (level < 2 && gone > step) {
        side = -side;
        branch(x, y, angle + side * (Math.PI / 3) * (0.9 + rnd() * 0.2), length * left * (level ? 0.32 : 0.36) * (0.6 + rnd() * 0.6), born, level + 1, bend * 0.6);
      }
    }
  };
  for (let x = -6; x < w; x += 7 + rnd() * 8) {
    const top = rnd() < 0.5;
    branch(x, top ? 0 : h, (top ? 1 : -1) * (0.35 + rnd() * 0.75), 34 + rnd() * h * 1.1, Math.max(0, x), 0, (top ? -1 : 1) * (0.012 + rnd() * 0.04));
  }
  return out.sort((a, b) => a.born - b.born);
}

/** A progress bar that freezes over. Ice crystals branch along the glass as far as the work has got. */
export function FrostProgress({ label, value, showValue = true, height = 52, className }: FrostProgressProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ice = useRef({ twigs: [] as Twig[], drawn: 0, rubbed: false });
  const front = useRef<Spring>({ x: 0, v: 0 });
  const pct = clamp(value || 0, 0, 100);

  useLoop(
    root,
    (dt) => spring(front.current, pct / 100, 14, 8.5, dt, 0.0004),
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h, fresh } = f;
      if (fresh || !ice.current.twigs.length) ice.current = { twigs: grow(w, h), drawn: 0, rubbed: false };
      const it = ice.current;
      const reach = front.current.x * (w + 46);
      g.lineCap = "round";
      const line = (t: Twig, wide: number, alpha: number) => {
        g.globalAlpha = alpha;
        g.lineWidth = wide;
        g.beginPath();
        g.moveTo(t.x0, t.y0);
        g.lineTo(t.x1, t.y1);
        g.stroke();
      };
      // Crystals never move once they have formed, so a frame only adds the new ones or rubs out the melted ones.
      g.globalCompositeOperation = "destination-out";
      while (it.drawn && it.twigs[it.drawn - 1].born > reach + 2) {
        line(it.twigs[--it.drawn], 5, 1);
        it.rubbed = true;
      }
      // Rubbing out nicks the neighbours, so freezing again starts once from clean glass.
      if (it.rubbed && front.current.v >= 0) [it.drawn, it.rubbed] = [0, false];
      if (!it.drawn) g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
      g.strokeStyle = "#e6f3ff";
      for (; it.drawn < it.twigs.length && it.twigs[it.drawn].born <= reach; it.drawn++) {
        const t = it.twigs[it.drawn];
        line(t, t.wide + 3.5, t.light * 0.05);
        line(t, t.wide, t.light);
      }
      root.current?.style.setProperty("--front", `${(front.current.x * 100).toFixed(2)}%`);
    },
  );

  return (
    <div ref={root} className={`fg-frost ${className ?? ""}`}>
      <style href="fg-frost" precedence="fidget">{css}</style>
      <div className="fg-frost-text">
        <span id={id}>{label}</span>
        {showValue && <span aria-hidden="true">{Math.floor(pct)}%</span>}
      </div>
      <div role="progressbar" aria-labelledby={id} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(pct)} style={{ height }}>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
    </div>
  );
}

const css = `
.fg-frost{width:420px;max-width:100%}
.fg-frost-text{display:flex;justify-content:space-between;gap:16px;margin-bottom:12px;font-size:16px;font-weight:520}
.fg-frost-text span:last-child:not(:first-child){font-variant-numeric:tabular-nums}
.fg-frost [role=progressbar]{position:relative;overflow:hidden;border-radius:12px;background:linear-gradient(180deg,#1b2733,#111a24);box-shadow:inset 0 0 0 1px #ffffff1a,inset 0 1px 0 #ffffff24,0 1px 0 #ffffff0a}
.fg-frost [role=progressbar]::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#a9d3f240,#8fc3ea2e calc(var(--front,0%) - 70px),#8fc3ea00 calc(var(--front,0%) + 26px))}
.fg-frost [role=progressbar]::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(105deg,#fff0 30%,#ffffff14 38%,#fff0 47%)}
.fg-frost [role=progressbar]:dir(rtl){transform:scaleX(-1)}
.fg-frost canvas{position:absolute;inset:0;width:100%;height:100%}
`;
