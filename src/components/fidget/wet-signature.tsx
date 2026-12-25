"use client";
import { useRef, useState, type PointerEvent } from "react";
import { calm, clamp, fit, lerp, useLoop, useReset } from "@/lib/fidget";

export interface WetSignatureProps {
  /** Accessible name, and the words above the pad. */
  label: string;
  /** Called with a PNG data URL on a clear background after each stroke or letter, and with null when it is empty. */
  onChange?: (png: string | null) => void;
  /** Form field name. The PNG data URL is sent under it. */
  name?: string;
  /** Stops the form from being sent while the pad is empty. Default false. */
  required?: boolean;
  /** Words on the empty pad. Default "Sign, or type your name". */
  placeholder?: string;
  /** Colour of the ink once dry, as "#rrggbb". Default blue-black. */
  ink?: string;
  disabled?: boolean;
  className?: string;
}

// Places and widths are shares of the pad's width, so a signature keeps its shape when the pad changes size.
type Dot = { x: number; y: number; r: number; wet: number };
type Rgb = number[];
const [THIN, THICK, POOL] = [0.0019, 0.0066, 0.0112];
const TALL = 0.42;

/** Signature pad with a fountain pen. Slow strokes pool wider, and the ink shines until it dries. */
export function WetSignature({ label, onChange, name, required, placeholder = "Sign, or type your name", ink = "#23346b", disabled, className }: WetSignatureProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [png, setPng] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [drawn, setDrawn] = useState(false);
  const strokes = useRef<Dot[][]>([]);
  const pen = useRef<{ id: number; line: Dot[]; from: Dot; last: Dot; when: number; rest: number; drawn: boolean } | null>(null);
  // Dry strokes are drawn once into a second canvas.
  const dry = useRef<{ layer?: HTMLCanvasElement; done: number; ink?: string }>({ done: 0 });
  const tapped = useRef(false);
  const tint = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));

  const wake = useLoop(
    root,
    (dt) => {
      let moving = false;
      const p = pen.current;
      if (p?.drawn && !calm()) {
        p.rest += dt;
        const end = p.line.at(-1)!;
        // A nib that stands still keeps giving ink.
        if (p.rest > 0.05 && POOL - end.r > 0.0004) {
          end.r += (POOL - end.r) * (1 - Math.exp(-dt * 1.5));
          end.wet = 1;
        }
        moving = POOL - end.r > 0.0004;
      }
      for (const line of strokes.current.slice(dry.current.done))
        for (const d of line) {
          if (d.wet <= 0) continue;
          // Pools take longer.
          d.wet = calm() ? 0 : Math.max(0, d.wet - dt / (0.9 + d.r / THICK));
          moving = true;
        }
      return moving;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h, fresh } = f;
      const [c, d] = [g.canvas, dry.current];
      d.layer ??= document.createElement("canvas");
      if (fresh || !d.done || d.ink !== ink) {
        d.ink = ink;
        [d.layer.width, d.layer.height] = [c.width, c.height];
        d.done = 0;
      }
      const under = d.layer.getContext("2d")!;
      under.setTransform(c.width / w, 0, 0, c.width / w, 0, 0);
      for (let line; (line = strokes.current[d.done]) && line !== pen.current?.line && line.every((dot) => dot.wet <= 0); d.done++) paint(under, line, w, tint);
      g.clearRect(0, 0, w, h);
      g.drawImage(d.layer, 0, 0, w, h);
      for (const line of strokes.current.slice(d.done)) paint(g, line, w, tint);
    },
  );

  const tell = (to: string | null) => {
    setPng(to);
    if (to !== png) onChange?.(to);
  };
  const wipe = () => {
    strokes.current = [];
    pen.current = null;
    dry.current.done = 0;
    setDrawn(false);
    wake();
  };
  const clear = () => {
    wipe();
    setTyped("");
    tell(null);
  };
  useReset(root, clear);

  /** The signature as it looks when dry, on a clear background. */
  const print = (text = "") => {
    const c = Object.assign(document.createElement("canvas"), { width: 960, height: 960 * TALL });
    const g = c.getContext("2d")!;
    if (text) {
      const css = getComputedStyle(field.current!);
      g.font = `${css.fontStyle} ${css.fontWeight} 88px ${css.fontFamily}`;
      g.fillStyle = ink;
      g.fillText(text, 960 * 0.08, 960 * TALL * 0.7, 960 * 0.84);
    }
    for (const line of strokes.current) paint(g, line.map((d) => ({ ...d, wet: 0 })), 960, tint);
    return c.toDataURL("image/png");
  };

  const place = (e: { clientX: number; clientY: number }) => {
    const b = canvas.current!.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.width };
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || pen.current || e.button) return;
    const at = { ...place(e), r: lerp(THIN, THICK, 0.6), wet: 1 };
    // A tap on an empty pad may mean typing, so there the ink waits for a move.
    const more = strokes.current.length > 0;
    pen.current = { id: e.pointerId, line: [at], from: at, last: at, when: e.timeStamp, rest: 0, drawn: more };
    if (more) strokes.current.push(pen.current.line);
    // Pretend pointers cannot be captured.
    if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
    wake();
  };
  const move = (e: PointerEvent) => {
    const p = pen.current;
    if (!p || p.id !== e.pointerId) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of all.length ? all : [e.nativeEvent]) {
      const to = place(ev);
      const far = Math.hypot(to.x - p.last.x, to.y - p.last.y);
      if (far < 0.003) continue;
      if (!p.drawn) {
        p.drawn = true;
        strokes.current.push(p.line);
        field.current?.blur();
        setTyped("");
        setDrawn(true);
      }
      const speed = far / Math.max(0.001, (ev.timeStamp - p.when) / 1000);
      const aim = lerp(THICK, THIN, Math.sqrt(clamp(speed / 2.4, 0, 1)));
      // Ink cannot change width at once, so a pool tapers off behind the pen.
      const next = { ...to, r: lerp(p.last.r, aim, 1 - Math.exp(-far * 34)), wet: 1 };
      const mid = { x: (p.last.x + to.x) / 2, y: (p.last.y + to.y) / 2, r: (p.last.r + next.r) / 2, wet: 1 };
      const n = Math.ceil(Math.hypot(mid.x - p.from.x, mid.y - p.from.y) / 0.006);
      for (let i = 1; i <= n; i++) {
        const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
        p.line.push({ x: a * p.from.x + b * p.last.x + c * mid.x, y: a * p.from.y + b * p.last.y + c * mid.y, r: lerp(p.from.r, mid.r, t), wet: 1 });
      }
      [p.from, p.last, p.when, p.rest] = [mid, next, ev.timeStamp, 0];
    }
    wake();
  };
  const up = (e: PointerEvent) => {
    const p = pen.current;
    if (!p || p.id !== e.pointerId) return;
    pen.current = null;
    tapped.current = !p.drawn;
    if (!p.drawn) return;
    if (p.last !== p.from) p.line.push({ ...p.last, wet: 1 });
    tell(print());
    wake();
  };

  return (
    <div ref={root} className={`fg-sign ${className ?? ""}`} data-disabled={disabled || undefined}>
      <style href="fg-sign" precedence="fidget">{css}</style>
      <div className="fg-sign-top">
        <span aria-hidden="true">{label}</span>
        <button type="button" disabled={disabled || !png} onClick={() => { clear(); field.current?.focus({ preventScroll: true }); }}>Clear</button>
      </div>
      <div
        className="fg-sign-pad"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => tapped.current && field.current?.focus({ preventScroll: true })}
      >
        <input
          ref={field}
          type="text"
          aria-label={label}
          autoComplete="off"
          spellCheck={false}
          placeholder={drawn ? "" : placeholder}
          required={required && !png}
          disabled={disabled}
          value={typed}
          style={{ color: ink }}
          onChange={(e) => {
            const text = e.target.value;
            if (strokes.current.length) wipe();
            setTyped(text);
            tell(text.trim() ? print(text.trim()) : null);
          }}
        />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <span role="status">{png ? "Signed" : ""}</span>
      {name && <input type="hidden" name={name} value={png ?? ""} disabled={disabled} />}
    </div>
  );
}

