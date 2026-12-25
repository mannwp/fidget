"use client";
import { useId, useRef, type CSSProperties } from "react";
import { spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";

export interface FanColor {
  /** Printed on the strip and read out. */
  name: string;
  /** Any CSS colour. */
  color: string;
}
export interface FanDeckProps {
  /** Accessible name. */
  label: string;
  /** Three to twelve colours, in the order they lie in the deck. */
  colors: FanColor[];
  /** Controlled choice: the name of a colour. */
  value?: string;
  /** Starting choice when uncontrolled. Default: the first colour. */
  defaultValue?: string;
  /** Called with the name of the colour chosen. */
  onChange?: (name: string) => void;
  /** Name of the field in a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
}

/** A colour picker cut like a painter's fan deck. The strips turn on one rivet and never change places, so the ones lying on the chosen strip swing aside to show it. */
export function FanDeck({ label, colors, value, defaultValue, onChange, name, disabled, className }: FanDeckProps) {
  const first = defaultValue ?? colors[0]?.name;
  const [now, set] = useValue(value, first, onChange);
  const own = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const strips = useRef<(HTMLLabelElement | null)[]>([]);
  const turns = useRef<Spring[]>([]);
  const open = useRef(false);
  const over = useRef(-1);
  const found = colors.findIndex((c) => c.name === now);
  // With nothing chosen the deck is cut after the first strip.
  const picked = Math.max(0, found);
  useReset(root, () => value === undefined && set(first));

  /** Where strip `i` lies, in degrees. The deck is cut after the chosen strip: the rest lie together on either side. */
  const place = (i: number) => {
    const last = colors.length - 1;
    // The full fan always covers about the same angle. Closed, the edges still show, as a deck in the hand does.
    const step = open.current ? 74 / Math.max(last - 1, 6) : 3.1;
    const cut = (open.current ? 26 : 17) - step;
    const mid = (last * step + (picked < last ? cut : 0)) / 2;
    // The strips on top of the one you point at give way a little.
    return i * step - mid + (i > picked ? cut : 0) + (over.current >= 0 && i > over.current ? 3.5 : 0);
  };
  const wake = useLoop(
    root,
    (dt) => {
      let moving = false;
      for (let i = 0; i < colors.length; i++) {
        const t = (turns.current[i] ??= { x: place(i), v: 0 });
        // Strips further from the chosen one are pulled by more paper, so they set off later.
        const far = Math.abs(i - picked);
        moving = spring(t, place(i), 150 / (1 + far * 0.22), 17 / (1 + far * 0.09), dt, 0.01) || moving;
      }
      return moving;
    },
    () =>
      strips.current.forEach((el, i) => {
        if (el && turns.current[i]) el.style.transform = `rotate(${turns.current[i].x.toFixed(3)}deg)`;
      }),
  );
  const spread = (to: boolean) => {
    open.current = to || !!root.current?.querySelector(":focus-visible");
    if (!to) over.current = -1;
    wake();
  };
  // Each strip faces the light a little differently, so the fan is shaded from one side to the other. It is the same
  // open and shut: only moving a strip is cheap, painting it again is not.
  const dim = (i: number) => ((i - (colors.length - 1) / 2) / Math.max(colors.length - 1, 6)) * 0.095 + 0.05;
  // The place is set here too, so the deck is right before the first frame. It never changes, or React would write it over the loop's.
  const start = useRef<number[]>([]).current;
  const lie = (i: number, c: FanColor) => ({ "--paint": c.color, "--dim": dim(i).toFixed(3), transform: `rotate(${(start[i] ??= place(i)).toFixed(3)}deg)` }) as CSSProperties;
  const enter = (i: number) => () => {
    if (disabled) return;
    over.current = i;
    wake();
  };
  return (
    <fieldset
      ref={root}
      className={`fg-fan ${className ?? ""}`}
      disabled={disabled}
      onPointerEnter={() => !disabled && spread(true)}
      onPointerDown={() => !disabled && spread(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && spread(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && spread(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(":hover") && spread(false)}
    >
      <style href="fg-fan" precedence="fidget">{css}</style>
      <legend>{label}</legend>
      <div className="fg-fan-deck">
        {colors.map((c, i) => (
          <label
            key={c.name}
            ref={(el) => {
              strips.current[i] = el;
            }}
            className="fg-fan-strip"
            style={lie(i, c)}
            onPointerEnter={enter(i)}
          >
            <input type="radio" name={name ?? own} value={c.name} checked={i === found} onChange={() => set(c.name)} />
            <span>{c.name}</span>
          </label>
        ))}
        <b aria-hidden="true" />
      </div>
      <output aria-hidden="true">{colors[found]?.name ?? "\u00a0"}</output>
    </fieldset>
  );
}

const css = `
.fg-fan{display:grid;justify-items:center;width:400px;max-width:100%;min-width:0;margin:0;padding:0;border:0}
.fg-fan legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.fg-fan-deck{position:relative;width:100%;height:270px;overflow:clip;overflow-clip-margin:40px;pointer-events:none}
/* One flat picture per strip, with the light, the round corners and the shadow painted as gradients. Firefox makes a new mask
   and a new blur for every strip in every frame when a turning box has overflow, border-radius or box-shadow. */
.fg-fan-strip{--paper:#f6f4ee;--end:color-mix(in srgb,#14100c calc(var(--dim,.05)*100%),var(--paper));position:absolute;left:50%;bottom:6px;width:74px;height:244px;margin-left:-37px;background:linear-gradient(100deg,#fff3,#fff0 34%) 0 0/100% 239px,linear-gradient(rgb(20 16 12/var(--dim,.05)) 0 0) 0 0/100% 239px,linear-gradient(var(--paint) 0 104px,var(--paper) 0 107px,color-mix(in oklab,var(--paint),#fff 26%) 0 128px,var(--paper) 0 131px,color-mix(in oklab,var(--paint),#fff 48%) 0 152px,var(--paper) 0 155px,color-mix(in oklab,var(--paint),#fff 68%) 0 176px,var(--paper) 0 179px,color-mix(in oklab,var(--paint),#fff 84%) 0 198px,var(--paper) 0) 0 0/100% 239px,radial-gradient(circle at 100% 0,var(--end) 4.5px,#0000 5.2px) 0 100%/5px 5px,radial-gradient(circle at 0 0,var(--end) 4.5px,#0000 5.2px) 100% 100%/5px 5px,linear-gradient(var(--end) 0 0) 50% 100%/64px 5px;background-repeat:no-repeat;transform-origin:50% calc(100% - 23px);cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent;will-change:transform}
.fg-fan-strip::before{content:"";position:absolute;right:100%;top:4px;bottom:7px;width:11px;background:radial-gradient(circle at 100% 100%,#0006,#0002 5px,#0000 11px) 0 0/11px 11px,linear-gradient(270deg,#0006,#0002 5px,#0000) 0 11px/11px calc(100% - 22px),radial-gradient(circle at 100% 0,#0006,#0002 5px,#0000 11px) 0 100%/11px 11px;background-repeat:no-repeat;pointer-events:none}
.fg-fan span{position:absolute;z-index:1;left:7px;top:8px;right:5px;font-size:10.5px;font-weight:560;line-height:1.15;overflow-wrap:anywhere;color:#fff;color:oklch(from var(--paint) clamp(.24,(.66 - l)*999,.98) .02 h);user-select:none;-webkit-user-select:none}
.fg-fan input{position:absolute;inset:0;margin:0;opacity:0;pointer-events:none}
.fg-fan-strip:has(:focus-visible){outline:2px solid #14151a;outline-offset:2px}
/* The colours are what is being chosen, so forced colours leave them alone. */
@media (forced-colors:active){.fg-fan-deck{forced-color-adjust:none}.fg-fan-strip:has(:focus-visible){outline-color:Highlight}}
.fg-fan b{position:absolute;z-index:100;left:50%;bottom:20px;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:linear-gradient(#0000 7.6px,#2b2a28 0 10.4px,#0000 0) center/12px 18px no-repeat,conic-gradient(from 20deg,#8f8d88,#efeeea 12%,#a3a19c 25%,#74726d 38%,#d8d6d1 52%,#8d8b86 64%,#f3f2ee 77%,#8a8883 90%,#8f8d88);box-shadow:0 0 0 1px #56534e,0 1px 2px 1px #0005;rotate:-24deg}
.fg-fan output{margin-top:18px;font-size:20px;font-weight:600;letter-spacing:-.02em}
.fg-fan:disabled{opacity:.45}
.fg-fan:disabled .fg-fan-strip{cursor:not-allowed}
`;
