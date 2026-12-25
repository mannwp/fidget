"use client";
import { useEffect, useMemo, useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { calm, clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface WaxSealProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "checked" | "defaultChecked" | "onChange" | "size" | "type"> {
  /** The words beside the seal. They say what is agreed to. */
  label: ReactNode;
  /** Controlled state. */
  checked?: boolean;
  /** Starting state when uncontrolled. Default false. */
  defaultChecked?: boolean;
  /** Called with the next state. */
  onChange?: (checked: boolean) => void;
  /** One or two letters on the signet. A tick when left out. */
  mark?: string;
  /** Wax colour, as "#rrggbb". Default a deep red. */
  wax?: string;
  /** Width of the seal in pixels. Default 76. */
  size?: number;
}

/** A checkbox you close with sealing wax. The wax spreads, the signet presses it flat, and taking it back breaks the seal. */
export function WaxSeal({ label, checked, defaultChecked = false, onChange, mark, wax = "#a3121b", size = 76, className, style, ...rest }: WaxSealProps) {
  const [on, set] = useValue(checked, defaultChecked, onChange);
  const root = useRef<HTMLLabelElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useReset(input, () => checked === undefined && set(defaultChecked));
  const pool = useRef<Spring>({ x: on ? 1 : 0, v: 0 });
  const press = useRef<Spring>({ x: on ? 1 : 0, v: 0 });
  // Seconds of heat left in the wax, and how far a broken seal has come apart.
  const heat = useRef(0);
  const split = useRef(0);
  const was = useRef(on);
  const color = useMemo(() => [1, 3, 5].map((i) => parseInt(wax.slice(i, i + 2), 16) / 255), [wax]);
  const signet = useRef<{ mark?: string; map: Texture } | null>(null);

  const wake = useLoop(
    root,
    (dt) => {
      if (was.current !== on) {
        was.current = on;
        if (on) heat.current = 1;
        // Set wax breaks. Wax that has hardly been poured runs back.
        else if (pool.current.x > 0.5) split.current = Math.max(split.current, 0.001);
      }
      if (calm()) [heat.current, split.current] = [0, on ? 0 : 1];
      if (split.current > 0) {
        // Ticked again while it breaks, the pieces are cleared away quickly and then the new wax is poured.
        split.current = Math.min(1, split.current + dt * (on ? 5 : 2.1));
        if (split.current < 1) return true;
        pool.current = { x: 0, v: 0 };
        press.current = { x: 0, v: 0 };
        [heat.current, split.current] = [+on, 0];
        return on;
      }
      if (!on) {
        spring(press.current, 0, 260, 32, dt, 0.001);
        return spring(pool.current, 0, 120, 22, dt, 0.001);
      }
      let moving = spring(pool.current, 1, 90, 17, dt, 0.001);
      // The signet comes down once there is enough wax to take it.
      if (pool.current.x > 0.86 || press.current.x > 0) moving = spring(press.current, 1, 260, 21, dt, 0.001) || moving;
      heat.current = Math.max(0, heat.current - dt * 0.55);
      return moving || heat.current > 0;
    },
    () => {
      const c = canvas.current;
      if (!c) return;
      if (!signet.current || signet.current.mark !== mark) signet.current = { mark, map: { data: engrave(mark, c), version: 0, mipmap: true } };
      const drawn = shade(c, FRAG, { wax: color, pool: pool.current.x, stamp: clamp(press.current.x, 0, 1.2), heat: heat.current, split: split.current }, { sig: signet.current.map });
      c.parentElement!.toggleAttribute("data-live", drawn);
    },
  );

  useEffect(() => {
    if (!mark) return;
    // Letters cut before the page font arrived have to be cut again.
    const again = () => {
      signet.current = null;
      wake();
    };
    document.fonts.load(`600 99px ${getComputedStyle(canvas.current!).fontFamily}`, mark).then(again, () => {});
  }, [mark, wake]);

  return (
    <label ref={root} className={`fg-seal ${className ?? ""}`} style={style}>
      <style href="fg-seal" precedence="fidget">{css}</style>
      <input {...rest} ref={input} type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      <span className="fg-seal-spot" aria-hidden="true" style={{ width: size, height: size, color: wax }}>
        <canvas ref={canvas} />
      </span>
      <span className="fg-seal-words">{label}</span>
    </label>
  );
}

/** The face of the signet: white stands up out of the wax. */
function engrave(mark: string | undefined, from: Element) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = g.strokeStyle = "#fff";
  if (mark) {
    g.textAlign = "center";
    g.font = `600 ${[...mark].length > 1 ? 112 : 158}px ${getComputedStyle(from).fontFamily}`;
    const m = g.measureText(mark);
    g.fillText(mark, 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  } else {
    g.lineWidth = 25;
    g.lineCap = g.lineJoin = "round";
    g.stroke(new Path2D("M74 132 112 170 184 88"));
  }
  return c;
}

const FRAG = `
uniform sampler2D sig;uniform vec3 wax;uniform float pool,stamp,heat,split;
float edge(vec2 q){
  float a=atan(q.y,q.x);
  // Wax runs a little further where it likes. Pressing pushes it outwards.
  float r=.80+.050*sin(a*3.+.6)+.034*sin(a*5.+2.1)+.018*sin(a*9.+4.);
  return length(q)-r*pool*(.90+.10*stamp);
}
float relief(vec2 q){
  float t=clamp(-edge(q)/.30,0.,1.);
  float h=sqrt(t*(2.-t))*.30;
  float d=length(q);
  // The signet leaves a flat floor, a wall round it, and the raised mark.
  float in_=smoothstep(.62,.545,d);
  float letter=texture(sig,q*.80+.5,2.2).r;
  float floor_=.10+.12*smoothstep(.12,.88,letter)+.045*smoothstep(.055,.0,abs(d-.475));
  h=mix(h,floor_,in_*stamp);
  h+=stamp*.055*smoothstep(.10,.0,abs(d-.655));
  return h;
}
void main(){
  float px=3./(R.x*S);
  vec2 q=(P-R*.5)/(R.x/3.);
  float gone=1.;
  // Broken: two halves along a ragged line, drifting apart.
  float line=q.x*.94+q.y*.34+.06*sin(q.y*9.)+.035*sin(q.y*23.+1.);
  float cut=1.;
  if(split>0.){
    float s=split*split*(3.-2.*split),way=.30*s;
    vec2 dir=normalize(vec2(.94,.34));
    float side=line>0.?1.:-1.;
    q-=dir*side*way;
    float l2=q.x*.94+q.y*.34+.06*sin(q.y*9.)+.035*sin(q.y*23.+1.);
    cut=smoothstep(-px,px,l2*side);
    gone=1.-smoothstep(.45,1.,split);
  }
  float d=edge(q),body=smoothstep(px,-px,d)*cut*step(.001,pool);
  // Where the seal goes, printed on the paper.
  float ring=smoothstep(px*1.3,0.,abs(length((P-R*.5)/(R.x/3.))-.80))*.34*(1.-smoothstep(.7,1.,pool)*(1.-split));
  float shadow=smoothstep(.17,-.12,edge(q-vec2(.0,.055)))*.42*pool*cut*gone;
  float e=.012;
  vec3 n=normalize(vec3(relief(q-vec2(e,0.))-relief(q+vec2(e,0.)),relief(q+vec2(0.,e))-relief(q-vec2(0.,e)),e*2.6));
  n.xy+=(vec2(noise(q*11.),noise(q*11.+9.))-.5)*.10*(1.-heat);n=normalize(n);
  vec3 key=normalize(vec3(-.45,.72,.62));
  float lit=max(0.,dot(n,key));
  vec3 lin=wax*wax;
  // Thin wax lets light through, hot wax even more.
  float thin=exp(-relief(q)*9.);
  vec3 c=lin*(.30+.95*lit)+lin*vec3(1.6,.9,.7)*thin*(.10+.35*heat);
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float gloss=mix(26.,90.,heat);
  c+=vec3(1.,.96,.92)*pow(max(0.,dot(r,key)),gloss)*mix(.34,.95,heat);
  c+=vec3(.75,.85,1.)*smoothstep(.55,1.,r.y)*.05;
  c+=lin*vec3(1.4,.5,.2)*heat*.35;
  c*=.62+.38*smoothstep(0.,.09,-d);
  c=sqrt(clamp(c,0.,1.));
  vec4 base=vec4(vec3(.08)*ring,ring);
  base=mix(base,vec4(vec3(.05,.03,.02)*shadow,max(base.a,shadow)),step(.001,shadow)*smoothstep(0.,.1,shadow));
  float a=body*gone;
  o=vec4(c*a,a)+base*(1.-a);
}`;

const css = `
.fg-seal{position:relative;display:inline-flex;align-items:center;gap:18px;max-width:100%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-seal input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit}
.fg-seal-spot{position:relative;flex:none;border-radius:50%;pointer-events:none}
.fg-seal-spot:not([data-live]){box-shadow:inset 0 0 0 1.5px #0005}
.fg-seal input:checked+.fg-seal-spot:not([data-live]){background:currentColor}
.fg-seal-spot canvas{position:absolute;inset:-25%;width:150%;height:150%}
.fg-seal-words{min-width:0;pointer-events:none}
.fg-seal-words a{position:relative;z-index:1;pointer-events:auto}
.fg-seal:has(input:focus-visible){outline:2px solid currentColor;outline-offset:8px;border-radius:12px}
.fg-seal:has(input:disabled){opacity:.45;cursor:not-allowed}
`;
