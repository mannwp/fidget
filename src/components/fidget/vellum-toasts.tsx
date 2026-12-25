"use client";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

export type VellumTone = "plain" | "success" | "error";
export interface VellumToast {
  id: number;
  title: string;
  /** A second, quieter line. */
  detail?: string;
  tone: VellumTone;
  /** Milliseconds on screen. 0 keeps it until dismissed. */
  duration: number;
}

export interface VellumToastsProps {
  /** "fixed" sits in the corner of the window. "inline" stays where you put it. Default "fixed". */
  position?: "fixed" | "inline";
  /** Accessible name of the region. Default "Notifications". */
  label?: string;
  className?: string;
}

let pile: (VellumToast & { gone?: boolean })[] = [];
let count = 0;
const watchers = new Set<() => void>();
const none: typeof pile = [];
const watch = (f: () => void) => (watchers.add(f), () => void watchers.delete(f));
const tell = () => watchers.forEach((f) => f());

/** Put a sheet on the pile from anywhere. Returns its id. */
export function toast(title: string, options: Partial<Omit<VellumToast, "id" | "title">> = {}) {
  const id = ++count;
  // Timers cannot count further than that, and would fire at once.
  const life = options.duration ?? 6000;
  pile = [{ id, title, detail: options.detail, tone: options.tone ?? ("plain" as const), duration: life > 0 && life < 2 ** 31 ? life : 0 }, ...pile].filter((s, i) => i < 6 || !s.duration);
  tell();
  return id;
}

export function dismiss(id: number) {
  if (!pile.some((s) => s.id === id && !s.gone)) return;
  pile = pile.map((s) => (s.id === id ? { ...s, gone: true } : s));
  tell();
  setTimeout(() => {
    pile = pile.filter((s) => s.id !== id);
    tell();
  }, 320);
}

