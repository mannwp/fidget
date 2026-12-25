"use client";
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { calm, clamp, spring, useLoop, type Spring } from "@/lib/fidget";

export interface TicketStubProps {
  /** What the ticket is for. Shown on the part that stays. */
  children: ReactNode;
  /** What tearing it does, such as "Pull to use". Printed on the stub. */
  action: string;
  /** Shown where the stub was. Default "Used". */
  done?: string;
  /** Called once, when the stub comes off, or at once when a key tears it. Give the ticket a new key to start again. */
  onConfirm?: () => void;
  /** Colour of the card. Default amber. */
  paper?: string;
  disabled?: boolean;
  className?: string;
}

const [WIDE, TALL, TEETH] = [118, 124, 10];
const GAP = TALL / TEETH;
/** Pixels of pull that break one tooth. */
const PULL = 11;

type Point = [x: number, y: number];
const rag = (i: number) => (((Math.sin(i * 91.7) * 43758.5) % 1) + 1) % 1 * 2 - 1;
/** The torn line across tooth i. Both sides reach over it by half a pixel, so a whole ticket shows no seam. */
const tooth = (i: number, over: number): Point[] => [0.3, 0.42, 0.55, 0.7].map((t, k) => [rag(i * 4 + k) * 0.9 + over, (i + t) * GAP]);
/** One side of the perforations, top to bottom, with half of every hole bitten out. */
const edge = (side: 1 | -1): Point[] =>
  Array.from({ length: TEETH + 1 }, (_, i) => {
    const r = i % TEETH ? 3.2 : 7;
    const hole = Array.from({ length: 9 }, (_, k): Point => [Math.sin((k / 8) * Math.PI) * r * side, i * GAP - Math.cos((k / 8) * Math.PI) * r]).filter(([, y]) => y > -0.01 && y < TALL + 0.01);
    return [...hole, ...(i < TEETH ? tooth(i, -side * 0.5) : [])];
  }).flat();
