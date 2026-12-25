"use client";
import { useId, useRef } from "react";
import { calm, clamp, fit, spring, useLoop, useValue, type Spring } from "@/lib/fidget";

export interface DandelionLikeProps {
  /** Accessible name, such as "Like this photo". */
  label: string;
  /** Controlled state. */
  liked?: boolean;
  /** Starting state when uncontrolled. Default false. */
  defaultLiked?: boolean;
  /** Called with the next state. */
  onChange?: (liked: boolean) => void;
  /** Likes from everyone else. Shown with yours added. Leave it out to show no number. */
  count?: number;
  disabled?: boolean;
  className?: string;
}

const MANY = 92;
const TURN = Math.PI * (3 - Math.sqrt(5));
/** Seeds spread evenly over a ball, so the head is round from any side. */
const SEEDS = Array.from({ length: MANY }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / MANY;
  const r = Math.sqrt(1 - y * y);
  const luck = (Math.sin(i * 91.7) * 43758.5) % 1;
  return { x: Math.cos(i * TURN) * r, y, z: Math.sin(i * TURN) * r, luck: Math.abs(luck) };
}).sort((a, b) => a.z - b.z);

/** A like button that is a dandelion clock. Press it and the seeds go. Take it back and they grow again. */
export function DandelionLike({ label, liked, defaultLiked = false, onChange, count, disabled, className }: DandelionLikeProps) {
  const [on, set] = useValue(liked, defaultLiked, onChange);
  const id = useId();
  const root = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Every seed keeps its own state, so a click changes where it goes next and never where it is.
  const head = useRef(SEEDS.map(() => ({ size: on ? 0 : 1, wait: 0 })));
  const air = useRef<{ s: (typeof SEEDS)[number]; age: number; size: number; lean: number }[]>([]);
  const lean = useRef<Spring>({ x: 0, v: 0 });
  const breeze = useRef(0);
  const was = useRef(on);

  const wake = useLoop(
    root,
    (dt) => {
      if (was.current !== on) {
        was.current = on;
        // The side facing the wind lets go first. Seeds that are still in the air stay there while new ones grow.
        head.current.forEach((h, i) => (h.wait = on ? (SEEDS[i].x + 1) * 0.24 + SEEDS[i].luck * 0.7 : h.size ? 0 : SEEDS[i].luck * 0.6));
        // The puff bends the stalk before it springs back. A bare stalk hardly notices it.
        if (on && !calm()) lean.current.v += 5.5 * (head.current.reduce((sum, h) => sum + h.size, 0) / MANY);
      }
      let moving = spring(lean.current, breeze.current, 60, 6, dt, 0.002);
      if (calm()) {
        for (const h of head.current) h.size = on ? 0 : 1;
        air.current = [];
        return moving;
      }
      head.current.forEach((h, i) => {
        if (h.size === (on ? 0 : 1)) return;
        moving = true;
        if (h.wait > 0) h.wait -= dt;
        else if (!on) h.size = Math.min(1, h.size + dt / 0.9);
        // Too young to fly, or too many up there already: it draws back in.
        else if (h.size < 0.35 || air.current.length > 260) h.size = Math.max(0, h.size - dt * 4);
        else {
          air.current.push({ s: SEEDS[i], age: 0, size: h.size, lean: lean.current.x });
          h.size = 0;
        }
      });
      for (const a of air.current) a.age += dt;
      air.current = air.current.filter((a) => a.age < 4);
      return moving || air.current.length > 0;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      const ink = getComputedStyle(g.canvas).color;
      const R = Math.min(w, h) * 0.235;
      const foot = [w * 0.34, h + 4];
      const cx = w * 0.34 + lean.current.x * 26;
      const cy = h * 0.4 + Math.abs(lean.current.x) * 5;
      // Light behind the head. Every hair scatters a little of it.
      const full = head.current.reduce((sum, h) => sum + h.size, 0) / MANY;
      if (full > 0) {
        const halo = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.75);
        halo.addColorStop(0, `color-mix(in srgb,${ink} 20%,transparent)`);
        halo.addColorStop(0.55, `color-mix(in srgb,${ink} 9%,transparent)`);
        halo.addColorStop(1, `color-mix(in srgb,${ink} 0%,transparent)`);
        g.globalAlpha = full;
        g.fillStyle = halo;
        g.fillRect(cx - R * 2, cy - R * 2, R * 4, R * 4);
        g.globalAlpha = 1;
      }
      // Stalk.
      g.lineCap = "round";
      for (const [width, color] of [[5, "#3f5a35"], [3.6, "#66824a"], [1.2, "#a9bd7e"]] as const) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(foot[0], foot[1]);
        g.quadraticCurveTo(foot[0] - 7, h * 0.68, cx, cy);
        g.stroke();
      }
      // Sepals, folded back.
      g.strokeStyle = "#6e8a50";
      g.lineWidth = 2;
      g.beginPath();
      for (const s of [-1, -0.55, 0.55, 1]) {
        g.moveTo(cx, cy + 4);
        g.quadraticCurveTo(cx + s * 9, cy + 5, cx + s * 11, cy + 14 - Math.abs(s) * 2);
      }
      g.stroke();
      const core = g.createRadialGradient(cx - 2, cy - 3, 0, cx, cy, 8);
      core.addColorStop(0, "#d9cfa6");
      core.addColorStop(1, "#8a7a4d");
      g.fillStyle = core;
      g.beginPath();
      g.arc(cx, cy, 6.5, 0, 7);
      g.fill();

      // The far side of the ball is dimmer than the near one.
      const dim = (z: number) => 0.2 + 0.75 * (z * 0.5 + 0.5) ** 1.4;
      SEEDS.forEach((s, i) => {
        const { size } = head.current[i];
        if (size) seed(g, cx + s.x * 6, cy + s.y * 6, s.x, s.y, R * size * (2 - size), dim(s.z), ink, s.z);
      });
      for (const { s, age, size, lean: from } of air.current) {
        const speed = 34 + ((s.luck * 7.3) % 1) * 96;
        const go = age * speed + age * age * 26;
        const x = w * 0.34 + from * 26 + s.x * 6 + go + s.x * R * 0.2 * Math.min(age * 3, 1);
        const y = h * 0.4 + Math.abs(from) * 5 + s.y * 6 - go * (((s.luck * 3.7) % 1) * 0.66 - 0.2) + Math.sin(age * (2.2 + s.luck * 2) + s.luck * 9) * 9 * Math.min(age, 1) + s.y * R * 0.3 * Math.min(age * 2, 1);
        // In the air a seed hangs under its hairs, so it swings upright.
        const up = 1 - Math.exp(-age * 2.4);
        const [dx, dy] = [s.x * (1 - up) + Math.sin(age * 3 + s.luck * 6) * 0.26 * up, s.y * (1 - up) - up];
        const alpha = dim(s.z) * clamp(1.25 - age / (2.1 + s.luck * 1.2), 0, 1) * clamp((w - x) / 40, 0, 1) * clamp((y - R * 0.95) / 34, 0, 1);
        // Some drift towards you and some away.
        if (alpha > 0.01) seed(g, x, y, dx, dy, R * size * (2 - size) * (1 + s.z * 0.34 * Math.min(age, 1.6)), alpha, ink, s.z);
      }
      g.globalAlpha = 1;
    },
  );

  const sway = (to: number) => () => {
    breeze.current = to;
    wake();
  };
  return (
    <button ref={root} type="button" aria-label={label} aria-describedby={count === undefined ? undefined : id} aria-pressed={on} disabled={disabled} className={`fg-dandy ${className ?? ""}`} onClick={() => set(!on)} onPointerEnter={(e) => e.pointerType === "mouse" && sway(0.22)()} onPointerLeave={sway(0)}>
      <style href="fg-dandy" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      {count !== undefined && <span id={id} aria-hidden="true">{(count + (on ? 1 : 0)).toLocaleString("en")}</span>}
    </button>
  );
}

