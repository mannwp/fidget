"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { calm, clamp, fit, lerp, spring, useLoop, type Spring } from "@/lib/fidget";

export interface ZipItem {
  /** The question. Each one has to be different, so an open row stays open when the list changes. */
  title: string;
  content: ReactNode;
}

export interface ZipAccordionProps {
  /** Questions and answers, top to bottom. */
  items: ZipItem[];
  /** Which one starts open, counted from 0. None when left out. */
  defaultOpen?: number;
  /** Heading level of the titles, so they fit your page. Default 3. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** Colour of the cloth on both sides of the teeth. Default a blue that follows your text colour, for light and dark pages. */
  tape?: string;
  className?: string;
}

/** An accordion where the line under each question is a zip. Opening one runs the slider across and the teeth let go. */
export function ZipAccordion({ items, defaultOpen, level = 3, tape = "color-mix(in srgb,currentColor 24%,#35496b)", className }: ZipAccordionProps) {
  return (
    <div className={`fg-zip ${className ?? ""}`}>
      <style href="fg-zip" precedence="fidget">{css}</style>
      {items.map((item, i) => <Row key={item.title} {...item} start={i === defaultOpen} level={level} tape={tape} />)}
    </div>
  );
}

const PAD = 16;
// Extra room below for the pull tab.
const TAB = 10;
const PITCH = 5.4;

function Row({ title, content, start, level, tape }: ZipItem & { start: boolean; level: number; tape: string }) {
  const id = useId();
  const [open, setOpen] = useState(start);
  // React only writes these once. After that the loop owns them.
  const [first] = useState(start ? undefined : { height: 0, visibility: "hidden" as const });
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<Spring>({ x: start ? 1 : 0, v: 0 });
  const tab = useRef<Spring>({ x: 0, v: 0 });
  const Heading = `h${level}` as "h3";

  const wake = useLoop(
    root,
    (dt) => {
      const moving = spring(slider.current, open ? 1 : 0, 52, 13.4, dt, 0.0008);
      // The pull tab trails behind the slider and swings to rest.
      return spring(tab.current, clamp(slider.current.v * 0.42, -1.1, 1.1), 150, 9, dt, 0.004) || moving;
    },
    () => {
      const [p, body] = [panel.current!, inner.current!];
      const s = clamp(slider.current.x, 0, 1);
      const w = p.offsetWidth;
      const c = canvas.current!;
      const { color, direction } = getComputedStyle(c);
      const rtl = direction === "rtl";
      const full = body.offsetHeight;
      // The teeth part along a slope behind the slider. It is long while moving and short once open.
      const run = lerp(w * 0.55, Math.min(56, w * 0.2), s);
      const tip = lerp(9, w - 9, s);
      const at = (x: number) => (s > 0 ? full * smooth((tip - x) / run) : 0);
      p.style.visibility = s > 0 ? "visible" : "hidden";
      p.style.height = s === 1 ? "auto" : `${at(0)}px`;
      const edge = Array.from({ length: 25 }, (_, i) => {
        const x = (i / 24) * w;
        return `${(rtl ? w - x : x).toFixed(1)}px ${Math.max(0, at(x) - 1).toFixed(1)}px`;
      });
      body.style.clipPath = s > 0 && s < 1 ? `polygon(${rtl ? `${w}px 0,0 0` : `0 0,${w}px 0`},${edge.reverse().join()})` : "none";

      c.style.height = `${(s > 0 ? full : 0) + PAD * 2 + TAB}px`;
      const f = fit(c);
      if (!f) return;
      const { g, h } = f;
      g.clearRect(0, 0, f.w, h);
      g.translate(PAD, PAD);
      // Cloth.
      g.strokeStyle = color;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(0, -4.5);
      g.lineTo(w, -4.5);
      g.stroke();
      g.beginPath();
      for (let x = 0; x <= w; x += 3) g.lineTo(x, at(x) + 4.5);
      g.lineTo(w, at(w) + 4.5);
      g.stroke();
      // Teeth. Closed they sit in each other's gaps.
      for (let x = PITCH / 2; x < w; x += PITCH) tooth(g, x, -1.6, 0, 1);
      for (let x = PITCH; x < w; ) {
        const slope = at(x + 0.5) - at(x - 0.5);
        tooth(g, x, at(x) + 1.6, Math.atan(slope), -1);
        x += PITCH / Math.hypot(1, slope);
      }
      pull(g, tip, tab.current.x);
    },
  );

  // Brushing past makes the pull tab swing, so it is clear what opens the row.
  const nudge = (by: string) => {
    if (by !== "mouse" || calm()) return;
    tab.current.v = open ? 5.4 : -5.4;
    wake();
  };

  return (
    <div ref={root} className="fg-zip-row" data-open={open || undefined}>
      <Heading className="fg-zip-head">
        <button type="button" className="fg-zip-ask" id={`${id}t`} aria-expanded={open} aria-controls={`${id}p`} onClick={() => setOpen(!open)} onPointerEnter={(e) => nudge(e.pointerType)}><span>{title}</span></button>
      </Heading>
      <div className="fg-zip-line">
        <canvas ref={canvas} aria-hidden="true" style={{ color: tape }} onTransitionEnd={wake} />
        <div ref={panel} id={`${id}p`} role="region" aria-labelledby={`${id}t`} style={first}>
          <div ref={inner} className="fg-zip-body">{content}</div>
        </div>
      </div>
    </div>
  );
}

