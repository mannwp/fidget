"use client";
import { useRef, type MouseEvent, type ReactNode } from "react";
import { calm, clamp, fit, lerp, spring, useLoop, useValue, type Spring } from "@/lib/fidget";

export interface ForeEdgeProps {
  /** Accessible name, such as "Search results pages". */
  label: string;
  /** How many pages there are. */
  pages: number;
  /** Controlled page, counted from 1. */
  page?: number;
  /** Starting page when uncontrolled. Default 1. */
  defaultPage?: number;
  /** Called with the next page. */
  onChange?: (page: number) => void;
  /** Address of a page. With it the numbers are links, without it they are buttons. */
  href?: (page: number) => string;
  /** What screen readers hear, for the arrows and each number. Default "Previous page", "Next page" and "Page". */
  words?: { previous: string; next: string; page: string };
  /** Colour of the binding. Default red. */
  cover?: string;
  className?: string;
}

const WORDS = { previous: "Previous page", next: "Next page", page: "Page" };

/** Pagination on an open book, seen from the edge. Leaves turn from the right stack to the left one, so you see how far in you are. */
export function ForeEdge({ label, pages, page, defaultPage = 1, onChange, href, words = WORDS, cover = "#d8402a", className }: ForeEdgeProps) {
  const count = Math.max(1, Math.floor(pages) || 1);
  const [raw, set] = useValue(page, defaultPage, onChange);
  const now = clamp(Math.round(raw) || 1, 1, count);
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const read = useRef<Spring>({ x: (now - 1) / count, v: 0 });
  const air = useRef<{ t: number; way: 1 | -1 }[]>([]);
  const last = useRef(now);

  useLoop(
    root,
    (dt) => {
      const gone = now - last.current;
      last.current = now;
      if (gone && !calm()) {
        // A long jump takes a few leaves together, one just behind the other.
        const n = Math.min(5, Math.abs(gone));
        for (let i = 0; i < n && air.current.length < 14; i++) air.current.push({ t: -i * 0.13, way: gone > 0 ? 1 : -1 });
      }
      for (const leaf of air.current) leaf.t += dt / 0.46;
      air.current = calm() ? [] : air.current.filter((leaf) => leaf.t < 1);
      return spring(read.current, (now - 1) / count, 60, 15, dt, 0.0004) || air.current.length > 0;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      g.clearRect(0, 0, w, h);
      const ink = getComputedStyle(g.canvas).color;
      const cx = w / 2;
      const base = h - 9;
      const wide = w / 2 - 14;
      const thick = clamp(5 + Math.sqrt(count) * 2.1, 8, 36);
      const lines = Math.min(count, Math.round(thick / 1.7));
      const left = clamp(read.current.x, 0, 1) * thick;

      // Follows one leaf from the fold, over the swell beside it, to the outer edge.
      const leaf = (side: number, up: number, back = false) => {
        const x = (d: number) => cx + side * d;
        const swell = Math.min(1, wide / 130);
        const rise = Math.min(1, up / 9); // The lowest leaves lie flat on the cover.
        const p: [number, number][] = [[1, base - up * 0.2], [2, base - up * 0.7 - 5 * rise], [12, base - up - 8 * rise], [32 * swell, base - up - 6 * rise], [64 * swell, base - up - 3 * rise], [wide * 0.62, base - up], [wide - up * 0.35, base - up]];
        if (back) p.reverse();
        const at = p.map(([d, y]) => [x(d), y] as const);
        if (back) g.lineTo(...at[0]);
        else g.moveTo(...at[0]);
        g.bezierCurveTo(...at[1], ...at[2], ...at[3]);
        g.bezierCurveTo(...at[4], ...at[5], ...at[6]);
      };

      const shadow = g.createLinearGradient(0, base, 0, h);
      shadow.addColorStop(0, "#00000040");
      shadow.addColorStop(1, "#0000");
      g.fillStyle = shadow;
      g.beginPath();
      g.ellipse(cx, base + 3, wide + 10, 6, 0, 0, 7);
      g.fill();
      g.fillStyle = cover;
      g.beginPath();
      g.roundRect(cx - wide - 7, base, wide * 2 + 14, 4, 2);
      g.fill();
      g.fillStyle = "#ffffff30";
      g.fillRect(cx - wide - 6, base, wide * 2 + 12, 0.8);

      for (const side of [-1, 1]) {
        const tall = side < 0 ? left : thick - left;
        if (tall < 0.3) continue;
        const paper = g.createLinearGradient(cx, 0, cx + side * wide, 0);
        paper.addColorStop(0, "#8f9094");
        paper.addColorStop(0.1, "#dcdcdb");
        paper.addColorStop(0.3, "#fbfbfa");
        paper.addColorStop(1, "#efefee");
        g.fillStyle = paper;
        g.beginPath();
        leaf(side, 0);
        leaf(side, tall, true);
        g.closePath();
        g.fill();
        // Every leaf keeps its place in the stack, so the lines stay still while the top moves.
        g.strokeStyle = "#55565b";
        g.lineWidth = 0.7;
        for (let i = 1; i * (thick / lines) < tall - 0.4; i++) {
          g.globalAlpha = 0.34 + 0.22 * ((i * 7) % 5) * 0.25;
          g.beginPath();
          leaf(side, i * (thick / lines));
          g.stroke();
        }
        g.globalAlpha = 1;
        g.strokeStyle = ink;
        g.lineWidth = 1;
        g.beginPath();
        leaf(side, tall);
        g.stroke();
      }

      for (const { t, way } of air.current) {
        if (t <= 0) continue;
        // Gravity: slow over the top, quicker as it falls.
        const u = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
        const turn = Math.PI * (way > 0 ? u : 1 - u);
        const bow = Math.sin(turn);
        const from = base - lerp(thick - left, left, turn / Math.PI) - 4 * (1 - bow);
        // The fold leads and the free edge drags behind through the air.
        const lead = turn + way * bow * 0.55;
        const tip = turn - way * bow * 0.3;
        const reach = wide - 6 - bow * wide * 0.1;
        const tall = Math.min(0.72, (h - 34) / wide);
        g.beginPath();
        g.moveTo(cx, base - 3);
        g.bezierCurveTo(cx + Math.cos(lead) * reach * 0.3, from - Math.sin(lead) * reach * 0.36 * tall - 6, cx + Math.cos(lead) * reach * 0.62, from - Math.sin(lead) * reach * 1.02 * tall, cx + Math.cos(tip) * reach, from - Math.sin(tip) * reach * tall);
        g.globalAlpha = Math.min(1, t * 12, (1 - t) * 12);
        g.lineCap = "round";
        g.strokeStyle = ink;
        g.lineWidth = 1.2;
        g.stroke();
        g.globalAlpha = 1;
      }
    },
  );

  const go = (to: number, inside: ReactNode, name: string, extra: object = {}) => {
    const off = to < 1 || to > count;
    const all = {
      ...extra,
      "aria-label": name,
      "aria-disabled": off || undefined,
      onClick: (e: MouseEvent) => {
        // A new tab or window leaves this page where it is.
        if (!off && !e.metaKey && !e.ctrlKey && !e.shiftKey) set(to);
      },
    };
    // A link without an address loses the focus, so at either end it says itself what it is.
    return href ? <a {...all} {...(off ? { role: "link", tabIndex: 0 } : { href: href(to) })}>{inside}</a> : <button {...all} type="button">{inside}</button>;
  };
  const arrow = <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return (
    <nav ref={root} aria-label={label} className={`fg-edge ${className ?? ""}`}>
      <style href="fg-edge" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <ul>
        <li key="back" className="fg-edge-back">{go(now - 1, arrow, words.previous)}</li>
        {slots(count, now).map((n, i) => (
          <li key={n || `gap${i}`}>{n ? go(n, n, `${words.page} ${n}`, { "aria-current": n === now ? "page" : undefined }) : <span aria-hidden="true">…</span>}</li>
        ))}
        <li key="on">{go(now + 1, arrow, words.next)}</li>
      </ul>
    </nav>
  );
}