/** A seed with its stalk and a crown of fine hairs, all in one path. */
function seed(g: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, long: number, alpha: number, ink: string, z: number) {
  const flat = Math.max(Math.hypot(dx, dy), 0.001);
  const [ux, uy] = [dx / flat, dy / flat];
  const [ex, ey] = [x + dx * long * 0.74, y + dy * long * 0.74];
  g.globalAlpha = alpha * 0.75;
  g.strokeStyle = ink;
  g.lineWidth = 0.55;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(ex, ey);
  // The crown is a shallow cup. Seen end on it is a full star, from the side a fan.
  const hair = long * 0.31;
  const tilt = clamp(Math.abs(z), 0.18, 1);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + x * 0.01;
    const [side, front] = [Math.cos(a) * hair, Math.sin(a) * hair * tilt + hair * 0.5 * flat];
    g.moveTo(ex, ey);
    g.lineTo(ex - uy * side + ux * front, ey + ux * side + uy * front);
  }
  g.stroke();
  g.globalAlpha = alpha;
  g.strokeStyle = "#9a7c4a";
  g.lineWidth = 1.7;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + dx * long * 0.1, y + dy * long * 0.1);
  g.stroke();
}

const css = `
.fg-dandy{appearance:none;position:relative;display:block;width:400px;max-width:100%;height:270px;padding:0;border:0;border-radius:24px;background:none;color:inherit;font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.fg-dandy canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mask-image:linear-gradient(#000 74%,#0000 99%)}
.fg-dandy span{position:absolute;left:calc(34% + 22px);bottom:62px;font-size:24px;font-weight:600;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}
.fg-dandy:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.fg-dandy:disabled{opacity:.45;cursor:not-allowed}
`;