const smooth = (t: number) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));

/** One metal tooth, reaching down (1) or up (-1) from its cloth. */
function tooth(g: CanvasRenderingContext2D, x: number, y: number, turn: number, way: number) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.fillStyle = "#5d6470";
  g.fillRect(-1.6, way > 0 ? -3.4 : -2.4, 3.2, 5.8);
  g.fillStyle = "#bfc5ce";
  g.fillRect(-1.6, way > 0 ? -3.4 : -2.4, 2.1, 4.9);
  g.restore();
}

/** The slider with its pull tab. */
function pull(g: CanvasRenderingContext2D, x: number, swing: number) {
  g.save();
  g.translate(x, 0);
  g.shadowColor = "#0006";
  g.shadowBlur = 4;
  g.shadowOffsetY = 2;
  const shine = g.createLinearGradient(-8, 0, 8, 0);
  for (const [at, c] of [[0, "#7c838e"], [0.3, "#f4f6f8"], [0.55, "#b4bac3"], [1, "#6a717c"]] as const) shine.addColorStop(at, c);
  g.fillStyle = shine;
  g.beginPath();
  g.roundRect(-8, -9, 16, 18, [6, 3, 3, 6]);
  g.fill();
  g.rotate(swing);
  g.beginPath();
  g.roundRect(-4, -2, 8, 17, 3.5);
  g.roundRect(-1.6, 6.5, 3.2, 5, 1.6);
  g.fill("evenodd");
  g.restore();
}

const css = `
.fg-zip{width:520px;max-width:100%}
.fg-zip-row{position:relative;padding-bottom:12px}
.fg-zip-head{margin:0;font:inherit}
.fg-zip-ask{appearance:none;display:block;width:100%;min-height:56px;padding:16px 0 20px;border:0;background:none;color:inherit;font:inherit;font-size:18px;font-weight:560;line-height:1.35;text-align:start;overflow-wrap:anywhere;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-zip-ask::after{content:"";position:absolute;inset:0 0 auto;height:calc(100% - 4px)}
.fg-zip-row[data-open]>.fg-zip-head>.fg-zip-ask::after{display:none}
.fg-zip-ask:focus-visible{outline:none}
.fg-zip-ask:focus-visible span{outline:2px solid currentColor;outline-offset:5px;border-radius:3px}
.fg-zip-line{position:relative;min-height:1px}
.fg-zip-line>canvas{position:absolute;left:-${PAD}px;top:-${PAD}px;width:calc(100% + ${PAD * 2}px);height:${PAD * 2 + TAB}px;pointer-events:none;transition:color .01s}
.fg-zip-line>canvas:dir(rtl){transform:scaleX(-1)}
.fg-zip-body{padding:22px 0 26px;padding-inline-end:64px;overflow-wrap:anywhere;font-size:16px;line-height:1.55;text-wrap:pretty}
`;
