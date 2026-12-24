"use client";
import { useRef } from "react";
import { spring, useLoop, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface MercurySwitchProps {
  /** Accessible name. */
  label: string;
  /** Controlled state. */
  checked?: boolean;
  /** Starting state when uncontrolled. Default false. */
  defaultChecked?: boolean;
  /** Called with the next state. */
  onChange?: (checked: boolean) => void;
  /** Height in pixels. The width follows. Default 40. */
  size?: number;
  disabled?: boolean;
  className?: string;
}

/** A toggle whose thumb is a bead of liquid metal. It pours across, necks, and pulls itself together. */
export function MercurySwitch({ label, checked, defaultChecked = false, onChange, size = 40, disabled, className }: MercurySwitchProps) {
  const [on, set] = useValue(checked, defaultChecked, onChange);
  const root = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Three beads of one drop: the front leaves first and the tail lets go last.
  const beads = useRef<Spring[]>([0, 0, 0].map(() => ({ x: on ? 1 : 0, v: 0 })));
  const lit = useRef<Spring>({ x: on ? 1 : 0, v: 0 });
  const squash = useRef<Spring>({ x: 0, v: 0 });
  const held = useRef(false);

  const wake = useLoop(
    root,
    (dt) => {
      const goal = on ? 1 : 0;
      const nudge = held.current ? (on ? -0.07 : 0.07) : 0;
      const b = beads.current;
      let moving = spring(b[0], goal + nudge * 1.6, 300, 24, dt, 0.0006);
      moving = spring(b[1], goal + nudge * 0.5, 170, 19, dt, 0.0006) || moving;
      moving = spring(b[2], goal, 95, 15.5, dt, 0.0006) || moving;
      moving = spring(squash.current, held.current ? 1 : 0, 420, 18, dt, 0.002) || moving;
      return spring(lit.current, goal, 90, 19, dt) || moving;
    },
    () => {
      const [a, b, c] = beads.current;
      if (canvas.current) root.current?.toggleAttribute("data-flat", !shade(canvas.current, FRAG, { beads: [a.x, b.x, c.x], lit: lit.current.x, squash: squash.current.x, flow: b.v }));
    },
  );

  const hold = (down: boolean) => () => {
    held.current = down;
    wake();
  };
  return (
    <button
      ref={root}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={`fg-merc ${className ?? ""}`}
      style={{ height: size, width: size * 1.8 }}
      onClick={() => set(!on)}
      onPointerDown={hold(true)}
      onPointerUp={hold(false)}
      onPointerLeave={hold(false)}
    >
      <style href="fg-merc" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
    </button>
  );
}

const FRAG = `
uniform vec3 beads;uniform float lit,squash,flow;
float H,rad;
// Smooth union that also blends the bead radius, so the height field has no seams.
vec2 join(vec2 a,vec2 b,float k){float h=clamp(.5+.5*(b.x-a.x)/k,0.,1.);return vec2(mix(b.x,a.x,h)-k*h*(1.-h),mix(b.y,a.y,h));}
vec2 drop(vec2 p){
  float L=H*.8,y=H*.5,x0=H*.5;
  float spread=clamp(abs(beads.x-beads.z)*1.5,0.,1.);
  float r0=rad*mix(1.,.80,spread),r1=rad*mix(1.,.50,spread),r2=rad*mix(1.,.70,spread);
  vec2 a=vec2(length(p-vec2(x0+beads.x*L,y))-r0,r0);
  vec2 b=vec2(length(p-vec2(x0+beads.y*L,y))-r1,r1);
  vec2 c=vec2(length(p-vec2(x0+beads.z*L,y))-r2,r2);
  return join(join(a,b,H*.24*spread+.01),c,H*.24*spread+.01);
}
float height(vec2 p){float r=rad*mix(1.,.66,clamp(abs(beads.x-beads.z)*1.7,0.,1.));float t=clamp(-drop(p).x/r,0.,1.);return sqrt(t*(2.-t))*r*(1.-.22*squash);}
vec3 studio(vec3 r){
  float y=r.y;
  vec3 sky=mix(vec3(.60,.63,.67),vec3(.97,.98,1.),smoothstep(0.,.95,y));
  vec3 floor_=mix(vec3(.05,.055,.065),vec3(.62,.62,.63),smoothstep(.12,.98,-y));
  vec3 c=mix(floor_,sky,smoothstep(-.10,.12,y+r.x*.10));
  c+=vec3(1.)*smoothstep(.34,.18,length((r.xy-vec2(-.42,.62))*vec2(1.,1.7)))*.75;
  c+=vec3(.75,.85,1.)*smoothstep(.10,.02,abs(r.x-.80))*smoothstep(-.6,.2,y)*.35;
  return c;
}
void main(){
  H=R.y-16.;rad=H*.385*(1.+squash*.05);
  vec2 p=P-8.;float px=1./S;
  float W=H*1.8;
  float pill=length(vec2(max(abs(p.x-W*.5)-(W*.5-H*.5),0.),p.y-H*.5))-H*.5;
  float track=smoothstep(px,-px,pill);
  // Track: a shallow machined trough. Light when off, graphite when on.
  vec3 off=mix(vec3(.80,.81,.825),vec3(.90,.905,.915),p.y/H),onn=mix(vec3(.030,.032,.036),vec3(.115,.12,.13),p.y/H);
  float wet=smoothstep(-.15,.15,(lit*1.3-.15)-p.x/W+.0);
  vec3 col=mix(off,onn,lit);
  float inner=smoothstep(0.,-H*.22,pill+(.5-p.y/H)*H*.10);
  col*=mix(mix(.80,.45,lit),1.,inner);
  col+=smoothstep(1.2,0.,abs(pill+.7))*smoothstep(.55,1.,p.y/H)*mix(.35,.16,lit);
  // Contact shadow and the caustic glow under the metal.
  vec2 d=drop(p);
  float sh=smoothstep(H*.26,-H*.10,drop(p-vec2(0.,H*.085)).x);
  col*=1.-sh*mix(.42,.75,lit);
  // Metal.
  float e=.7;float h=height(p);
  vec3 n=normalize(vec3(height(p-vec2(e,0.))-height(p+vec2(e,0.)),height(p+vec2(0.,e))-height(p-vec2(0.,e)),2.*e));
  n.xy*=1.02;n=normalize(n);
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  r.x+=flow*.035;
  vec3 m=studio(r);
  m=mix(m,m*vec3(.90,.94,1.),.5);
  m*=mix(.55,1.,smoothstep(0.,rad*.16,-d.x));
  col=mix(col,m,smoothstep(px*.8,-px*.8,d.x));
  o=vec4(col,1.)*track;
}`;

const css = `
.fg-merc{appearance:none;position:relative;display:inline-block;flex:none;padding:0;border:0;border-radius:99px;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fg-merc canvas{position:absolute;inset:-8px;width:calc(100% + 16px);height:calc(100% + 16px);pointer-events:none}
.fg-merc:focus-visible{outline:2px solid currentColor;outline-offset:4px}
.fg-merc[data-flat]{background:#c9cbd0}
.fg-merc[data-flat][aria-checked=true]{background:#1b1c1f}
.fg-merc[data-flat]::after{content:"";position:absolute;top:11%;left:6%;height:78%;aspect-ratio:1;border-radius:50%;background:#8d929b;box-shadow:0 0 0 1px #0006}
.fg-merc[data-flat][aria-checked=true]::after{left:auto;right:6%}
.fg-merc:disabled{opacity:.45;cursor:not-allowed}
`;
