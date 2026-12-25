"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface MenuItem {
  label: string;
  onSelect?: () => void;
  /** Small text on the right, such as a shortcut. */
  hint?: string;
  disabled?: boolean;
}

export interface MembraneMenuProps {
  /** What the button says. */
  children: ReactNode;
  /** The actions, top to bottom. */
  items: MenuItem[];
  /** Colour of the rubber, as "#rrggbb". Default a dark grey. */
  rubber?: string;
  /** Extra class for the button. */
  className?: string;
}

/** A menu under a sheet of rubber. Something slides about beneath it and lifts the item you are on. */
export function MembraneMenu({ children, items, rubber = "#2a2b30", className }: MembraneMenuProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const at = useRef<HTMLElement | null>(null);
  const top = useRef<Spring>({ x: 0, v: 0 });
  const tall = useRef<Spring>({ x: 0, v: 0 });
  const lift = useRef<Spring>({ x: 0, v: 0 });
  // The item found by typing its first letters.
  const typed = useRef({ text: "", when: 0 });

  const wake = useLoop(
    panel,
    (dt) => {
      const el = at.current;
      if (el && lift.current.x < 0.02) {
        // Coming up from flat it rises in place.
        top.current = { x: el.offsetTop, v: 0 };
        tall.current = { x: el.offsetHeight, v: 0 };
      }
      const up = spring(lift.current, el ? 1 : 0, 210, 21, dt, 0.002);
      if (!el) return up;
      const slid = spring(top.current, el.offsetTop, 330, 29, dt, 0.05);
      return spring(tall.current, el.offsetHeight, 330, 29, dt, 0.05) || slid || up;
    },
    () => {
      const c = canvas.current;
      if (c) c.toggleAttribute("data-live", shade(c, FRAG, { bar: [top.current.x, tall.current.x], lift: lift.current.x, base: [1, 3, 5].map((i) => parseInt(rubber.slice(i, i + 2), 16) / 255) }));
    },
  );

  const rows = () => [...panel.current!.querySelectorAll<HTMLElement>("[role=menuitem]")];
  const go = (el?: HTMLElement) => el?.focus({ preventScroll: true });
  const mark = (el: HTMLElement | null) => {
    at.current = el;
    wake();
  };

  /** Under the button, or above it when there is no room, and always inside the window. */
  const place = () => {
    const [b, p] = [button.current!.getBoundingClientRect(), panel.current!];
    // Inside a page with CSS zoom, sizes and positions count in different pixels.
    const z = p.currentCSSZoom ?? 1;
    const [w, h] = [p.offsetWidth * z, p.offsetHeight * z];
    const below = b.bottom + 8 + h < innerHeight || b.top < h + 8;
    p.style.top = `${Math.max(8, Math.min(below ? b.bottom + 8 : b.top - 8 - h, innerHeight - h - 8)) / z}px`;
    p.style.left = `${Math.max(8, Math.min(b.left, innerWidth - w - 8)) / z}px`;
    p.style.transformOrigin = `${Math.min(b.width, w) / 2 / z}px ${below ? "0" : "100%"}`;
  };
  useEffect(() => {
    if (!open) return;
    place(); // The page may have moved since it was opened.
    addEventListener("scroll", place, true);
    addEventListener("resize", place);
    return () => {
      removeEventListener("scroll", place, true);
      removeEventListener("resize", place);
    };
  }, [open]);
  const show = (last = false) => {
    if (!panel.current?.matches(":popover-open")) panel.current?.showPopover();
    place();
    const all = rows();
    go(last ? all.at(-1) : all[0]);
  };
  const hide = () => {
    panel.current?.hidePopover();
    button.current?.focus();
  };

  const keys = (e: KeyboardEvent) => {
    const all = rows();
    const i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i <= 0 ? all.length : i) - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      go(all[to]);
    } else if (e.key === "Tab") hide();
    else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = typed.current;
      t.text = (e.timeStamp - t.when > 600 ? "" : t.text) + e.key.toLowerCase();
      t.when = e.timeStamp;
      // One letter moves on from here. Several look for the word they spell.
      const order = [...all.slice(i + 1), ...all.slice(0, i + 1)];
      if (t.text.length > 1) order.unshift(all[i]);
      go(order.find((el) => el?.textContent!.trim().toLowerCase().startsWith(t.text)));
    }
  };

  return (
    <>
      <button
        ref={button}
        id={`${id}b`}
        type="button"
        className={`fg-memb ${className ?? ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        onClick={(e) => {
          // Opened here, so the first item gets the focus. A press that finds it open closes it by itself.
          if (open) return;
          e.preventDefault();
          show();
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          show(e.key === "ArrowUp");
        }}
      >
        <style href="fg-memb" precedence="fidget">{css}</style>
        {children}
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        ref={panel}
        id={id}
        role="menu"
        popover="auto"
        aria-labelledby={`${id}b`}
        className="fg-memb-sheet"
        style={{ backgroundColor: rubber }}
        onKeyDown={keys}
        onToggle={(e) => {
          const now = e.newState === "open";
          setOpen(now);
          if (now) return;
          mark(null);
          lift.current = { x: 0, v: 0 };
        }}
        onPointerLeave={() => mark(null)}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {items.map((item, i) => (
          <button
            key={i}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={item.disabled || undefined}
            onFocus={(e) => mark(e.currentTarget)}
            onPointerMove={(e) => (at.current !== e.currentTarget || document.activeElement !== e.currentTarget) && (go(e.currentTarget), mark(e.currentTarget))}
            onClick={() => {
              if (item.disabled) return;
              hide();
              item.onSelect?.();
            }}
          >
            {item.label}
            {item.hint && <small>{item.hint}</small>}
          </button>
        ))}
      </div>
    </>
  );
}

const FRAG = `
uniform vec2 bar;uniform float lift;uniform vec3 base;
// A bar pushes up from below and the rubber slopes away from it. Two slopes multiplied leave no seam at the corners.
float sheet(vec2 p){
  vec2 q=vec2(R.x*.5-14.,bar.y*.5-2.)-abs(p-vec2(R.x*.5,bar.x+bar.y*.5));
  vec2 s=1./(1.+exp(-q/4.));
  return lift*6.*s.x*s.y;
}
void main(){
  vec2 p=P;
  float e=.75;
  vec2 g=vec2(sheet(p+vec2(e,0.))-sheet(p-vec2(e,0.)),sheet(p+vec2(0.,e))-sheet(p-vec2(0.,e)))/(2.*e);
  vec3 n=normalize(vec3(-g.x,-g.y,1.));
  vec3 key=normalize(vec3(-.16,-.75,.64));
  vec3 lin=base*base;
  float flat_=dot(vec3(0.,0.,1.),key);
  float lit=max(0.,dot(n,key));
  vec3 c=lin*(1.+2.4*(lit-flat_));
  // Stretched thin on top, the rubber turns a little paler.
  float h=sheet(p)/6.;
  c+=lin*.55*h*h;
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  c+=vec3(1.,.98,.95)*pow(max(0.,dot(r,key)),14.)*.085;
  c*=1.-.35*smoothstep(0.,1.,g.y<0.?0.:g.y*1.2);
  // Fine powder grain keeps it from looking like plastic.
  c*=.97+.06*hash(floor(P*S));
  o=vec4(sqrt(clamp(c,0.,1.)),1.);
}`;

const css = `
.fg-memb{appearance:none;display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 18px;border:0;border-radius:12px;background:#2a2b30;color:#f2f1ee;font:inherit;font-size:16px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .16s cubic-bezier(.23,1,.32,1)}
.fg-memb:active{transform:scale(.97)}
.fg-memb:focus-visible{outline:2px solid currentColor;outline-color:#2a2b30;outline-offset:3px}
.fg-memb svg{opacity:.7;transition:rotate .18s cubic-bezier(.23,1,.32,1)}
.fg-memb[aria-expanded=true] svg{rotate:180deg}
.fg-memb-sheet{position:fixed;inset:auto;margin:0;min-width:236px;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);padding:10px 0;overflow:hidden auto;border:0;border-radius:18px;color:#f2f1ee;box-shadow:0 1px 0 #ffffff1f inset,0 0 0 1px #0003,0 18px 40px -12px #0007;opacity:0;scale:.96;transition:opacity .14s ease,scale .18s cubic-bezier(.23,1,.32,1),display .18s allow-discrete,overlay .18s allow-discrete}
.fg-memb-sheet:popover-open{opacity:1;scale:1}
@starting-style{.fg-memb-sheet:popover-open{opacity:0;scale:.96}}
.fg-memb-sheet canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fg-memb-sheet button{appearance:none;position:relative;display:flex;align-items:center;justify-content:space-between;gap:32px;width:100%;min-height:44px;padding:0 28px;border:0;background:none;color:inherit;font:inherit;font-size:16px;text-align:left;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
.fg-memb-sheet canvas:not([data-live])~button:focus{background:#fff2}
.fg-memb-sheet small{font-size:14px;opacity:.68}
.fg-memb-sheet button[aria-disabled]{opacity:.45;cursor:default}
@media (forced-colors:active){.fg-memb-sheet button:focus{outline:2px solid;outline-offset:-4px}}
@media (prefers-reduced-motion:reduce){.fg-memb,.fg-memb svg,.fg-memb-sheet{transition:none}}
`;