/** Notifications on tracing paper. Each one floats down on the pile, and the ones before it still show through. */
export function VellumToasts({ position = "fixed", label = "Notifications", className }: VellumToastsProps) {
  const sheets = useSyncExternalStore(watch, () => pile, () => none);
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    // Nobody reads a message in a tab they are not looking at, so the clock waits for them.
    const look = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", look);
    look();
    return () => {
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  const size = sheets.length;
  // Removing the sheet someone was on fires neither blur nor leave, so look again whenever the pile changes.
  useEffect(() => {
    if (!root.current?.matches(matchMedia("(hover:hover)").matches ? ":hover,:focus-within" : ":focus-within")) setOpen(false);
  }, [size]);
  useLayoutEffect(() => {
    let y = 0;
    root.current?.querySelectorAll<HTMLElement>(".fg-vellum-sheet:not([data-gone])").forEach((el, i) => {
      el.style.setProperty("--y", `${-y}px`);
      y += el.offsetHeight + 10;
      if (i < 4) root.current!.style.setProperty("--tall", `${y}px`);
    });
  });
  let depth = 0;
  return (
    <section
      ref={root}
      aria-label={label}
      aria-live="polite"
      className={`fg-vellum ${className ?? ""}`}
      data-position={position}
      data-open={(open && sheets.length > 1) || undefined}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <style href="fg-vellum" precedence="fidget">{css}</style>
      {sheets.map((s) => (
        <Sheet key={s.id} sheet={s} depth={s.gone ? depth : depth++} held={open || away} />
      ))}
    </section>
  );
}

function Sheet({ sheet, depth, held }: { sheet: VellumToast & { gone?: boolean }; depth: number; held: boolean }) {
  useEffect(() => {
    if (!sheet.duration || held) return;
    const t = setTimeout(() => dismiss(sheet.id), sheet.duration);
    return () => clearTimeout(t);
  }, [sheet.id, sheet.duration, held]);
  // Nobody stacks paper perfectly straight.
  const skew = (((sheet.id * 37) % 11) - 5) * 0.42;
  return (
    <div
      className="fg-vellum-sheet"
      role={sheet.tone === "error" ? "alert" : undefined}
      data-tone={sheet.tone}
      data-gone={sheet.gone || undefined}
      style={{ "--i": depth, "--skew": `${skew}deg`, "--shift": `${((sheet.id * 53) % 9) - 4}px`, zIndex: 100 - depth, visibility: depth > 3 ? "hidden" : undefined } as CSSProperties}
    >
      <div>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          {sheet.tone === "success" ? <path d="M4.5 10.5 8.3 14 15.5 6" /> : sheet.tone === "error" ? <path d="M10 4.5v7M10 15v.2" /> : <circle cx="10" cy="10" r="3" />}
        </svg>
        <p>
          <strong>{sheet.title}</strong>
          {sheet.detail && <span>{sheet.detail}</span>}
        </p>
        <button type="button" aria-label={`Dismiss: ${sheet.title}`} onClick={(e) => {
            // The focus would be lost with the sheet, so a keyboard moves on to the next one.
            const all = [...e.currentTarget.closest("section")!.querySelectorAll<HTMLElement>(".fg-vellum-sheet:not([data-gone]) button")].filter((b) => getComputedStyle(b).visibility === "visible");
            const i = all.indexOf(e.currentTarget);
            if (e.currentTarget.matches(":focus-visible")) (all[i + 1] ?? all[i - 1])?.focus();
            dismiss(sheet.id);
          }}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8" /></svg>
        </button>
      </div>
    </div>
  );
}

const css = `
.fg-vellum{--h:68px;position:relative;width:360px;max-width:100%;height:calc(var(--h) + 26px);perspective:900px;color:#1d1f23}
.fg-vellum[data-position=fixed]{position:fixed;right:24px;bottom:24px;z-index:1000;max-width:calc(100vw - 48px);pointer-events:none}
.fg-vellum::before{content:"";position:absolute;inset:-6px;pointer-events:none}
.fg-vellum[data-open]::before{inset:calc(100% - var(--tall)) -6px -6px;pointer-events:auto}
.fg-vellum-sheet{position:absolute;left:0;right:0;bottom:0;min-height:var(--h);pointer-events:auto;transform-origin:50% 100%;translate:var(--shift) calc(var(--i)*-9px);rotate:var(--skew);transition:translate .55s cubic-bezier(.2,.9,.25,1),rotate .55s cubic-bezier(.2,.9,.25,1),opacity .25s}
.fg-vellum[data-open] .fg-vellum-sheet{translate:0 var(--y);rotate:0deg}
.fg-vellum-sheet>div{display:flex;align-items:center;gap:13px;min-height:var(--h);padding:10px 10px 10px 18px;border-radius:3px;background:linear-gradient(115deg,#ffffffc4,#f4f5f3cf 55%,#ffffffbd);backdrop-filter:blur(2.2px) contrast(.8) brightness(1.06);-webkit-backdrop-filter:blur(2.2px) contrast(.8) brightness(1.06);box-shadow:inset 0 0 0 .5px #ffffffd9,0 0 0 .5px #2a2f3826,0 1px 2px #2a2f381f,0 10px 22px -12px #2a2f3859;animation:fg-vellum .95s cubic-bezier(.22,.7,.3,1)}
.fg-vellum-sheet[data-gone]{opacity:0;translate:46px 14px;rotate:5deg;transition:translate .3s cubic-bezier(.23,1,.32,1),rotate .3s cubic-bezier(.23,1,.32,1),opacity .2s;pointer-events:none}
.fg-vellum svg{flex:none;width:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.fg-vellum-sheet[data-tone=success]>div>svg{color:#13714c}
.fg-vellum-sheet[data-tone=error]>div>svg,.fg-vellum-sheet[data-tone=error] strong{color:#b0261a}
.fg-vellum p{overflow-wrap:anywhere;flex:1;min-width:0;margin:0;font-size:15px;line-height:1.35}
.fg-vellum strong{display:block;font-weight:600}
.fg-vellum p span{display:block;color:#4a4f58}
.fg-vellum button{appearance:none;flex:none;display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:8px;background:none;color:#4a4f58;cursor:pointer}
.fg-vellum button:focus-visible{outline:2px solid #1d1f23;outline-offset:-3px}
@media (hover:hover){.fg-vellum button:hover{background:#1d1f2312}}
/* A sheet of paper falling through air: it rocks, and the cushion underneath slows the last few pixels. */
@keyframes fg-vellum{0%{opacity:0;transform:translate(-26px,-150px) rotateX(44deg) rotate(-7deg);box-shadow:inset 0 0 0 .5px #ffffffd9,0 0 0 .5px #2a2f3826,0 60px 50px -20px #2a2f3826}25%{opacity:1}38%{transform:translate(17px,-76px) rotateX(-22deg) rotate(4.5deg)}68%{transform:translate(-7px,-17px) rotateX(12deg) rotate(-1.6deg);box-shadow:inset 0 0 0 .5px #ffffffd9,0 0 0 .5px #2a2f3826,0 24px 30px -14px #2a2f3840}}
@media (prefers-reduced-motion:reduce){.fg-vellum-sheet,.fg-vellum-sheet[data-gone]{transition:opacity .2s}.fg-vellum .fg-vellum-sheet[data-gone]{translate:0;rotate:0deg}.fg-vellum-sheet>div{animation:none}}
`;
