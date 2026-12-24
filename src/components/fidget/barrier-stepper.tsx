"use client";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { clamp, fit, spring, useLoop, useValue, type Spring } from "@/lib/fidget";

export interface BarrierStepperProps {
  /** Accessible name, such as "Guests". */
  label: string;
  /** Controlled value. */
  value?: number;
  /** Starting value when uncontrolled. Default 1. */
  defaultValue?: number;
  /** Called with the next value. */
  onChange?: (value: number) => void;
  /** Default 0. */
  min?: number;
  /** Default 99. */
  max?: number;
  className?: string;
}

const PITCH = 4.5;
const SLOT = PITCH / 3;

/** A number stepper animated with a barrier grid: three numbers are sliced and interleaved, and a sliding line screen decides which one you see. */
export function BarrierStepper({ label, value, defaultValue = 1, onChange, min = 0, max = 99, className }: BarrierStepperProps) {
  const [raw, set] = useValue(value, defaultValue, onChange);
  const within = (n: number) => clamp(n || 0, min, max);
  const now = within(raw);
  const held = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const at = useRef<Spring>({ x: now, v: 0 });
  const timer = useRef(0);

  const wake = useLoop(
    root,
    (dt) => spring(at.current, now, 105, 13, dt, 0.0008),
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      const x = at.current.x;
      g.font = `600 ${h * 0.86}px ${getComputedStyle(g.canvas).fontFamily}`;
      g.textAlign = "center";
      g.direction = "ltr";
      g.textBaseline = "alphabetic";
      const m = g.measureText("0");
      const base = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      g.fillStyle = "#fff";
      // The screen travels one slot per unit, so the slits always sit over the slices of the current number.
      const slide = x * SLOT;
      for (let k = 0; k < 3; k++) {
        const near = Math.round((x - k) / 3) * 3 + k;
        if (near < min || near > max) continue;
        for (const lit of [false, true]) {
          const cut = new Path2D();
          for (let col = -2; col * PITCH < w + PITCH; col++) {
            const slice = col * PITCH + k * SLOT;
            if (!lit) {
              cut.rect(slice, 0, SLOT, h);
              continue;
            }
            for (const off of [-PITCH, 0, PITCH]) {
              const open = col * PITCH + off + (((slide % PITCH) + PITCH) % PITCH);
              const [a, b] = [Math.max(slice, open), Math.min(slice + SLOT, open + SLOT)];
              if (b > a) cut.rect(a, 0, b - a, h);
            }
          }
          g.save();
          g.clip(cut);
          g.globalAlpha = lit ? 1 : 0.085;
          g.fillText(String(near), w / 2, base, w - 12);
          g.restore();
        }
      }
    },
  );
  useEffect(() => {
    document.fonts?.ready.then(wake);
    return () => clearTimeout(timer.current);
  }, [wake]);

  useEffect(() => {
    if (now <= min || now >= max) clearTimeout(timer.current);
  }, [now, min, max]);

  const step = (by: number) => set((was) => within(within(was) + by));
  const hold = (by: number) => ({
    disabled: by < 0 ? now <= min : now >= max,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button) return;
      held.current = e.pointerType === "mouse";
      if (held.current) step(by);
      const again = (ms: number) => {
        timer.current = window.setTimeout(() => {
          held.current = true;
          step(by);
          again(Math.max(70, ms * 0.82));
        }, ms);
      };
      clearTimeout(timer.current);
      again(420);
    },
    onPointerUp: () => clearTimeout(timer.current),
    onPointerLeave: () => clearTimeout(timer.current),
    onPointerCancel: () => clearTimeout(timer.current),
    onClick: (e: React.MouseEvent) => (e.detail === 0 || !held.current) && step(by),
  });
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowUp: now + 1, ArrowRight: now + 1, ArrowDown: now - 1, ArrowLeft: now - 1, PageUp: now + 10, PageDown: now - 10, Home: min, End: max }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    set(within(to));
  };
  return (
    <div ref={root} className={`fg-barrier ${className ?? ""}`}>
      <style href="fg-barrier" precedence="fidget">{css}</style>
      <button type="button" tabIndex={-1} aria-label={`Fewer ${label}`} {...hold(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10h11" /></svg></button>
      <div role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={now} aria-valuemin={min} aria-valuemax={max} onKeyDown={keys}>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <button type="button" tabIndex={-1} aria-label={`More ${label}`} {...hold(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10h11M10 4.5v11" /></svg></button>
    </div>
  );
}

const css = `
.fg-barrier{display:inline-flex;align-items:center;gap:6px;padding:8px;border-radius:22px;background:#101113;color:#fff;box-shadow:0 1px 1px #0000001f,0 18px 36px -20px #000000a6}
.fg-barrier [role=spinbutton]{width:148px;height:104px;border-radius:15px;background:#050506;box-shadow:inset 0 1px 3px #000,inset 0 0 0 1px #ffffff0f;overflow:hidden}
.fg-barrier canvas{display:block;width:100%;height:100%}
.fg-barrier button{appearance:none;display:grid;place-items:center;width:48px;height:104px;border:0;border-radius:15px;background:none;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .15s,opacity .2s}
.fg-barrier button:active{background:#ffffff1f}
.fg-barrier button:disabled{opacity:.28;cursor:default}
.fg-barrier button svg{width:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}
.fg-barrier [role=spinbutton]:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (hover:hover){.fg-barrier button:not(:disabled,:active):hover{background:#ffffff12}}
`;