/** Seven places at most, always as many, so the arrows stay put. A 0 is a gap. */
function slots(count: number, now: number) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const mid = clamp(now, 4, count - 3);
  return [1, mid > 4 ? 0 : 2, mid - 1, mid, mid + 1, mid < count - 3 ? 0 : count - 1, count];
}

const css = `
.fg-edge{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:14px;width:400px;max-width:100%;container-type:inline-size}
.fg-edge canvas{width:min(100%,340px);height:128px;margin-top:-52px;pointer-events:none}
.fg-edge:dir(rtl) canvas,.fg-edge:dir(rtl) svg{transform:scaleX(-1)}
.fg-edge ul{display:flex;justify-content:center;width:100%;margin:0;padding:0;list-style:none}
.fg-edge li{flex:0 1 44px;min-width:0;margin:0}
.fg-edge-back svg{rotate:180deg}
.fg-edge :is(a,button,span){appearance:none;display:grid;place-items:center;box-sizing:border-box;width:100%;height:44px;margin:0;padding:0;border:0;border-radius:9px;background:none;color:inherit;font:inherit;font-size:16px;font-variant-numeric:tabular-nums;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-edge span{opacity:.6;cursor:default}
.fg-edge [aria-current]{font-weight:660;background:color-mix(in srgb,currentColor 11%,#0000)}
.fg-edge [aria-disabled]{opacity:.32;cursor:default}
.fg-edge :is(a,button):focus-visible{outline:2px solid currentColor;outline-offset:-2px}
@media (hover:hover){.fg-edge :is(a,button):not([aria-disabled],[aria-current]):hover{background:color-mix(in srgb,currentColor 6%,#0000)}}
@container (max-width:340px){.fg-edge :is(a,button,span){font-size:14px}}
@media (forced-colors:active){.fg-edge [aria-current]{outline:2px solid;outline-offset:-3px}}
`;
