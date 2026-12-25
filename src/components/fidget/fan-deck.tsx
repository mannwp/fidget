"use client";
import { useId, useRef, type CSSProperties } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";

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

/** A colour picker cut like a painter's fan deck. The strips turn on one rivet and drag each other along. */
export function FanDeck({ label, colors, value, defaultValue, onChange, name, disabled, className }: FanDeckProps) {
  const first = defaultValue ?? colors[0]?.name;
  const [now, set] = useValue(value, first, onChange);
  const own = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const strips = useRef<(HTMLLabelElement | null)[]>([]);
  // The chosen strip lies on top of the deck. A copy of it fades in there, so no strip ever jumps through the others.
  const tops = useRef<(HTMLDivElement | null)[]>([]);
  const shown = useRef<Spring[]>([]);
  const turns = useRef<Spring[]>([]);
  const lifts = useRef<Spring[]>([]);
  const open = useRef(false);
  const over = useRef(-1);
  const picked = Math.max(0, colors.findIndex((c) => c.name === now));
  useReset(root, () => set(first));

  const place = (i: number) => {
    const mid = (colors.length - 1) / 2;
    // The full fan always covers the same angle. Closed, the edges still show, as a deck in the hand does.
    return (i - mid) * (open.current ? 104 / Math.max(colors.length - 1, 6) : 3.1);
  };
  const wake = useLoop(
    root,
    (dt) => {
      let moving = false;
      for (let i = 0; i < colors.length; i++) {
        const t = (turns.current[i] ??= { x: place(i), v: 0 });
        const l = (lifts.current[i] ??= { x: i === picked ? 1 : 0, v: 0 });
        // Strips further from the chosen one are pulled by more paper, so they set off later.
        const far = Math.abs(i - picked);
        moving = spring(t, place(i), 150 / (1 + far * 0.22), 17 / (1 + far * 0.09), dt, 0.01) || moving;
        moving = spring(l, i === picked ? 1 : i === over.current ? 0.42 : 0, 260, 21, dt, 0.002) || moving;
        moving = spring((shown.current[i] ??= { x: +(i === picked), v: 0 }), +(i === picked), 420, 41, dt, 0.004) || moving;
      }
      return moving;
    },
    () => {
      for (const list of [strips.current, tops.current])
        list.forEach((el, i) => {
          const [t, l] = [turns.current[i], lifts.current[i]];
          if (!el || !t || !l) return;
          if (el instanceof HTMLDivElement) {
            const seen = clamp(shown.current[i].x, 0, 1);
            // A copy nobody can see would still cost a layer.
            el.style.visibility = seen ? "visible" : "hidden";
            if (!seen) return;
            el.style.opacity = seen.toFixed(3);
          }
          el.style.transform = `rotate(${t.x.toFixed(3)}deg) translateY(${(-l.x * 13).toFixed(2)}px)`;
        });
    },
  );
  const spread = (to: boolean) => {
    open.current = to || !!root.current?.querySelector(":focus-visible");
    if (!to) over.current = -1;
    wake();
  };
  // Each strip faces the light a little differently, so the fan is shaded from one side to the other. It is the same
  // open and shut: only moving a strip is cheap, painting it again is not.
  const dim = (i: number) => ((i - (colors.length - 1) / 2) / Math.max(colors.length - 1, 6)) * 0.095 + 0.05;
  // The place is set here too, so the deck is right before the first frame.
  const lie = (i: number, c: FanColor) => ({ "--paint": c.color, "--dim": dim(i).toFixed(3), transform: `rotate(${(i - (colors.length - 1) / 2) * 3.1}deg) translateY(${i === picked ? -13 : 0}px)` }) as CSSProperties;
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
            <input type="radio" name={name ?? own} value={c.name} checked={i === picked} onChange={() => set(c.name)} />
            <span>{c.name}</span>
            <i />
          </label>
        ))}
        {colors.map((c, i) => (
          <div
            key={c.name}
            ref={(el) => {
              tops.current[i] = el;
            }}
            aria-hidden="true"
            className="fg-fan-strip fg-fan-top"
            data-on={i === picked || undefined}
            style={{ ...lie(i, c), opacity: +(i === picked), visibility: i === picked ? "visible" : "hidden" }}
            onPointerEnter={enter(i)}
          >
            <span>{c.name}</span>
            <i />
          </div>
        ))}
        <b aria-hidden="true" />
      </div>
      <output aria-hidden="true">{colors[picked]?.name}</output>
    </fieldset>
  );
}

const css = `
.fg-fan{display:grid;justify-items:center;width:400px;max-width:100%;min-width:0;margin:0;padding:0;border:0}
.fg-fan legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.fg-fan-deck{position:relative;width:100%;height:270px;overflow:clip;overflow-clip-margin:40px;pointer-events:none}
.fg-fan-strip{--paper:#f6f4ee;position:absolute;left:50%;bottom:6px;width:74px;height:244px;margin-left:-37px;box-sizing:border-box;overflow:hidden;border-radius:2px 2px 5px 5px;background:var(--paper);box-shadow:-.5px 0 0 #00000038,-1.5px 1px 1.5px #00000024,-7px 5px 12px -5px #00000061;transform-origin:50% calc(100% - 23px);cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent;will-change:transform}
.fg-fan i{position:absolute;inset:0 0 46px;background:linear-gradient(var(--paint) 0 104px,var(--paper) 0 107px,color-mix(in oklab,var(--paint),#fff 26%) 0 128px,var(--paper) 0 131px,color-mix(in oklab,var(--paint),#fff 48%) 0 152px,var(--paper) 0 155px,color-mix(in oklab,var(--paint),#fff 68%) 0 176px,var(--paper) 0 179px,color-mix(in oklab,var(--paint),#fff 84%) 0)}
.fg-fan-strip::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,#fff3,#fff0 34%),rgb(20 16 12/var(--dim,.05));pointer-events:none}
.fg-fan span{position:absolute;z-index:1;left:7px;top:8px;right:5px;font-size:10.5px;font-weight:560;line-height:1.15;color:#fff;color:oklch(from var(--paint) clamp(.24,(.66 - l)*999,.98) .02 h);user-select:none;-webkit-user-select:none}
.fg-fan input{position:absolute;inset:0;margin:0;opacity:0;pointer-events:none}
.fg-fan-top:not([data-on]){pointer-events:none}
.fg-fan:has(:focus-visible) .fg-fan-top[data-on]{outline:2px solid #14151a;outline-offset:2px}
.fg-fan b{position:absolute;z-index:100;left:50%;bottom:20px;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:linear-gradient(#0000 7.6px,#2b2a28 0 10.4px,#0000 0) center/12px 18px no-repeat,conic-gradient(from 20deg,#8f8d88,#efeeea 12%,#a3a19c 25%,#74726d 38%,#d8d6d1 52%,#8d8b86 64%,#f3f2ee 77%,#8a8883 90%,#8f8d88);box-shadow:0 0 0 1px #56534e,0 1px 2px 1px #0005;rotate:-24deg}
.fg-fan output{margin-top:18px;font-size:20px;font-weight:600;letter-spacing:-.02em}
.fg-fan:disabled{opacity:.45}
.fg-fan:disabled .fg-fan-strip{cursor:not-allowed}
`;
