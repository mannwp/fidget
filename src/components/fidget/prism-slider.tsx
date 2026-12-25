"use client";
import { useRef } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface PrismSliderProps {
  /** Accessible name. */
  label: string;
  /** Controlled value. */
  value?: number;
  /** Starting value when uncontrolled. Default 50. */
  defaultValue?: number;
  /** Called with the next value. */
  onChange?: (value: number) => void;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Default 1. */
  step?: number;
  /** Turns the value into words for screen readers. */
  format?: (value: number) => string;
  className?: string;
}

/** A range slider for dark surfaces. The thumb is a prism: white light goes in, the spectrum comes out. */
export function PrismSlider({ label, value, defaultValue = 50, onChange, min = 0, max = 100, step = 1, format, className }: PrismSliderProps) {
  const [raw, set] = useValue(value, defaultValue, onChange);
  const now = Number.isFinite(raw) ? clamp(raw, min, Math.max(min, max)) : min;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The nearest value the input can hold, without the tail of nines that 0.1 steps end in.
  const stop = step > 0 ? +(min + Math.min(Math.round((now - min) / step), Math.floor((max - min) / step + 1e-9)) * step).toFixed(8) : now;
  const at = (stop - min) / (max - min || 1);
  const x = useRef<Spring>({ x: at, v: 0 });
  const tilt = useRef<Spring>({ x: 0, v: 0 });
  const glow = useRef<Spring>({ x: 0, v: 0 });
  const held = useRef(false);
  useReset(root, () => value === undefined && set(defaultValue));

  const wake = useLoop(
    root,
    (dt) => {
      let moving = spring(x.current, at, 520, 38, dt, 0.0004);
      moving = spring(tilt.current, Math.max(-1, Math.min(1, x.current.v * 0.42)), 110, 9, dt) || moving;
      return spring(glow.current, held.current ? 1 : 0, 120, 16, dt) || moving;
    },
    () => {
      if (canvas.current) root.current?.toggleAttribute("data-flat", !shade(canvas.current, FRAG, { at: x.current.x, tilt: tilt.current.x, glow: glow.current.x }));
    },
  );

  const hold = (h: boolean) => () => {
    held.current = h;
    wake();
  };
  return (
    <div ref={root} className={`fg-prism ${className ?? ""}`}>
      <style href="fg-prism" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <input
        type="range"
        aria-label={label}
        aria-valuetext={format?.(stop)}
        min={min}
        max={max}
        step={step}
        value={now}
        onChange={(e) => set(+e.target.value)}
        onPointerDown={hold(true)}
        onPointerUp={hold(false)}
        onPointerCancel={hold(false)}
      />
    </div>
  );
}

