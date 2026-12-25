"use client";
import { useEffect, useId, useRef, type InputHTMLAttributes } from "react";
import { spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";

export interface LetterpressFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange"> {
  /** Visible label. */
  label: string;
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Called with the next value. */
  onChange?: (value: string) => void;
  /** Ink colour. Default a deep blue. */
  ink?: string;
}

/** A text field on heavy cotton paper. Each letter is pressed in, and the light in the grooves follows your pointer. */
export function LetterpressField({ label, value, defaultValue = "", onChange, ink = "#27406b", className, placeholder, ...rest }: LetterpressFieldProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const id = useId();
  const filter = `fg-press${id.replaceAll(/[^\w]/g, "")}`;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const plate = useRef<HTMLSpanElement>(null);
  const lamp = useRef<HTMLSpanElement>(null);
  const light = useRef({ x: { x: -0.5, v: 0 } as Spring, y: { x: -0.86, v: 0 } as Spring });
  const goal = useRef({ x: -0.5, y: -0.86 });
  const parts = useRef<Record<string, SVGFEOffsetElement | null>>({});

  const wake = useLoop(
    root,
    (dt) => {
      const a = spring(light.current.x, goal.current.x, 70, 15, dt);
      return spring(light.current.y, goal.current.y, 70, 15, dt) || a;
    },
    () => {
      const [x, y] = [light.current.x.x, light.current.y.x];
      const put = (k: string, d: number) => {
        // Every change runs the whole filter again, so only move it in steps the eye can see.
        for (const [name, to] of [["dx", -x * d], ["dy", -y * d]] as const) {
          const v = `${Math.round(to * 3) / 3}`;
          if (parts.current[k]?.getAttribute(name) !== v) parts.current[k]?.setAttribute(name, v);
        }
      };
      put("shade", 1.9);
      put("deep", 3.8);
      put("lip", 1.5);
      if (lamp.current) lamp.current.style.transform = `translate(${(50 + x * 60) / 1.44}%,${(50 + y * 60) / 2.4}%)`;
    },
  );
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const b = root.current?.getBoundingClientRect();
      if (!b) return;
      const [dx, dy] = [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2];
      const far = Math.max(150, Math.hypot(dx, dy));
      goal.current = { x: dx / far, y: dy / far };
      wake();
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [wake]);

  useReset(input, () => value === undefined && set(defaultValue));
  const slide = () => {
    if (plate.current && input.current) plate.current.style.translate = `${-input.current.scrollLeft}px 0`;
  };
  useEffect(slide, [now]);
  const shown = rest.type === "password" ? "•".repeat(now.length) : now;
  const text = [...shown];
  // Joined scripts, right-to-left text and emoji have to stay in one piece.
  const split = /^[\u0020-\u024f\u1e00-\u1eff\u2010-\u2027\u20a0-\u20bf]*$/.test(shown);
  return (
    <div ref={root} className={`fg-press ${className ?? ""}`}>
      <style href="fg-press" precedence="fidget">{css}</style>
      <svg aria-hidden="true" width="0" height="0">
        <filter id={filter} x="-5%" y="-20%" width="110%" height="140%" colorInterpolationFilters="sRGB">
          {/* Shadow falling into the groove from the edge nearest the light. */}
          <feComponentTransfer in="SourceAlpha" result="hole"><feFuncA type="linear" slope="-1" intercept="1" /></feComponentTransfer>
          <feGaussianBlur in="hole" stdDeviation=".7" />
          <feOffset ref={(el) => { parts.current.shade = el; }} dx=".75" dy="1.3" result="a" />
          <feGaussianBlur in="hole" stdDeviation="1.7" />
          <feOffset ref={(el) => { parts.current.deep = el; }} dx="1.5" dy="2.6" result="b" />
          <feMerge result="fall"><feMergeNode in="a" /><feMergeNode in="b" /></feMerge>
          <feComposite in="fall" in2="SourceAlpha" operator="in" result="cast" />
          <feFlood floodColor="#0a0705" floodOpacity={text.length ? 0.8 : 0.42} />
          <feComposite in2="cast" operator="in" result="shadow" />
          {/* The far lip catches the light. */}
          <feGaussianBlur in="SourceAlpha" stdDeviation=".45" />
          <feOffset ref={(el) => { parts.current.lip = el; }} dx=".55" dy="1" />
          <feComposite in2="SourceAlpha" operator="out" result="edge" />
          <feFlood floodColor="#fff" />
          <feComposite in2="edge" operator="in" result="lip" />
          {/* Nothing to see. Firefox works out simple filters again in every frame in which the light moves, but keeps the picture of one with this step in it. */}
          <feFlood floodOpacity="0" />
          <feMorphology radius="1" result="none" />
          <feMerge><feMergeNode in="none" /><feMergeNode in="lip" /><feMergeNode in="SourceGraphic" /><feMergeNode in="shadow" /></feMerge>
        </filter>
      </svg>
      <label htmlFor={rest.id ?? id}>{label}</label>
      <div className="fg-press-sheet">
        <span ref={lamp} className="fg-press-lamp" aria-hidden="true" />
        <span className="fg-press-view" aria-hidden="true" style={{ filter: `url(#${filter})`, color: ink }}>
          <span ref={plate}>
            {text.length ? split ? text.map((c, i) => <i key={i}>{c}</i>) : shown : <em>{placeholder}</em>}
          </span>
        </span>
        <input aria-placeholder={placeholder} {...rest} ref={input} id={rest.id ?? id} value={now} onChange={(e) => set(e.target.value)} onScroll={(e) => (slide(), rest.onScroll?.(e))} onSelect={(e) => (slide(), rest.onSelect?.(e))} />
      </div>
    </div>
  );
}

