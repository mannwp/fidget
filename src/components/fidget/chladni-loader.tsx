"use client";
import { useEffect, useRef } from "react";
import { calm, clamp, fit, useLoop } from "@/lib/fidget";

export interface ChladniLoaderProps {
  /** Announced to screen readers. Default "Loading". */
  label?: string;
  /** Side of the plate in pixels. Default 180. */
  size?: number;
  /** Seconds each note is held. Default 2.4. */
  hold?: number;
  /** Grains of sand. Default 4200. */
  grains?: number;
  className?: string;
}

// Pairs of standing waves on a square plate and how they combine, roughly in rising pitch.
const MODES = [[2, 4, 1], [1, 5, 1], [3, 5, -1], [2, 6, 1], [4, 6, 1], [3, 7, 1], [2, 8, -1], [5, 7, 1]] as const;

/** A loading indicator made of sand on a vibrating plate. Every new note shakes it into another Chladni figure. */
export function ChladniLoader({ label = "Loading", size = 180, hold: held = 2.4, grains = 4200, className }: ChladniLoaderProps) {
  const hold = held > 0 ? held : 2.4;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sand = useRef<Float32Array>(new Float32Array());
  const clock = useRef(0);

  const wave = (x: number, y: number, n: number, m: number, sign: number) =>
    Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) + sign * Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);

  const settle = (dt: number, mode: number, energy: number) => {
    const [n, m, sign] = MODES[mode % MODES.length];
    const s = sand.current;
    const e = 0.004;
    for (let i = 0; i < s.length; i += 2) {
      const [x, y] = [s[i], s[i + 1]];
      const f = wave(x, y, n, m, sign);
      const gx = (wave(x + e, y, n, m, sign) - f) / e;
      const gy = (wave(x, y + e, n, m, sign) - f) / e;
      const steep = gx * gx + gy * gy + 6;
      // Each grain has its own idea of still enough, which gives the lines their thickness.
      const still = ((((i * 2654435761) >>> 0) % 1000) / 1000 - 0.5) * 0.42;
      // Grains bounce in proportion to how hard the plate moves under them, and drift towards where it does not.
      const shake = Math.min(1, Math.abs(f - still)) * energy;
      const pull = -((f - still) / steep) * clamp(dt * 5.2, 0, 1);
      s[i] = clamp(x + gx * pull + (Math.random() - 0.5) * shake * dt * 1.5, 0.004, 0.996);
      s[i + 1] = clamp(y + gy * pull + (Math.random() - 0.5) * shake * dt * 1.5, 0.004, 0.996);
    }
  };

  const wake = useLoop(
    root,
    (dt) => {
      if (calm()) return false;
      const was = clock.current;
      clock.current += dt;
      const since = clock.current % hold;
      // Half rate is plenty for sand.
      if (Math.floor(was * 60) !== Math.floor(clock.current * 60)) settle(1 / 60, Math.floor(clock.current / hold), 1 + 3.4 * Math.exp(-since * 5));
      return true;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      g.fillStyle = getComputedStyle(g.canvas).color;
      const m = Math.min(9, w / 20);
      const p = sand.current;
      const jump = calm() ? 0 : Math.exp(-(clock.current % hold) * 6) * 1.5;
      for (let i = 0; i < p.length; i += 2) {
        const r = i % 6 ? 0.62 : 0.95;
        g.globalAlpha = i % 10 ? 0.86 : 0.45;
        g.fillRect(m + p[i] * (w - 2 * m), m + p[i + 1] * (h - 2 * m) - (jump && (i % 14) / 14) * jump, r, r);
      }
    },
  );
  useEffect(() => {
    sand.current = Float32Array.from({ length: grains * 2 }, Math.random);
    // Start from a figure that has already half formed, not from noise.
    for (let i = 0; i < (calm() ? 40 : 26); i++) settle(calm() ? 1 / 15 : 1 / 60, 0, 1);
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grains, wake]);

  return (
    <div ref={root} role="status" className={`fg-chladni ${className ?? ""}`} style={{ width: size, height: size }}>
      <style href="fg-chladni" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

const css = `
.fg-chladni{position:relative;border-radius:5px;background:linear-gradient(140deg,#24262a,#141518 42%,#1c1e21 58%,#101113);box-shadow:inset 0 1px 0 #ffffff29,inset 0 0 0 1px #ffffff0d,0 2px 0 #050506,0 26px 40px -22px #000;color:#f4ead6}
.fg-chladni canvas{display:block;width:100%;height:100%}
.fg-chladni span{position:absolute;clip-path:inset(50%);white-space:nowrap}
`;
