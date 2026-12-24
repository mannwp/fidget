"use client";
import { useId, useRef, useState } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface FoldedStarsProps {
  /** The question. Shown above the stars. */
  label: string;
  /** Controlled rating. 0 means not rated yet. */
  value?: number;
  /** Starting rating when uncontrolled. Default 0. */
  defaultValue?: number;
  /** Called with the new rating. */
  onChange?: (stars: number) => void;
  /** How many stars, up to 12. Default 5. */
  max?: number;
  /** Width of one star in pixels. Default 56. */
  size?: number;
  /** Name for the form field. */
  name?: string;
  disabled?: boolean;
  className?: string;
}

/** A star rating scored into paper. The stars you give fold up along their creases and turn gold. */
export function FoldedStars({ label, value, defaultValue = 0, onChange, max = 5, size = 56, name, disabled, className }: FoldedStarsProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const own = useId();
  const count = Math.min(12, Math.max(1, Math.round(max) || 1));
  const [over, setOver] = useState(0);
  const root = useRef<HTMLFieldSetElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const folds = useRef<Spring[]>(Array.from({ length: 12 }, (_, i) => ({ x: i < now ? 1 : 0, v: 0 })));
  // Runs along the row, so the stars rise one after another.
  const front = useRef<Spring>({ x: now, v: 0 });
  const light = useRef({ x: { x: -0.45, v: 0 } as Spring, y: { x: -0.75, v: 0 } as Spring });
  const lamp = useRef({ x: -0.45, y: -0.75 });
  const down = useRef(0);
  useReset(root, () => value === undefined && set(defaultValue));

  const wake = useLoop(
    root,
    (dt) => {
      let moving = spring(front.current, now, 70, 17, dt, 0.01);
      folds.current.forEach((f, i) => {
        // Pointing shows what a click would do: more stars lift a little, and the ones you would take back relax.
        const given = front.current.x > i + 0.5;
        // After the click they wait there for their turn.
        const to = (given ? (i >= now || (over && i >= over) ? 0.6 : 1) : i < now || i < over ? 0.42 : 0) * (i === down.current - 1 ? 0.84 : 1);
        moving = spring(f, to, 240, 17, dt, 0.002) || moving;
      });
      moving = spring(light.current.x, lamp.current.x, 60, 14, dt) || moving;
      return spring(light.current.y, lamp.current.y, 60, 14, dt) || moving;
    },
    () => {
      if (canvas.current) root.current?.toggleAttribute("data-live", shade(canvas.current, FRAG, { up: new Float32Array(folds.current.map((f) => f.x)), light: [light.current.x.x, light.current.y.x], n: count }));
    },
  );

  return (
    <fieldset
      ref={root}
      disabled={disabled}
      className={`fg-stars ${className ?? ""}`}
      onPointerMove={(e) => {
        const b = canvas.current!.getBoundingClientRect();
        // The drawing is mirrored on right-to-left pages, so its light is too.
        const way = getComputedStyle(canvas.current!).direction === "rtl" ? -1 : 1;
        // Always from above and to a side. Straight overhead, every facet would look the same.
        lamp.current = { x: (((e.clientX - b.left) / b.width - 0.5) * 1.5 - 0.2) * way, y: -0.7 + clamp((e.clientY - b.top) / b.height - 0.5, -0.5, 0.5) * 0.4 };
        wake();
      }}
      onPointerUp={() => {
        down.current = 0;
        wake();
      }}
      onPointerLeave={() => {
        lamp.current = { x: -0.45, y: -0.75 };
        setOver(0);
        down.current = 0;
        wake();
      }}
    >
      <style href="fg-stars" precedence="fidget">{css}</style>
      <legend>{label}</legend>
      <div className="fg-stars-row" style={{ gridTemplateColumns: `repeat(${count},minmax(0,${size}px))` }}>
        <canvas ref={canvas} aria-hidden="true" />
        {Array.from({ length: count }, (_, i) => (
          <label key={i} data-on={i < now || undefined} onPointerDown={() => !disabled && (down.current = i + 1, wake())} onPointerEnter={(e) => e.pointerType === "mouse" && !disabled && setOver(i + 1)}>
            <input type="radio" name={name ?? own} value={i + 1} checked={now === i + 1} aria-label={i ? `${i + 1} stars` : "1 star"} onChange={() => (setOver(0), set(i + 1))} />
            <svg viewBox="-1.08 -1.08 2.16 2.16" aria-hidden="true"><path d="M0-1 .265-.364.951-.309.428.139.588.809 0 .45-.588.809-.428.139-.951-.309-.265-.364z" /></svg>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const FRAG = `
uniform vec4 up[3];uniform vec2 light;uniform float n;
const float T1=.96,NX=.364,NY=.2645; // tip, and the notch between two tips
// Distance to the edge, and which fold we are on.
float star(vec2 q,out float a,out vec2 u,out float s){
  float t=atan(q.x,-q.y),k=6.283185/5.;
  a=floor(t/k+.5)*k;t-=a;s=t<0.?-1.:1.;
  u=vec2(cos(t),abs(sin(t)))*length(q);
  vec2 e=vec2(NX-T1,NY),w=u-vec2(T1,0.);
  return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))*sign(dot(w,vec2(NY,T1-NX)));
}
void main(){
  float cell=(R.x-20.)/n,px=2./cell/S;
  vec2 p=P-10.;
  float i=clamp(floor(p.x/cell),0.,n-1.);
  vec2 q=(p-vec2((i+.5)*cell,(R.y-20.)*.5))/(cell*.46);
  int id=int(i);
  float h=up[id/4][id%4],gold=smoothstep(.45,.95,h);
  // A lifted star comes a little nearer.
  q/=1.+.05*h;
  float a,s,a2,s2;vec2 u,u2;
  float d=star(q,a,u,s);
  // Flat paper with a height at the middle, sloping to the tips and the notches.
  float H=.40*h,gx=H/T1,gy=H*(1.-NX/T1)/NY;
  vec2 dir=vec2(sin(a),-cos(a)),side=vec2(cos(a),sin(a))*s;
  vec3 nn=normalize(vec3(dir*gx+side*gy,1.));
  vec3 L=normalize(vec3(light,.85));
  float lit=max(0.,dot(nn,L)),flat_=L.z;
  float fibre=(noise(q*34.)-.5)*.6+(noise(q*vec2(9.,60.)+i*7.)-.5)*.4;
  vec3 paper=vec3(.86,.85,.82)*(1.+(lit-flat_)*.9)*(1.+fibre*.05);
  vec3 r=reflect(vec3(0.,0.,-1.),nn);
  float glint=pow(max(0.,dot(r,L)),9.);
  vec3 g=vec3(.90,.67,.27)*(.50+.62*lit)+vec3(1.,.92,.70)*glint*.34;
  g*=1.+fibre*.09;
  vec3 c=mix(paper,clamp(g,0.,1.),gold);
  // Creases: a scored line when flat, a bright worn edge on a ridge and a dark one in a valley.
  float ridge=abs(u.y),valley=abs(dot(u,normalize(vec2(-NY,NX))));
  float w=px*.8;
  c=mix(c,mix(vec3(.62,.61,.58),vec3(1.,.94,.76),gold),smoothstep(w,0.,ridge)*.55);
  c=mix(c,mix(vec3(.62,.61,.58),vec3(.50,.34,.09),gold),smoothstep(w,0.,valley)*mix(.55,.35,gold));
  // The cut outline keeps an empty star easy to see.
  c=mix(c,mix(vec3(.47,.46,.44),vec3(.52,.36,.10),gold),smoothstep(-px*2.9,-px*.7,d)*mix(.95,.55,gold));
  float body=smoothstep(px*.6,-px*.6,d);
  float sh=star(q-vec2(-light.x,-light.y)*.13*h,a2,u2,s2);
  float shadow=smoothstep(.13,-.10,sh)*.36*clamp(h,0.,1.)*smoothstep(1.08,.92,abs(q.x));
  o=vec4(c*body,body)+vec4(0.,0.,0.,shadow)*(1.-body);
}`;

const css = `
.fg-stars{min-width:0;margin:0;padding:0;border:0}
.fg-stars legend{margin:0 0 10px;padding:0;font-size:16px}
.fg-stars-row{position:relative;display:grid}
.fg-stars canvas{position:absolute;inset:-10px;width:calc(100% + 20px);height:calc(100% + 20px);pointer-events:none}
.fg-stars:dir(rtl) canvas{transform:scaleX(-1)}
.fg-stars label{position:relative;aspect-ratio:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-stars input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;border-radius:10px;color:inherit;cursor:inherit}
.fg-stars input:focus-visible{outline:2px solid currentColor;outline-offset:-1px}
.fg-stars svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:.06;pointer-events:none}
.fg-stars [data-on] svg{fill:#d99a1c}
.fg-stars[data-live] svg{visibility:hidden}
.fg-stars:disabled{opacity:.45}
.fg-stars:disabled label{cursor:not-allowed}
`;
