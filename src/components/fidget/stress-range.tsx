"use client";
import { useRef } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface StressRangeProps {
  /** Accessible name, also shown above the control. */
  label: string;
  /** Lowest value. Default 0. */
  min?: number;
  /** Highest value. Default 100. */
  max?: number;
  /** Distance between values. Default 1. */
  step?: number;
  /** Controlled low and high value. */
  value?: [number, number];
  /** Starting values when uncontrolled. Default: the middle half. */
  defaultValue?: [number, number];
  /** Called with the next low and high value. */
  onChange?: (value: [number, number]) => void;
  /** Formats values. Default: English number format, because the server cannot know the visitor's. */
  format?: (value: number) => string;
  /** Form field name. Both values are sent under it, low first. */
  name?: string;
  disabled?: boolean;
  className?: string;
}

// The rollers never overlap, so equal values still leave this much between their centres.
const [EDGE, GAP] = [16, 42];

/** A range slider that squeezes clear gel between two rollers. Under polarised light the stress shows as colour. */
export function StressRange({ label, min = 0, max = 100, step = 1, value, defaultValue, onChange, format = (v) => v.toLocaleString("en"), name, disabled, className }: StressRangeProps) {
  /** The nearest value the inputs can hold. */
  const snap = (n: number) => {
    const steps = Math.min(Math.round((n - min) / step), Math.floor((max - min) / step + 1e-9));
    return +clamp(min + steps * step, min, max).toFixed(8); // 0.1 steps would otherwise end in a tail of nines
  };
  const first: [number, number] = defaultValue ?? [snap(min + (max - min) / 4), snap(max - (max - min) / 4)];
  const [now, set] = useValue(value, first, onChange);
  const fix = (n: number, or: number) => (Number.isFinite(n) ? clamp(n, min, max) : or);
  const low = fix(Math.min(...now), min);
  const high = fix(Math.max(...now), max);
  const root = useRef<HTMLDivElement>(null);
  const bed = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const part = (n: number) => (n - min) / (max - min || 1);
  const ends = useRef<Spring[]>([low, high].map((n) => ({ x: part(n), v: 0 })));
  const grip = useRef<Spring>({ x: 0, v: 0 });
  // `side` stays open while both rollers are equally near, until the pointer shows which way it goes.
  const drag = useRef<{ id: number; side: 0 | 1 | null; from: number; off: number } | null>(null);
  useReset(root, () => value === undefined && set(first));

  const wake = useLoop(
    root,
    (dt) => {
      const [a, b] = ends.current;
      let moving = spring(a, part(low), 420, 32, dt, 0.0005);
      moving = spring(b, part(high), 420, 32, dt, 0.0005) || moving;
      return spring(grip.current, drag.current ? 1 : 0, 260, 20, dt, 0.004) || moving;
    },
    () => {
      const c = canvas.current;
      if (!c) return;
      const run = c.offsetWidth - EDGE * 2 - GAP;
      const [a, b] = ends.current.map((s, i) => EDGE + clamp(s.x, 0, 1) * run + i * GAP);
      const free = Math.max(0, b - a - GAP) / Math.max(1, run);
      const drawn = shade(c, FRAG, { at: [a, b], load: 0.1 + 1.95 * (1 - free) ** 2.2 + grip.current.x * 0.12 });
      bed.current!.toggleAttribute("data-flat", !drawn);
      bed.current!.style.setProperty("--a", `${a}px`);
      bed.current!.style.setProperty("--b", `${b}px`);
    },
  );

  const move = (side: 0 | 1, to: number) => {
    const n = snap(to);
    const next: [number, number] = side ? [low, Math.max(low, n)] : [Math.min(high, n), high];
    // A new pair with the same numbers would count as a change.
    set(next[0] === low && next[1] === high ? now : next);
  };
  /** A focus given by script counts as a keyboard one, so the pointer leaves a mark that hides the ring. */
  const take = (side: 0 | 1) => {
    inputs.current[side]?.focus({ preventScroll: true });
    bed.current!.setAttribute("data-mouse", "");
  };
  const drop = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    wake();
  };
  const track = () => {
    const b = bed.current!.getBoundingClientRect();
    // Inside a page with CSS zoom, the box and the pointer count in different pixels.
    const z = b.width / bed.current!.offsetWidth || 1;
    const run = bed.current!.offsetWidth - EDGE * 2 - GAP;
    return { x: (e: React.PointerEvent) => (e.clientX - b.left) / z, run, at: [low, high].map((n, i) => EDGE + part(n) * run + i * GAP) };
  };
  return (
    <div ref={root} role="group" aria-label={label} data-disabled={disabled || undefined} className={`fg-stress ${className ?? ""}`}>
      <style href="fg-stress" precedence="fidget">{css}</style>
      <div className="fg-stress-top" aria-hidden="true">
        <span>{label}</span>
        <span>{format(low)} – {format(high)}</span>
      </div>
      <div
        ref={bed}
        className="fg-stress-bed"
        onKeyDown={() => bed.current!.removeAttribute("data-mouse")}
        onBlur={() => bed.current!.removeAttribute("data-mouse")}
        onPointerDown={(e) => {
          if (disabled || drag.current || e.button) return;
          // Keeps the focus this hands to the input.
          e.preventDefault();
          const { x, at, run } = track();
          const [da, db] = at.map((p) => Math.abs(x(e) - p));
          const side = low === high && Math.min(da, db) <= GAP ? null : da < db ? 0 : 1;
          const near = side !== null && Math.min(da, db) <= 22;
          drag.current = { id: e.pointerId, side, from: x(e), off: near ? x(e) - at[side] : 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
          if (side !== null) {
            take(side);
            if (!near) move(side, min + ((x(e) - EDGE - side * GAP) / run) * (max - min));
          }
          wake();
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          const { x, run, at } = track();
          if (d.side === null) {
            if (Math.abs(x(e) - d.from) < 3) return;
            d.side = x(e) < d.from ? 0 : 1;
            d.off = d.from - at[d.side];
            take(d.side);
          }
          move(d.side, min + ((x(e) - d.off - EDGE - d.side * GAP) / run) * (max - min));
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        onLostPointerCapture={drop}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {([low, high] as const).map((n, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            type="range"
            name={name}
            aria-label={i ? "Highest" : "Lowest"}
            aria-valuetext={format(n)}
            min={min}
            max={max}
            step={step}
            value={n}
            disabled={disabled}
            onChange={(e) => move(i as 0 | 1, +e.target.value)}
          />
        ))}
      </div>
    </div>
  );
}

const FRAG = `
uniform vec2 at;uniform float load;
const float ROLL=15.;
// Stress from a point pressing on a flat edge, as xx, yy and xy. Lines of equal stress are circles through that point.
vec3 push(vec2 d){float r=dot(d,d)+34.;return vec3(d.x*d.x*d.x,d.x*d.y*d.y,d.x*d.x*d.y)/(r*r);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 p=P;float px=.75/S,y=p.y-R.y*.5;
  vec3 col=vec3(0.);float a=0.;
  // The rail the rollers run on.
  float rail=smoothstep(px,-px,box(vec2(p.x-R.x*.5,y),vec2(R.x*.5-2.,1.5),1.5));
  col=vec3(.17,.175,.19)*rail;a=rail;
  // Gel keeps its volume, so it stands taller as it gets shorter.
  float l=at.x+ROLL*.55,r=at.y-ROLL*.55,wide=max(r-l,1.),u=clamp((p.x-l)/wide,0.,1.);
  float tall=13.+7.*smoothstep(1.8,.4,load<0.?0.:wide/110.);
  float half_=tall+min(3.,wide*.03)*(1.-(2.*u-1.)*(2.*u-1.))-1.5;
  float d=max(abs(y)-half_,box(vec2(p.x-(l+r)*.5,y),vec2(wide*.5,half_),6.));
  float gel=smoothstep(px,-px,d);
  vec3 s=push(vec2(p.x-l+2.,y));vec3 t=push(vec2(r+2.-p.x,y));
  float diff=length(vec2(s.x+t.x-s.y-t.y+.012,2.*(s.z-t.z)));
  float n=diff*load*42.;
  // Each colour goes dark at its own amount of stress. Tight fringes blend to grey, as they do to the eye.
  vec3 w=sin(3.14159*n*vec3(.86,1.02,1.24));w*=w;
  float soft=exp(-n*.10)*(1.-smoothstep(.25,.8,fwidth(n)));
  vec3 light=mix(vec3(.46),w,soft)*vec3(1.,.96,1.05);
  light*=.9;
  // Free surface: a thin bright skin where the gel curves away.
  light+=vec3(.75,.85,1.)*(smoothstep(-2.4,-.4,d)*.20+smoothstep(3.,0.,abs(y+half_-5.))*.16*smoothstep(0.,14.,min(p.x-l,r-p.x)));
  light+=vec3(.035,.04,.05);
  col=mix(col,sqrt(clamp(light,0.,1.)),gel);a=max(a,gel);
  // Steel rollers.
  for(int i=0;i<2;i++){
    vec2 q=vec2(p.x-(i==0?at.x:at.y),y);float len=length(q);
    float in_=smoothstep(px,-px,len-ROLL);
    vec3 nrm=vec3(q/ROLL,0.);nrm.z=sqrt(max(0.,1.-dot(nrm.xy,nrm.xy)));
    float up=-nrm.y;
    float m=mix(.10,.80,smoothstep(-.55,.75,up+.10*nrm.z));
    m+=.55*smoothstep(.30,.0,length(nrm.xy-vec2(-.28,-.46)));
    m-=.30*smoothstep(.10,.0,abs(up+.12))*smoothstep(1.,.3,abs(nrm.x));
    m*=mix(.45,1.,smoothstep(1.,.86,len/ROLL));
    // A flat face with a dimple tells it from the gel and says where to hold.
    float dish=smoothstep(5.6,4.6,len);m=mix(m,mix(.52,.16,smoothstep(-4.,4.,-q.y)),dish*.85);
    vec3 steel=clamp(m,0.,1.)*vec3(.95,.975,1.);
    float shade_=smoothstep(ROLL+7.,ROLL-1.,len)*(1.-in_);
    col*=1.-.55*shade_;
    col=mix(col,steel,in_);a=max(a,in_);
  }
  o=vec4(clamp(col,0.,1.)*1.,a);
  o.rgb*=a>0.?1.:0.;
}`;

const css = `
.fg-stress{display:grid;gap:10px;width:440px;max-width:100%}
.fg-stress-top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 16px;font-size:16px;font-weight:550;font-variant-numeric:tabular-nums}
.fg-stress-bed{direction:ltr;position:relative;height:56px;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.fg-stress-bed:active{cursor:grabbing}
.fg-stress canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fg-stress input{appearance:none;position:absolute;top:50%;left:var(--a);width:38px;height:38px;margin:0;translate:-50% -50%;border-radius:50%;background:none;pointer-events:none}
.fg-stress input+input{left:var(--b)}
.fg-stress input::-webkit-slider-thumb{appearance:none;opacity:0}
.fg-stress input::-moz-range-thumb{opacity:0}
.fg-stress input:focus{outline:none}
.fg-stress-bed:not([data-mouse]) input:focus-visible{outline:2px solid currentColor;outline-offset:1px}
.fg-stress[data-disabled]{opacity:.45}
.fg-stress[data-disabled] .fg-stress-bed{cursor:not-allowed}
.fg-stress-bed[data-flat]::before{content:"";position:absolute;top:18px;height:20px;left:var(--a);width:calc(var(--b) - var(--a));background:#5aa9c9}
.fg-stress-bed[data-flat] input{background:#c9cbd0}
`;