const line = (points: Point[]) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`;
const [LEFT, RIGHT] = [edge(-1), edge(1)];
// The far side of the stub, bottom to top, with enough points on it to bend.
const FAR: Point[] = [[WIDE - 6, TALL], [WIDE - 1.8, TALL - 1.8], ...Array.from({ length: 21 }, (_, i): Point => [WIDE, TALL - 6 - (i / 20) * (TALL - 12)]), [WIDE - 1.8, 1.8], [WIDE - 6, 0]];
const WHOLE = `${line([...RIGHT, ...FAR])}Z`;

/** Slide to confirm, as a ticket. Pull the stub and the perforations part one at a time, until the last lets go. */
export function TicketStub({ children, action, done = "Used", onConfirm, paper = "#f0b64a", disabled, className }: TicketStubProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const loose = useRef<HTMLDivElement>(null);
  const [torn, setTorn] = useState(false);
  const live = useRef(onConfirm);
  useEffect(() => {
    live.current = onConfirm;
  });
  const open = useRef<Spring>({ x: 0, v: 0 });
  const tip = useRef<Spring>({ x: 0, v: 0 });
  const st = useRef({ broken: 0, pull: 0, held: false, auto: false, gone: 0 });
  const grip = useRef({ id: -1, x: 0, from: 0, far: 0 });

  const wake = useLoop(
    root,
    (dt) => {
      const s = st.current;
      if (s.broken === TEETH) {
        if (calm()) s.gone = 1;
        s.gone = Math.min(1, s.gone + dt / 0.75);
        spring(open.current, 0, 60, 14, dt);
        return s.gone < 1;
      }
      if (s.auto) s.pull = calm() ? TEETH * PULL : s.pull + dt * 300;
      const parted = clamp(Math.floor(s.pull / PULL), s.broken, TEETH);
      if (parted > s.broken) {
        open.current.v += 50; // Each tooth gives with a small jolt.
        s.broken = parted;
        if (parted === TEETH) {
          if (!s.auto) queueMicrotask(() => live.current?.());
          s.held = s.auto = false;
          setTorn(true);
          return true;
        }
      }
      // Teeth that broke stay broken. Let go, and the paper only relaxes.
      const strain = s.held || s.auto ? Math.max(s.pull, 0) / PULL : s.broken * 0.62;
      const bent = spring(open.current, 3.1 * strain ** 1.12, 520, 25, dt, 0.02);
      return spring(tip.current, s.broken * GAP, 700, 40, dt, 0.05) || bent || s.auto;
    },
    () => {
      const el = loose.current;
      if (!el) return;
      const { gone, broken } = st.current;
      const [o, t] = [open.current.x, broken === TEETH ? TALL : Math.max(tip.current.x, 2)];
      const lean = (y: number) => (y < t ? o * ((t - y) / t) ** 1.35 : 0);
      const shape = `${line([...RIGHT, ...FAR].map(([x, y]) => [x + lean(y), y]))}Z`;
      el.querySelectorAll("path[data-card]").forEach((p) => p.setAttribute("d", shape));
      el.querySelectorAll<HTMLElement>("[data-strip]").forEach((strip, i) => {
        const [a, b] = [lean(i * GAP), lean((i + 1) * GAP)];
        strip.style.transform = a ? `matrix(1,0,${((b - a) / GAP).toFixed(4)},1,${a.toFixed(2)},0)` : "";
      });
      root.current!.querySelectorAll<SVGPathElement>("[data-tooth]").forEach((p) => {
        const i = +p.dataset.tooth!;
        p.style.opacity = i < broken ? "1" : "0";
        if ("side" in p.dataset) p.setAttribute("d", line(tooth(i, -0.1).map(([x, y]) => [x + lean(y), y])));
      });
      const fold = el.querySelector("linearGradient")!;
      fold.setAttribute("y1", `${t - 48}`);
      fold.setAttribute("y2", `${t + 32}`);
      fold.children[1].setAttribute("stop-opacity", `${clamp(o / 26, 0, 1) * 0.16}`);
      el.style.transform = gone ? `translate(${(gone * 46).toFixed(1)}px,${(gone * gone * 210 - gone * 26).toFixed(1)}px) rotate(${(gone * 21).toFixed(2)}deg)` : "";
      el.style.opacity = `${1 - clamp((gone - 0.35) / 0.55, 0, 1)}`;
      el.style.visibility = gone >= 1 ? "hidden" : "";
    },
  );

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    const s = st.current;
    if (disabled || torn || s.held || s.auto || e.button) return;
    grip.current = { ...grip.current, id: e.pointerId, x: e.clientX, from: s.broken * PULL, far: 0 };
    s.pull = s.broken * PULL + 5; // The card gives a little under the finger, which says where to pull.
    s.held = true;
    // Pretend pointers cannot be captured.
    if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
    wake();
  };
  const move = (e: PointerEvent) => {
    const s = st.current;
    if (!s.held || e.pointerId !== grip.current.id) return;
    grip.current.far = Math.max(grip.current.far, Math.abs(e.clientX - grip.current.x));
    s.pull = Math.max(grip.current.from + 5, grip.current.from + e.clientX - grip.current.x);
    wake();
  };
  const up = (e: PointerEvent) => {
    const s = st.current;
    if (!s.held || e.pointerId !== grip.current.id) return;
    s.held = false;
    s.pull = s.broken * PULL;
    wake();
  };

  return (
    <div ref={root} className={`fg-stub ${className ?? ""}`} data-disabled={disabled || undefined} style={{ "--fg-stub": paper } as React.CSSProperties}>
      <style href="fg-stub" precedence="fidget">{css}</style>
      <div className="fg-stub-main">{children}</div>
      <div className="fg-stub-end">
        <span role="status">{torn ? done : ""}</span>
        <svg aria-hidden="true" width={WIDE} height={TALL}>
          <path d={`${line([...LEFT, [-9, TALL], [-9, 0]])}Z`} />
          {Array.from({ length: TEETH }, (_, i) => <path key={i} data-tooth={i} d={line(tooth(i, 0.1))} style={{ opacity: 0 }} />)}
        </svg>
        <div ref={loose} className="fg-stub-loose" aria-hidden="true">
          <svg width={WIDE} height={TALL}>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#3a2000" stopOpacity="0" />
              <stop offset="0.6" stopColor="#3a2000" stopOpacity="0" />
              <stop offset="1" stopColor="#3a2000" stopOpacity="0" />
            </linearGradient>
            <path data-card="" d={WHOLE} />
            <path data-card="" d={WHOLE} style={{ fill: `url(#${id})` }} />
            {Array.from({ length: TEETH }, (_, i) => <path key={i} data-tooth={i} data-side="" d={line(tooth(i, -0.1))} style={{ opacity: 0 }} />)}
          </svg>
          {/* Each strip reaches a pixel into the next. Without it a line runs through the words when the ticket sits between two pixels. */}
          {Array.from({ length: TEETH }, (_, i) => (
            <div key={i} data-strip="" style={{ top: i * GAP, height: GAP + 1 }}>
              <div style={{ top: -i * GAP }}>{action}</div>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={disabled}
          aria-disabled={torn || undefined}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={(e) => {
            const s = st.current;
            if (s.auto || s.broken === TEETH || (e.detail && grip.current.far > 4)) return;
            if (e.detail) {
              // A mouse or a finger has to pull. The corner lifts for a moment to show where.
              open.current.v += 420;
              tip.current.v += 900;
            } else {
              // Keys click without a press. The tearing stops when it is off screen, so this does not wait for it.
              s.auto = true;
              live.current?.();
            }
            wake();
          }}
        >
          {action}
        </button>
      </div>
    </div>
  );
}

const css = `
/* The card is drawn left to right, whatever way the page reads. */
.fg-stub{direction:ltr;position:relative;display:flex;width:430px;max-width:100%;height:${TALL}px;color:#2b1a02;filter:drop-shadow(0 1px 1px #2b1a0226) drop-shadow(0 12px 14px #2b1a0229)}
.fg-stub-main{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding:0 12px 0 22px;margin-right:8px;overflow:hidden;border-radius:6px 0 0 6px;background:var(--fg-stub);font-size:16px;line-height:1.35}
.fg-stub-end{position:relative;flex:none;width:${WIDE}px}
.fg-stub svg{position:absolute;inset:0;overflow:visible;fill:var(--fg-stub);pointer-events:none}
.fg-stub [data-tooth]{fill:none;stroke:#fff6e2;stroke-width:1.7;stroke-linecap:round}
.fg-stub-loose{position:absolute;inset:0;transform-origin:20% 50%;pointer-events:none}
.fg-stub [data-strip]{position:absolute;left:0;width:100%;overflow:hidden;transform-origin:0 0}
.fg-stub [data-strip] div{position:absolute;left:0;display:grid;place-items:center;width:100%;height:${TALL}px;padding:0 14px 0 18px;box-sizing:border-box;font-size:17px;font-weight:620;line-height:1.2;text-align:center;overflow-wrap:anywhere}
.fg-stub button{appearance:none;position:absolute;inset:0;width:100%;padding:0;border:0;border-radius:8px;background:none;color:transparent;font:inherit;font-size:17px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.fg-stub button:active{cursor:grabbing}
.fg-stub button:focus-visible{outline:2px solid #14151a;outline-offset:4px}
.fg-stub button[aria-disabled]{pointer-events:none}
.fg-stub [role=status]{position:absolute;inset:0;display:grid;align-items:center;padding-left:22px;color:#14151a;font-size:17px;font-weight:550}
.fg-stub [role=status]:not(:empty){animation:fg-stub .3s .35s both}
@keyframes fg-stub{from{opacity:0}}
.fg-stub[data-disabled]{opacity:.5}
.fg-stub[data-disabled] button{cursor:not-allowed}
@media (prefers-reduced-motion:reduce){.fg-stub [role=status]:not(:empty){animation:none}}
`;
