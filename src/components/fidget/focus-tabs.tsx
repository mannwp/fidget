"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { calm, clamp, spring, useLoop, useValue, type Spring } from "@/lib/fidget";

export interface FocusTabsProps {
  /** Accessible name for the tab list. */
  label: string;
  /** Two to six tabs. */
  tabs: { id: string; label: string; content: ReactNode }[];
  /** Controlled tab id. */
  value?: string;
  /** Starting tab when uncontrolled. Default: the first. */
  defaultValue?: string;
  /** Called with the next tab id. */
  onChange?: (id: string) => void;
  className?: string;
}

/** Tabs at different distances from the lens. Choosing one racks the focus, breathing and all. */
export function FocusTabs({ label, tabs, value, defaultValue, onChange, className }: FocusTabsProps) {
  const [now, set] = useValue(value, defaultValue ?? tabs[0]?.id ?? "", onChange);
  const at = Math.max(0, tabs.findIndex((t) => t.id === now));
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLButtonElement | null)[]>([]);
  const panes = useRef<(HTMLDivElement | null)[]>([]);
  const lens = useRef<Spring>({ x: at, v: 0 });
  const [first] = useState(at); // React must not touch the opacity the loop is animating
  const peek = useRef<number | null>(null);

  const wake = useLoop(
    root,
    (dt) => {
      const p = peek.current;
      const goal = p === null || p === at ? at : at + Math.sign(p - at) * 0.3;
      // Slightly under-damped, like a hand on a focus ring going just past the mark.
      return spring(lens.current, goal, 62, 10.5, dt, 0.0008);
    },
    () => {
      const x = lens.current.x;
      const flat = calm();
      tabs.forEach((_, i) => {
        const off = Math.abs(i - x);
        const mark = marks.current[i];
        const pane = panes.current[i];
        if (mark) {
          mark.style.filter = flat || off < 0.02 ? "" : `blur(${Math.min(2.1, off * 1.75).toFixed(2)}px)`;
          mark.style.opacity = clamp(1.04 - off * 0.42, 0.52, 1).toFixed(3);
          mark.style.scale = (1 - Math.min(off, 2) * 0.018).toFixed(4);
        }
        if (pane) {
          pane.style.filter = flat || off < 0.02 ? "" : `blur(${Math.min(30, off * 26).toFixed(2)}px)`;
          pane.style.opacity = flat ? (i === at ? "1" : "0") : clamp(1.12 - off * 1.5, 0, 1).toFixed(3);
          pane.style.scale = (1 + clamp(i - x, -1, 1) * 0.045).toFixed(4);
        }
      });
    },
  );

  const keys = (e: KeyboardEvent) => {
    const ahead = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    // From the tab with the focus, which is not the chosen one when the parent said no.
    const from = marks.current.indexOf(e.target as HTMLButtonElement);
    const to = { ArrowRight: from + ahead, ArrowLeft: from - ahead, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    peek.current = null;
    const next = (to + tabs.length) % tabs.length;
    set(tabs[next].id);
    marks.current[next]?.focus();
  };
  const look = (i: number | null) => () => {
    peek.current = i;
    wake();
  };
  return (
    <div ref={root} className={`fg-focus ${className ?? ""}`}>
      <style href="fg-focus" precedence="fidget">{css}</style>
      <div role="tablist" aria-label={label} onKeyDown={keys}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              marks.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}${i}t`}
            aria-selected={i === at}
            aria-controls={`${id}${i}p`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => {
              peek.current = null;
              set(t.id);
            }}
            onPointerEnter={look(i)}
            onPointerLeave={look(null)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="fg-focus-panes">
        {tabs.map((t, i) => (
          <div
            key={t.id}
            ref={(el) => {
              panes.current[i] = el;
            }}
            role="tabpanel"
            id={`${id}${i}p`}
            aria-labelledby={`${id}${i}t`}
            inert={i !== at}
            style={{ opacity: i === first ? 1 : 0 }}
          >
            {t.content}
          </div>
        ))}
      </div>
    </div>
  );
}

const css = `
.fg-focus{container-type:inline-size;width:460px;max-width:100%}
.fg-focus [role=tablist]{display:flex;flex-wrap:wrap;gap:4px 26px}
.fg-focus [role=tab]{appearance:none;padding:6px 0;border:0;background:none;color:inherit;font-family:inherit;font-size:30px;font-weight:520;letter-spacing:-.025em;line-height:1.2;cursor:pointer;will-change:filter;-webkit-tap-highlight-color:transparent}
.fg-focus [role=tab]:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:4px}
@container (max-width:460px){.fg-focus [role=tab]{font-size:23px}.fg-focus [role=tablist]{column-gap:16px}}
.fg-focus-panes{display:grid;margin-top:18px}
.fg-focus [role=tabpanel]{grid-area:1/1;min-width:0;font-size:17px;line-height:1.5;transform-origin:30% 40%;will-change:filter}
`;
