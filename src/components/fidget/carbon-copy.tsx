"use client";
import { useEffect, useId, useRef, useState } from "react";

export interface CarbonCopyProps {
  /** The text that ends up on the clipboard. */
  value: string;
  /** Accessible name for the button. Default "Copy". */
  label?: string;
  /** Called once the text is on the clipboard. */
  onCopy?: (value: string) => void;
  className?: string;
}

/** Copy to clipboard with carbon paper. Press, and the duplicate slides out from underneath in smudged blue. */
export function CarbonCopy({ value, label = "Copy", onCopy, className }: CarbonCopyProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  const smudge = `fg-carbon${useId().replaceAll(/[^\w]/g, "")}`;
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => setState("idle"), [value]);
  const shown = value.trim().replace(/\s*\n\s*/g, " ");
  const copy = async () => {
    clearTimeout(timer.current);
    let ok = true;
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      ok = false;
      setState("failed");
    }
    timer.current = window.setTimeout(() => setState("idle"), 2400);
    if (ok) onCopy?.(value);
  };
  return (
    <div className={`fg-carbon ${className ?? ""}`} data-state={state}>
      <style href="fg-carbon" precedence="fidget">{css}</style>
      <svg width="0" height="0" aria-hidden="true">
        {/* Carbon transfer: the fibres of the paper eat into the strokes and leave a little dust. */}
        <filter id={smudge} x="-2%" y="-20%" width="104%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="fine" />
          <feDisplacementMap in="SourceGraphic" in2="fine" scale="1.5" result="rough" />
          <feGaussianBlur in="rough" stdDeviation="1.1" result="halo" />
          <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.5" result="holes" />
          <feComposite in="rough" in2="holes" operator="in" result="ink" />
          <feComponentTransfer in="halo" result="dust"><feFuncA type="linear" slope=".38" /></feComponentTransfer>
          <feMerge><feMergeNode in="dust" /><feMergeNode in="ink" /></feMerge>
        </filter>
      </svg>
      <div className="fg-carbon-dup" aria-hidden="true">
        <code style={{ filter: `url(#${smudge})` }}>{shown}</code>
      </div>
      <div className="fg-carbon-film" aria-hidden="true" />
      <div className="fg-carbon-top">
        <code tabIndex={0}>{shown}</code>
        <button type="button" aria-label={label} onClick={copy}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
            <path d="M4.8 12.8H4.5a1.6 1.6 0 0 1-1.6-1.6V4.5a1.6 1.6 0 0 1 1.6-1.6h6.7a1.6 1.6 0 0 1 1.6 1.6v.3" />
            <path className="fg-carbon-tick" d="M4 10.6 8 14.5 16 5.8" />
          </svg>
        </button>
      </div>
      <span role="status">{state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : ""}</span>
    </div>
  );
}

const css = `
.fg-carbon{direction:ltr;position:relative;isolation:isolate;width:400px;max-width:100%;height:60px;color:#1b1d21}
.fg-carbon code{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:15px;line-height:60px;white-space:pre}
.fg-carbon-top,.fg-carbon-dup,.fg-carbon-film{position:absolute;inset:0;border-radius:4px}
.fg-carbon-top{display:flex;align-items:center;background:linear-gradient(#fff,#fbfbfa);box-shadow:0 0 0 .5px #20242c26,0 1px 2px #20242c1f,0 6px 14px -8px #20242c40;transition:translate .5s cubic-bezier(.2,1.25,.35,1)}
.fg-carbon-top code{flex:1;min-width:0;overflow:auto hidden;padding:0 26px 0 20px;scrollbar-width:none;mask:linear-gradient(90deg,#000 calc(100% - 26px),#0000)}
.fg-carbon-top code:focus-visible{outline:2px solid #1b1d21;outline-offset:-4px;border-radius:4px}
.fg-carbon-film{z-index:-1;background:linear-gradient(100deg,#232b66,#2f3a86 45%,#1f2659);box-shadow:0 1px 3px #20242c40;scale:.985 .94;transition:translate .5s cubic-bezier(.3,1.1,.4,1),rotate .5s cubic-bezier(.3,1.1,.4,1)}
.fg-carbon-dup{z-index:-2;overflow:hidden;background:#fdf7e3;box-shadow:0 0 0 .5px #20242c26,0 6px 14px -8px #20242c59;scale:.985 .94;transition:translate .5s cubic-bezier(.3,1.1,.4,1),rotate .5s cubic-bezier(.3,1.1,.4,1)}
.fg-carbon-dup code{display:block;padding-left:20px;color:#2b3a9e}
.fg-carbon[data-state=copied] .fg-carbon-top{animation:fg-carbon-press .3s cubic-bezier(.3,0,.2,1)}
.fg-carbon[data-state=copied] .fg-carbon-film{translate:3px 9px;rotate:.35deg;transition-delay:.14s}
.fg-carbon[data-state=copied] .fg-carbon-dup{translate:7px 58px;rotate:-.8deg;scale:1;transition-delay:.18s;transition-duration:.65s}
@keyframes fg-carbon-press{40%{translate:0 2px;box-shadow:0 0 0 .5px #20242c33,0 0 1px #20242c1f}}
.fg-carbon button{appearance:none;flex:none;display:grid;place-items:center;width:44px;height:44px;margin-right:8px;border:0;border-radius:8px;background:none;color:inherit;cursor:pointer;transition:scale .15s}
.fg-carbon button:active{scale:.9}
.fg-carbon button:focus-visible{outline:2px solid #1b1d21;outline-offset:-3px}
.fg-carbon button svg{width:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.fg-carbon button svg>*{transition:opacity .2s,stroke-dashoffset .35s cubic-bezier(.3,.7,.3,1)}
.fg-carbon .fg-carbon-tick{stroke-width:1.9;stroke-dasharray:18;stroke-dashoffset:18;opacity:0}
.fg-carbon[data-state=copied] button svg>:not(.fg-carbon-tick){opacity:0}
.fg-carbon[data-state=copied] .fg-carbon-tick{opacity:1;stroke-dashoffset:0;transition-delay:.12s}
.fg-carbon [role=status]{position:absolute;left:20px;top:100%;margin-top:8px;font-size:14px;color:#b0261a}
.fg-carbon[data-state=copied] [role=status]{clip-path:inset(50%)}
@media (hover:hover){.fg-carbon button:hover{background:#1b1d210f}}
@media (prefers-reduced-motion:reduce){.fg-carbon *{animation:none!important;transition-duration:.01s!important;transition-delay:0s!important}}
`;
