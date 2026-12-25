"use client";
import { useRef } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface MoireKnobProps {
  /** Shown in the middle and read out. */
  label: string;
  /** Controlled value. */
  value?: number;
  /** Starting value when uncontrolled. Default: halfway. */
  defaultValue?: number;
  /** Called with the next value. */
  onChange?: (value: number) => void;
  /** Lowest value. Default 0. */
  min?: number;
  /** Highest value. Default 100. */
  max?: number;
  /** Default 1. */
  step?: number;
  /** Writes the value out. Default: the number itself. */
  format?: (value: number) => string;
  /** Colour of the light behind the discs, as "#rrggbb". Default a warm white. */
  light?: string;
  /** Width in pixels. Default 260. */
  size?: number;
  disabled?: boolean;
  className?: string;
}

const SWEEP = 300; // Degrees between the lowest and the highest value. The gap is at the bottom.

/** A knob made of two discs of fine lines. One turns by a hair, and the light that gets through both swings right round. */
export function MoireKnob({ label, value, defaultValue, onChange, min = 0, max = 100, step = 1, format = String, light = "#ffd9a0", size = 260, disabled, className }: MoireKnobProps) {
  const start = defaultValue ?? min + Math.round((max - min) / 2 / step) * step;
  const [raw, set] = useValue(value, start, onChange);
  const now = clamp(Number.isFinite(raw) ? raw : min, min, max);
  const share = (now - min) / (max - min || 1);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const beam = useRef<Spring>({ x: share, v: 0 });
  const drag = useRef<{ angle: number; share: number } | null>(null);
  useReset(root, () => value === undefined && set(start));

  useLoop(
    root,
    (dt) => spring(beam.current, share, 130, 17, dt, 0.0004),
    () => {
      const c = canvas.current;
      if (c) root.current?.toggleAttribute("data-flat", !shade(c, FRAG, { turn: ((beam.current.x - 0.5) * SWEEP * Math.PI) / 180, light: [1, 3, 5].map((i) => parseInt(light.slice(i, i + 2), 16) / 255) }));
    },
  );

  const angle = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) * 180) / Math.PI;
  };
  const go = (to: number) => {
    // The last step may stop short of the highest value, as it does by keyboard.
    const steps = Math.min(Math.round((clamp(to, 0, 1) * (max - min)) / step), Math.floor((max - min) / step + 1e-9));
    set(+(min + steps * step).toFixed(8));
  };
  return (
    <div
      ref={root}
      className={`fg-moire ${className ?? ""}`}
      style={{ width: size }}
      data-disabled={disabled || undefined}
      onPointerDown={(e) => {
        if (disabled || e.button || !e.isPrimary) return;
        e.preventDefault(); // Someone who has the knob in focus can go on with the keys.
        e.currentTarget.setPointerCapture(e.pointerId);
        const a = angle(e);
        // On the lines the beam comes to the pointer. In the middle it stays, and turning moves it from there.
        const b = root.current!.getBoundingClientRect();
        const far = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) > b.width * 0.22;
        const at = far ? clamp(a / SWEEP + 0.5, 0, 1) : share;
        drag.current = { angle: a, share: at };
        if (far) go(at);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !e.isPrimary) return;
        const a = angle(e);
        // The short way round, so crossing the bottom never jumps from one end to the other.
        d.share = clamp(d.share + (((a - d.angle + 540) % 360) - 180) / SWEEP, 0, 1);
        d.angle = a;
        go(d.share);
      }}
      onPointerUp={(e) => e.isPrimary && (drag.current = null)}
      onPointerCancel={(e) => e.isPrimary && (drag.current = null)}
    >
      <style href="fg-moire" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <input type="range" aria-label={label} aria-valuetext={format(now)} min={min} max={max} step={step} value={now} disabled={disabled} onChange={(e) => set(+e.target.value)} />
      <div className="fg-moire-hub" aria-hidden="true">
        <b>{format(now)}</b>
        <span>{label}</span>
      </div>
    </div>
  );
}

