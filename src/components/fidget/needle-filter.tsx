"use client";
import { useRef, useState, type CSSProperties } from "react";
import { useReset, useValue } from "@/lib/fidget";

export interface NeedleItem {
  id: string;
  label: string;
  /** Small text on the right. */
  detail?: string;
  /** Makes the label a link. */
  href?: string;
  /** The filters this card is notched for. */
  tags: string[];
}

export interface NeedleFilterProps {
  /** What the cards are, such as "Walks". */
  label: string;
  /** One hole for each. Two to five short words. */
  filters: string[];
  /** The cards. They all stay in view as edges, so keep it to about a dozen. */
  items: NeedleItem[];
  /** Controlled filters that are on. A card has to be notched for all of them. */
  value?: string[];
  /** Filters that are on at the start. Default none. */
  defaultValue?: string[];
  /** Called with the filters that are on. */
  onChange?: (on: string[]) => void;
  className?: string;
}

const [ROW, EDGE, REST] = [52, 8, 34];
const NONE: string[] = [];

/** Filters for edge-notched cards. A needle goes through the holes, and the cards notched there stay behind when it lifts the rest. */
export function NeedleFilter({ label, filters, items, value, defaultValue = NONE, onChange, className }: NeedleFilterProps) {
  const [on, set] = useValue(value, defaultValue, onChange);
  const root = useRef<HTMLDivElement>(null);
  useReset(root, () => value === undefined && set(defaultValue));
  // Cards wait for the needle to arrive. When it leaves they are free at once.
  const [going, setGoing] = useState(false);
  const fits = (it: NeedleItem) => on.every((f) => it.tags.includes(f));
  const caught = items.filter((it) => !fits(it)).length;
  const last = items.findLastIndex((it) => !fits(it));
  const bottom = caught < items.length ? items.findLastIndex(fits) : last;
  let [up, down] = [0, 0];
  return (
    <div ref={root} className={`fg-needle ${className ?? ""}`} data-going={going || undefined} style={{ "--fg-needle-n": filters.length } as CSSProperties}>
      <style href="fg-needle" precedence="fidget">{css}</style>
      <fieldset>
        <legend>{label}</legend>
        {filters.map((f) => (
          <label key={f}>
            <span>{f}</span>
            <input
              type="checkbox"
              checked={on.includes(f)}
              onChange={(e) => {
                setGoing(e.target.checked);
                set(e.target.checked ? [...on, f] : on.filter((x) => x !== f));
              }}
            />
            <i aria-hidden="true" />
          </label>
        ))}
      </fieldset>
      <p role="status">{on.length ? `${items.length - caught} of ${items.length}` : `All ${items.length}`}</p>
      <ul role="list" aria-label={label} style={{ height: items.length * ROW + REST }}>
        {items.map((it, i) => {
          const fit = fits(it);
          const y = fit ? (caught ? caught * EDGE + REST : 0) + down++ * ROW : up++ * EDGE;
          return (
            <li
              key={it.id}
              // Only its edge shows, so nothing on it can be read or pressed.
              inert={!fit}
              data-caught={!fit || undefined}
              data-last={i === last || undefined}
              data-bottom={i === bottom || undefined}
              style={{ transform: `translateY(${y}px)`, zIndex: fit ? items.length + i : i, "--fg-needle-i": i } as CSSProperties}
            >
              <span className="fg-needle-holes" aria-hidden="true">
                {filters.map((f) => (
                  <span key={f} data-cut={it.tags.includes(f) || undefined} data-on={on.includes(f) || undefined} />
                ))}
              </span>
              <span className="fg-needle-text">
                {it.href ? <a href={it.href}>{it.label}</a> : <span>{it.label}</span>}
                {it.detail && <small>{it.detail}</small>}
                <span className="fg-needle-tags">{it.tags.join(", ")}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const css = `
.fg-needle{position:relative;width:440px;max-width:100%;color:#1a1b1e;font-size:16px;line-height:1.3}
.fg-needle fieldset{display:grid;grid-template-columns:repeat(var(--fg-needle-n),minmax(0,1fr));align-items:end;margin:0;padding:0;border:0}
.fg-needle legend{padding:0;padding-block-end:12px;padding-inline-end:76px;font-size:20px;font-weight:600;letter-spacing:-.015em}
.fg-needle p{position:absolute;top:3px;inset-inline-end:0;margin:0;font-size:15px;font-variant-numeric:tabular-nums;opacity:.72}
.fg-needle label{position:relative;display:grid;justify-items:center;gap:8px;min-height:44px;padding-bottom:16px;font-size:15px;text-align:center;overflow-wrap:anywhere;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-needle input{appearance:none;box-sizing:border-box;width:20px;height:20px;margin:0;border:1.5px solid #1a1b1ea6;border-radius:50%;background:#fff;cursor:inherit;transition:background-color .15s,border-color .15s,translate .2s cubic-bezier(.23,1,.32,1)}
.fg-needle input:checked{translate:0 5px;border-color:#17181b;background:#17181b}
.fg-needle input:focus-visible{outline:2px solid #1a1b1e;outline-offset:3px}
@media (hover:hover){.fg-needle label:hover input:not(:checked){background:#1a1b1e1f}}
.fg-needle label:has(:checked){font-weight:600}
/* The needle from its head down to the first card, which hides the rest of it. */
.fg-needle i{position:absolute;left:50%;bottom:-10px;width:4px;height:24px;margin-left:-2px;border-radius:2px;background:linear-gradient(90deg,#55585e,#c9cbcf 40%,#4a4d52);transform:scaleY(0);transform-origin:top;transition:transform .12s}
.fg-needle label:has(:checked) i{transform:none}
.fg-needle ul{position:relative;margin:0;padding:0;list-style:none}
.fg-needle li{box-sizing:border-box;position:absolute;top:0;left:0;right:0;height:${ROW + REST - 4}px;border-radius:6px;background:#fff;box-shadow:0 0 0 1px #17181b26,0 1px 0 #fff inset,0 -2px 5px -2px #17181b26;transition:transform .44s cubic-bezier(.23,1,.32,1),background-color .3s,z-index 0s}
.fg-needle[data-going] li{transition-delay:.38s}
.fg-needle[data-going] li[data-caught]{transition-delay:.28s}
.fg-needle li[data-bottom]{box-shadow:0 0 0 1px #17181b26,0 1px 0 #fff inset,0 -2px 5px -2px #17181b26,0 18px 24px -18px #17181b80}
.fg-needle-holes{position:absolute;inset:0;display:grid;grid-template-columns:repeat(var(--fg-needle-n),minmax(0,1fr));justify-items:center;border-radius:inherit;overflow:hidden;pointer-events:none}
.fg-needle-holes>span{position:relative;width:11px;height:100%}
/* A whole hole, or one that has been clipped open to the edge. */
.fg-needle-holes>span::before{content:"";position:absolute;top:7px;left:0;width:11px;height:11px;border-radius:50%;background:linear-gradient(#3b3c40,#6f7075)}
.fg-needle-holes>span[data-cut]::before{top:-1px;left:-2px;width:15px;height:19px;border-radius:0;clip-path:path("M0 0H15L13 6V13.5A5.5 5.5 0 0 1 2 13.5V6Z")}
/* It comes out of the hole and runs down in front of the card, to behind the next one. */
.fg-needle-holes>span::after{content:"";position:absolute;top:12px;left:3.5px;width:4px;height:${ROW - 6}px;border-radius:2px;background:linear-gradient(90deg,#55585e,#c9cbcf 40%,#4a4d52);box-shadow:3px 1px 2px #17181b4d;transform:scaleY(0);transform-origin:top;opacity:0;transition:transform .1s linear,opacity 0s .1s}
.fg-needle li[data-caught] [data-on]::after{transform:none;opacity:1;transition:transform .09s linear calc(.06s + var(--fg-needle-i)*.03s),opacity 0s calc(.06s + var(--fg-needle-i)*.03s)}
.fg-needle li[data-last] [data-on]::after{height:18px;border-radius:2px 2px 2px 2px/2px 2px 9px 9px}
/* Through a notch it only passes, and is gone with the cards it lifts. */
.fg-needle li:not([data-caught]) [data-on]::after{animation:fg-needle-pass .34s linear calc(.06s + var(--fg-needle-i)*.03s) both}
@keyframes fg-needle-pass{0%{opacity:1;transform:scaleY(0)}28%,72%{opacity:1;transform:none}100%{opacity:1;transform:scaleY(0)}}
.fg-needle-text{position:absolute;left:16px;right:16px;top:23px;display:flex;align-items:baseline;gap:16px;transition:opacity .16s}
.fg-needle li[data-caught] .fg-needle-text{opacity:0;transition-delay:.26s}
.fg-needle li[data-caught]{background-color:#e4e4e2}
.fg-needle-text>:first-child{flex:1;min-width:0;overflow:hidden;font-weight:550;text-overflow:ellipsis;white-space:nowrap}
.fg-needle a{color:inherit;text-underline-offset:3px}
.fg-needle a:focus-visible{outline:2px solid #1a1b1e;outline-offset:3px;border-radius:2px}
.fg-needle small{flex:none;font-size:14px;opacity:.74}
.fg-needle-tags{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.fg-needle :is(li,i,input,.fg-needle-text,.fg-needle-holes>span)::after,.fg-needle :is(li,i,input,.fg-needle-text){transition:none!important;animation:none!important}}
@media (forced-colors:active){.fg-needle input:checked{background:Highlight}}
`;