const css = `
.fg-press{width:420px;max-width:100%}
.fg-press label{display:block;margin:0 0 10px 2px;font-size:15px;font-weight:550}
.fg-press-sheet{position:relative;height:84px;border-radius:5px;overflow:hidden;background:
url("data:image/webp;base64,UklGRgYEAABXRUJQVlA4WAoAAAAgAAAAfwAAfwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggGAIAABAMAJ0BKoAAgAA+USiPRyOioSGgiGBwCglpZfm/O0AbV6E+y/P9W/4/3eyJeo7vuswFtgBPqpvuWAzafJOpKjALeX9cCJiS/SEezfD1JJO4tLhWVDph6XrHDLcW9it8Q3+wE4ThkjRtkAD++/g19JbOHZ++Fr2zODpCdikqOursVLnzHB/reydo08BVsRcmIrnga4THPIdHl9+604MFDOWGJzt1/zknGe1271IjX7sO2KS/tdYKaSgTE5uiPhqEpbM5G4K1lIS0BnCaaLHmytwdCOcmXTD2NZwB4oIFkqDuiSSZgRICCYT1FVrs4tG1jR79kQHWjK25B7y0JOCzRrbcyY9wyuPxiGFJctpqf7pUSfRJPV43ufJutpGXJWlxPXVmASzAQ9uutBHdoKd5EOYyurB9fjcApOrU2Y0ehOfYi10bQ7Cn/cfT0dUQ+yp+kUWRY8NDLUTvK0OFk0Oxm/Lmh/fwTGCq7aVI0hr1lfQhMGKLoLug7sg+e3tBub9B1musraX5EHDn8KNwruk9gMJWNck2HJHZjG0em5IR1mmPEaWQ/LI3ihoyn80XV35dNDBTFcJTNX+6lrg61ilcTrEYJgA+sbG32icGXrueO4dHzYWZ+VLOvex0mT8eHMkXldl6XZvyP+EGruD6ZFkCj0v0jRoSO7LreURsN7E0YNG2cukHUFuODQkHdlCJRZJYExdjiQfQAAAA"),#f0ede6;background-blend-mode:multiply;box-shadow:0 0 0 .5px #3a322817,0 1px 0 #fff inset,0 1px 1px #3a322826,0 12px 26px -14px #3a322873;transition:box-shadow .25s}
.fg-press-sheet:focus-within{box-shadow:0 0 0 2px #27406b,0 1px 0 #fff inset,0 12px 26px -14px #3a322873}
/* The light is a layer that slides, so the paper under it is painted once. */
.fg-press-lamp{position:absolute;left:-72%;top:-120%;width:144%;height:240%;background:radial-gradient(closest-side,#ffffffb3,#fff0);transform:translate(14%,-1%);will-change:transform;pointer-events:none}
.fg-press-view,.fg-press input{position:absolute;inset:0;padding:0 24px;font-family:inherit;font-size:34px;font-weight:640;letter-spacing:-.005em;font-kerning:none;font-variant-ligatures:none;line-height:84px;white-space:pre}
.fg-press-view{overflow:hidden;pointer-events:none;padding:0;margin:0 24px;inset:0}
.fg-press-view>span{display:inline-block}
.fg-press i{display:inline-block;font-style:normal;white-space:pre;animation:fg-press .2s cubic-bezier(.2,.9,.3,1)}
.fg-press em{font-style:normal;color:#e6e2d9}
.fg-press input{width:100%;height:100%;border:0;outline:0;background:none;color:#0000;caret-color:#23211f}
.fg-press:dir(rtl) i{display:inline;animation:none}
.fg-press:has(input:disabled){opacity:.5}
.fg-press input:autofill{-webkit-text-fill-color:#0000;transition:background-color 0s 999999s}
.fg-press input::selection{background:#23211f26;color:#0000}
@keyframes fg-press{0%{opacity:0;scale:1.22;translate:0 -5px}55%{opacity:1;scale:.975;translate:0 0}}
@media (prefers-reduced-motion:reduce){.fg-press i{animation:none}}
@media (forced-colors:active){.fg-press-sheet{outline:1px solid;outline-offset:-3px}.fg-press-sheet:focus-within{outline-width:3px}}
`;