const FRAG = `
uniform float at,tilt,glow;
vec3 spectrum(float t){ // 0 red to 1 violet
  vec3 c=vec3(0.);
  c+=vec3(1.,.10,.04)*exp(-pow((t-.10)/.13,2.));
  c+=vec3(1.,.55,.02)*exp(-pow((t-.27)/.10,2.))*.85;
  c+=vec3(.35,1.,.16)*exp(-pow((t-.45)/.12,2.))*.72;
  c+=vec3(.02,.70,1.)*exp(-pow((t-.62)/.11,2.))*.80;
  c+=vec3(.13,.20,1.)*exp(-pow((t-.77)/.10,2.));
  c+=vec3(.52,.10,1.)*exp(-pow((t-.92)/.10,2.))*.80;
  return c;
}
float tri(vec2 p,float r){p.y+=r*.18;const float k=1.7320508;p.x=abs(p.x)-r;p.y=-p.y+r/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}
void main(){
  vec2 p=P;float m=22.,mid=R.y*.5,px=1./S;
  float x0=m+at*(R.x-2.*m);
  float a=tilt*.42;mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
  vec2 q=rot*(p-vec2(x0,mid));
  float r=17.+glow*1.2;
  float d=tri(q,r)-2.4;
  float y=p.y-mid;
  vec3 c=vec3(0.);
  // White beam going in.
  float inside=smoothstep(x0+3.,x0-3.,p.x);
  float lead=smoothstep(m-14.,m+20.,p.x);
  c+=vec3(1.,.985,.96)*exp(-pow(y/1.05,2.))*inside*lead;
  c+=vec3(.80,.88,1.)*exp(-abs(y)/6.)*.10*inside*lead*(1.+glow*.6);
  // Fan of colour coming out. Shorter wavelengths bend further.
  float t=p.x-(x0-3.);
  float open=(.085+glow*.030);
  float sway=tilt*.085;
  float w=1.1+t*open;
  float pos=(y-t*sway)/w*.5+.5;
  float fall=1./(1.+t*.0075)*smoothstep(0.,16.,t);
  float edge=smoothstep(R.x-2.,R.x-70.,p.x);
  vec3 s=spectrum(pos)*fall*edge;
  c+=s*(1.25+glow*.4);
  c+=spectrum(clamp((y-t*sway)/(w*2.4)*.5+.5,0.,1.))*exp(-pow((y-t*sway)/(w*1.9),2.))*fall*edge*.14;
  // The rest of the track, barely there.
  c+=vec3(.16)*exp(-pow(y/.6,2.))*smoothstep(R.x-m+4.,R.x-m-10.,p.x)*(1.-inside)*.35;
  // Glass.
  float body=smoothstep(px,-px,d);
  if(body<=0.){float al=clamp(max(c.r,max(c.g,c.b)),0.,1.);o=vec4(min(c,vec3(1.)),al);return;}
  vec3 g=c*.55;
  float in_=smoothstep(-r*.9,r*.9,q.x);
  g+=mix(vec3(.10,.12,.15),vec3(.24,.27,.33),smoothstep(r,-r,q.y))*.75;
  float core=exp(-pow((q.y-1.)/mix(1.2,5.5,in_),2.));
  g+=mix(vec3(1.),spectrum(clamp(q.y/9.+.5,0.,1.))*1.1,smoothstep(.25,.8,in_))*core*.55;
  float rim=smoothstep(1.5,0.,abs(d+.9));
  g+=rim*mix(vec3(.30,.34,.40),vec3(1.),smoothstep(.2,-1.,(q.x+q.y*1.2)/r))*.75;
  g+=smoothstep(2.6,0.,abs(d+5.))*vec3(.6,.7,.9)*.07;
  float al=clamp(max(c.r,max(c.g,c.b)),0.,1.);
  vec3 col=mix(c,g,body);
  float alpha=mix(al,.94,body);
  o=vec4(min(col,vec3(1.)),alpha);
}`;

const css = `
.fg-prism{position:relative;width:420px;max-width:100%;height:112px}
.fg-prism canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:12px}
.fg-prism input{appearance:none;position:absolute;inset:0 4px;width:calc(100% - 8px);height:100%;margin:0;background:none;opacity:0;cursor:grab;touch-action:pan-y}
.fg-prism input:active{cursor:grabbing}
.fg-prism input::-webkit-slider-thumb{appearance:none;width:36px;height:96px}
.fg-prism input::-moz-range-thumb{width:36px;height:96px;border:0}
.fg-prism:dir(rtl) canvas{transform:scaleX(-1)}
.fg-prism[data-flat] input{opacity:1;background:linear-gradient(#fff,#fff) 50%/100% 2px no-repeat}
.fg-prism[data-flat] input::-webkit-slider-thumb{background:linear-gradient(#fff,#fff) 50%/8px 28px no-repeat}
.fg-prism[data-flat] input::-moz-range-thumb{background:linear-gradient(#fff,#fff) 50%/8px 28px no-repeat}
.fg-prism:has(input:focus-visible) canvas{outline:2px solid #ffffffb0;outline-offset:2px}
`;