const FRAG = `
uniform float turn;uniform vec3 light;
const float N=96.;
// The share of light one disc lets through at phase x, averaged over w of the pattern, so fine lines never shimmer.
float edge(float x){return floor(x)*.17+min(fract(x),.17);}
float slits(float x,float w){return (edge(x+.085+w*.5)-edge(x+.085-w*.5))/w;}
void main(){
  float px=.75/S;vec2 p=P-R*.5;
  float r=length(p),rim=R.x*.5-19.,hub=R.x*.215;
  float a=atan(p.x,-p.y),swirl=log(max(r,1.)/hub)*5.5;
  float w=max(N/(6.2831853*max(r,1.))*1.15/S,.02)*1.9;
  // One disc has a single line more than the other, so they line up in one place only.
  float under=slits(a/6.2831853*N+swirl,w);
  float over=slits((a-turn)/6.2831853*(N+1.)+turn/6.2831853*N+swirl,w);
  float ring=smoothstep(px,-px,r-rim)*smoothstep(-px,px,r-hub);
  float open=under*over/.17;
  float off=abs(mod(a-turn+3.14159265,6.2831853)-3.14159265);
  float glow=exp(-off*off*5.);
  float fall=mix(1.12,.62,(r-hub)/(rim-hub));
  vec3 lamp=light*light;
  vec3 col=vec3(.010,.011,.014);
  col+=lamp*open*fall*.98;
  col+=lamp*glow*.035;
  // What the room adds: both sets of lines, faintly, in the metal.
  col+=vec3(.026,.028,.034)*(over*.9+under*.45)*(1.1-.5*p.y/rim);
  col*=ring;
  // The scale: a tick for every tenth, longer at the ends and in the middle, lit as the beam goes by.
  float tk=(a*180./3.14159265+150.)/30.,near=floor(tk+.5),span_=abs(tk-near)*30./57.2958*r;
  float major=mod(near,5.)<.5?1.:0.;
  float tick=smoothstep(.95,.35,span_)*step(-.5,near)*step(near,10.5)*smoothstep(-px,px,r-rim-6.)*smoothstep(px,-px,r-rim-mix(10.,13.,major));
  // The middle is turned metal. It has fine rings and throws the light back in two fans.
  float fan=.5+.5*cos(2.*(a+.75)),ringed=hash(vec2(floor(r*S*.7),3.));
  vec3 cap=vec3(.021,.022,.025)+vec3(.085,.088,.095)*fan*fan*fan*(.75+.5*ringed)*smoothstep(0.,hub,r);
  cap+=lamp*exp(-off*off*2.2)*smoothstep(hub*.45,hub,r)*.13;
  cap*=1.-.75*smoothstep(hub-4.2,hub-3.2,r)*smoothstep(hub-1.4,hub-2.4,r);
  col=mix(cap,col,smoothstep(-px,px,r-hub));
  float lip=smoothstep(1.3,.2,abs(r-rim+.8));
  col+=vec3(.16,.17,.19)*lip*(.65-.5*p.y/rim)+lamp*lip*glow*.55;
  float inner=smoothstep(1.2,.2,abs(r-hub));
  col+=vec3(.06)*inner+lamp*inner*glow*.8;
  float body=smoothstep(px,-px,r-rim);
  vec3 bloom=lamp*glow*.10*exp(-max(r-rim,0.)*.5)*(1.-smoothstep(rim,R.x*.5,r));
  col=sqrt(clamp(col,0.,1.));
  vec3 mark=mix(vec3(.36,.37,.40),light*1.05,glow)*tick;
  o=vec4(col*body+(bloom+mark)*(1.-body),max(body,tick*(1.-body)));
}`;

const css = `
.fg-moire{position:relative;aspect-ratio:1;max-width:100%;border-radius:50%;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;color:#fff}
.fg-moire:active{cursor:grabbing}
.fg-moire canvas{position:absolute;inset:0;width:100%;height:100%}
.fg-moire input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.fg-moire:has(:focus-visible){outline:2px solid #fff;outline-offset:5px}
.fg-moire-hub{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:5px;line-height:1;pointer-events:none}
.fg-moire-hub b{font-size:26px;font-weight:600;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.fg-moire-hub span{font-size:13px;opacity:.7;max-width:86px;text-align:center}
.fg-moire[data-disabled]{opacity:.45;cursor:not-allowed}
.fg-moire[data-flat]{background:#1d1f24}
`;
