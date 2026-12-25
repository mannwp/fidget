"use client";
import { useEffect, useId, useRef, type InputHTMLAttributes } from "react";
import { calm, useReset, useValue } from "@/lib/fidget";

export interface PunchCodeProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type" | "maxLength"> {
  /** Visible label. */
  label: string;
  /** How many digits. Default 6. */
  length?: number;
  /** Controlled value, digits only. */
  value?: string;
  /** Called with the digits so far. */
  onChange?: (code: string) => void;
  /** Called once the last digit is in. */
  onComplete?: (code: string) => void;
  /** What went wrong. Turns the light red until it is taken away. */
  error?: string;
}

/** A one-time code punched into card. Each digit is a hole, and the light behind it comes through. */
export function PunchCode({ label, length = 6, value, onChange, onComplete, error, className, style, ...rest }: PunchCodeProps) {
  const [now, set] = useValue(value, "", onChange);
  const own = useId();
  const id = rest.id ?? own;
  const cut = `fg-punch${own.replaceAll(/[^\w]/g, "")}`;
  const input = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const had = useRef(now.length);
  useReset(input, () => value === undefined && set(""));

  useEffect(() => {
    // The punch comes down, and the card gives a little.
    if (now.length > had.current && !calm()) card.current?.animate([{ translate: "0 2.5px" }, { translate: "0 0" }], { duration: 170, easing: "cubic-bezier(.2,.8,.3,1)" });
    had.current = now.length;
  }, [now]);

  const end = () => {
    // Digits go in and come out at the end, so the hidden cursor belongs there. A full selection may stay.
    const el = input.current!;
    if (el.selectionEnd !== el.value.length || (el.selectionStart !== 0 && el.selectionStart !== el.value.length)) el.setSelectionRange(el.value.length, el.value.length);
  };

  return (
    <div className={`fg-punch ${className ?? ""}`} style={style} data-light={error ? "wrong" : now.length === length ? "full" : undefined}>
      <style href="fg-punch" precedence="fidget">{css}</style>
      <label htmlFor={id}>{label}</label>
      <div className="fg-punch-desk">
        {/* What was punched out drops behind the card and shows below it. */}
        <div className="fg-punch-row" aria-hidden="true">
          {Array.from({ length }, (_, i) => <span key={i}>{now[i] && <i key={now[i]} style={{ rotate: `${((i * 47) % 50) - 25}deg` }}>{now[i]}</i>}</span>)}
        </div>
        <div ref={card} className="fg-punch-card" aria-hidden="true">
          <svg width="0" height="0">
            <filter id={cut} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
              {/* The cut edge of the card, seen along the top of each hole. */}
              <feOffset in="SourceAlpha" dx=".6" dy="1.8" result="low" />
              <feComposite in="SourceAlpha" in2="low" operator="out" result="edge" />
              <feFlood floodColor="#7e93a3" />
              <feComposite in2="edge" operator="in" result="rim" />
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="glow" />
              <feComponentTransfer in="glow" result="soft"><feFuncA type="linear" slope=".55" /></feComponentTransfer>
              <feMerge><feMergeNode in="soft" /><feMergeNode in="SourceGraphic" /><feMergeNode in="rim" /></feMerge>
            </filter>
          </svg>
          <div className="fg-punch-row" style={{ filter: now ? `url(#${cut})` : undefined }}>
            {Array.from({ length }, (_, i) => <span key={i}>{now[i] && <b key={now[i]} data-bridge={"04689".includes(now[i]) || undefined}>{now[i]}</b>}</span>)}
          </div>
          <div className="fg-punch-row fg-punch-marks">
            {Array.from({ length }, (_, i) => <span key={i} data-next={i === now.length || undefined} data-cut={i < now.length || undefined} />)}
          </div>
        </div>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          {...rest}
          ref={input}
          id={id}
          value={now}
          aria-invalid={!!error || rest["aria-invalid"]}
          aria-describedby={[rest["aria-describedby"], `${own}-said`].filter(Boolean).join(" ")}
          onSelect={(e) => {
            end();
            rest.onSelect?.(e);
          }}
          onChange={(e) => {
            // Codes are often pasted with spaces or a dash.
            const all = e.target.value.replace(/\D/g, "");
            // A whole code pasted after a few digits takes their place.
            const added = all.startsWith(now) ? all.slice(now.length) : all;
            const next = (added.length >= length ? added : all).slice(0, length);
            set(next);
            if (next.length === length && next !== now) onComplete?.(next);
          }}
        />
      </div>
      <p id={`${own}-said`} role="alert">{error}</p>
    </div>
  );
}

const css = `
.fg-punch{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;justify-items:start;width:max-content;max-width:100%;--lamp:#ffe7b0}
.fg-punch[data-light=full]{--lamp:#fffdf4}
.fg-punch[data-light=wrong]{--lamp:#ff8f78}
.fg-punch label{font-size:15px}
.fg-punch-desk{direction:ltr;position:relative;max-width:100%}
.fg-punch-row{display:flex;padding:0 18px;font-size:46px;font-weight:720;font-variant-numeric:tabular-nums;line-height:92px}
.fg-punch-row span{position:relative;width:50px;height:92px;text-align:center}
.fg-punch-desk>.fg-punch-row{position:absolute;inset:0}
.fg-punch-card{position:relative;border-radius:5px 16px 5px 5px;background:linear-gradient(168deg,#33434f,#253440);box-shadow:inset 0 1px 0 #ffffff2e,inset 0 0 0 .5px #0006,0 1px 1px #0003,0 16px 28px -14px #0009}
.fg-punch-card svg{position:absolute}
.fg-punch b{position:absolute;inset:0;font-weight:inherit;color:var(--lamp);transition:color .35s;animation:fg-punch-in .09s ease-out}
.fg-punch b[data-bridge]{mask:linear-gradient(90deg,#000 calc(50% - 1.6px),#0000 0 calc(50% + 1.6px),#000 0)}
.fg-punch i{position:absolute;inset:0;font-style:normal;color:#3b4c59;opacity:0;animation:fg-punch-out .75s cubic-bezier(.5,0,.9,.6)}
.fg-punch-marks{position:absolute;inset:0}
.fg-punch-marks span::after{content:"";position:absolute;left:50%;bottom:15px;width:22px;height:2px;margin-left:-11px;border-radius:2px;background:#fff;opacity:.5;transition:opacity .15s,scale .15s}
.fg-punch-marks [data-cut]::after{opacity:0}
.fg-punch-desk:focus-within [data-next]::after{opacity:1;scale:1.25 1.6}
.fg-punch input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;font-size:16px;cursor:text}
.fg-punch-desk:has(input:focus-visible) .fg-punch-card{outline:2px solid currentColor;outline-offset:4px}
.fg-punch p{position:relative;width:0;min-width:100%;min-height:1.4em;margin:0;font-size:15px;line-height:1.4}
.fg-punch:has(input:disabled){opacity:.45}
@keyframes fg-punch-in{from{opacity:0}}
@keyframes fg-punch-out{0%{opacity:1;transform:none}80%{opacity:1}to{opacity:0;transform:translateY(120px) rotateX(200deg)}}
@media (prefers-reduced-motion:reduce){.fg-punch b,.fg-punch i{animation:none}}
`;