const mix = (a: Rgb, b: Rgb, t: number) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join()})`;

/** One stroke: its body, the paler middle of dry ink, then the light on what is still wet. */
function paint(g: CanvasRenderingContext2D, line: Dot[], w: number, ink: Rgb) {
  const deep = ink.map((v) => v * 0.45);
  const pale = ink.map((v) => lerp(v, 255, 0.08));
  g.lineCap = "round";
  const pass = (wide: number, up: number, colour: (wet: number) => string | null) =>
    line.forEach((d, i) => {
      const from = line[i - 1] ?? d;
      const c = colour(d.wet);
      if (!c) return;
      const lift = up * d.r * w;
      g.strokeStyle = c;
      g.lineWidth = Math.max(0.5, (from.r + d.r) * w * wide);
      g.beginPath();
      g.moveTo(from.x * w - lift, from.y * w - lift);
      g.lineTo(d.x * w - lift, d.y * w - lift);
      g.stroke();
    });
  pass(1, 0, (wet) => mix(ink, deep, wet));
  pass(0.6, 0, (wet) => mix(pale, deep, Math.min(1, wet * 1.6)));
  pass(0.26, 0.34, (wet) => (wet > 0.04 ? mix(deep, [226, 236, 255], Math.min(1, wet * 1.5) * 0.85) : null));
}

const css = `
.fg-sign{width:480px;max-width:100%}
.fg-sign-top{display:flex;align-items:center;justify-content:space-between;min-height:44px;font-size:16px;font-weight:550}
.fg-sign button{appearance:none;min-height:44px;padding:0 4px;border:0;background:none;color:inherit;font:inherit;font-weight:430;text-decoration:underline;text-underline-offset:3px;cursor:pointer;transition:opacity .16s}
.fg-sign button:disabled{opacity:0;cursor:default}
.fg-sign button:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:4px}
/* A page that scrolled under the pen would spoil every downstroke. */
.fg-sign-pad{container-type:inline-size;position:relative;aspect-ratio:1/${TALL};border-radius:6px;background:#fffefa;box-shadow:0 0 0 1px #1a16100f,0 1px 2px #1a161014,0 14px 28px -14px #1a16104d;cursor:crosshair;touch-action:none;user-select:none;-webkit-user-select:none}
.fg-sign-pad::after{content:"";position:absolute;left:7%;right:7%;top:76%;height:1px;background:#1a161040}
.fg-sign-pad input{appearance:none;position:absolute;left:8%;top:36%;width:84%;height:40%;margin:0;padding:0;border:0;outline:0;background:none;font:inherit;font-size:16px;line-height:1;pointer-events:none}
.fg-sign-pad input:not(:placeholder-shown){font-family:"Snell Roundhand","Segoe Script","Bradley Hand","URW Chancery L","Z003",cursive;font-size:9.2cqw}
.fg-sign-pad input::placeholder{color:#5d5a54;opacity:1}
.fg-sign-pad:has(input:focus-visible){outline:2px solid #14151a;outline-offset:3px}
.fg-sign-pad canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none}
.fg-sign [role=status]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.fg-sign[data-disabled]{opacity:.5}
.fg-sign[data-disabled] .fg-sign-pad{cursor:not-allowed}
`;
