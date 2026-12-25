"use client";
import { useEffect, useRef, type ButtonHTMLAttributes, type PointerEvent, type PointerEventHandler } from "react";
import { calm, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface FerrofluidButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Longest spike in pixels. Default 24. The canvas reaches past the button, so give the parent of a full-width one overflow-x: clip. */
  reach?: number;
  /** How far away, in pixels, the pointer starts to pull. Default 90. */
  range?: number;
}

/** The pointer on the button, before any zoom of the page around it. */
const spot = (e: { clientX: number; clientY: number }, el: HTMLElement) => {
  const [b, z] = [el.getBoundingClientRect(), el.currentCSSZoom ?? 1];
  return { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z };
};

/** A call to action poured from ferrofluid. Your pointer is the magnet. */
export function FerrofluidButton({ reach = 24, range = 90, children, className, type = "button", ...rest }: FerrofluidButtonProps) {
  const pad = Math.max(40, Math.ceil(reach * 1.25) + 10); // room for the spikes, which overshoot a little
  const root = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const x = useRef<Spring>({ x: 0, v: 0 });
  const y = useRef<Spring>({ x: 0, v: 0 });
  const pull = useRef<Spring>({ x: 0, v: 0 });
  // How far the last three ripples have run. Pressing again starts another and leaves those on their way.
  const rings = useRef([9, 9, 9]);
  const press = useRef<Spring>({ x: 0, v: 0 });
  const want = useRef({ x: 0, y: 0, pull: 0, press: 0 });

  const wake = useLoop(
    root,
    (dt) => {
      const w = want.current;
      let moving = spring(x.current, w.x, 260, 24, dt, 0.05);
      moving = spring(y.current, w.y, 260, 24, dt, 0.05) || moving;
      moving = spring(pull.current, w.pull, w.pull > pull.current.x ? 210 : 330, w.pull > pull.current.x ? 13 : 17, dt, 0.002) || moving;
      moving = spring(press.current, w.press, 500, 24, dt) || moving;
      if (rings.current.some((r) => r < 9)) {
        rings.current = rings.current.map((r) => Math.min(9, r + dt * 3.4));
        moving = true;
      }
      return moving;
    },
    () => {
      if (canvas.current)
        shade(canvas.current, FRAG, { PAD: pad, mouse: [x.current.x + pad, y.current.x + pad], pull: Math.max(0, pull.current.x), reach, ring: rings.current, press: press.current.x });
    },
  );

  useEffect(() => {
    const near = (e: globalThis.PointerEvent) => {
      const b = root.current?.getBoundingClientRect();
      if (!b || e.pointerType === "touch") return;
      const far = Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom));
      const to = far < range && !root.current!.matches(":disabled") ? Math.pow(1 - far / range, 1.25) : 0;
      if (!to && !want.current.pull) return;
      const at = spot(e, root.current!);
      if (pull.current.x < 0.02) [x.current.x, y.current.x] = [at.x, at.y];
      want.current = { ...want.current, ...at, pull: to };
      wake();
    };
    const gone = () => {
      want.current.pull = 0;
      wake();
    };
    const up = () => {
      want.current.press = 0;
      wake();
    };
    addEventListener("pointermove", near, { passive: true });
    addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", gone);
    return () => {
      removeEventListener("pointermove", near);
      removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", gone);
    };
  }, [range, wake]);

  const down = (to: number, also?: PointerEventHandler<HTMLButtonElement>) => (e: PointerEvent<HTMLButtonElement>) => {
    also?.(e);
    want.current.press = to;
    if (to) {
      const at = spot(e, e.currentTarget);
      Object.assign(want.current, at);
      [x.current.x, y.current.x] = [at.x, at.y];
    } else if (press.current.x > 0.2 && !calm()) rings.current = [0, ...rings.current.slice(0, 2)];
    if (e.pointerType === "touch") want.current.pull = to;
    wake();
  };
  return (
    <button {...rest} ref={root} type={type} className={`fg-ferro ${className ?? ""}`} onPointerDown={down(1, rest.onPointerDown)} onPointerUp={down(0, rest.onPointerUp)} onPointerCancel={down(0, rest.onPointerCancel)}>
      <style href="fg-ferro" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" style={{ inset: -pad, width: `calc(100% + ${pad * 2}px)`, height: `calc(100% + ${pad * 2}px)` }} />
      <span>{children}</span>
    </button>
  );
}

const FRAG = `
uniform vec2 mouse;uniform float pull,reach,press,PAD;uniform vec3 ring;
vec2 half_;float rr,A;
// Distance along the outline of the pill, so spikes stand square to its edge.
float along(vec2 q){
  float a=half_.x-rr,c=1.5707963*rr;
  if(q.x>a){return a+c+rr*atan(q.y,q.x-a);}
  if(q.x<-a){float t=atan(q.y,-(q.x+a));return -(a+c)-rr*t;}
  return q.y<0.?q.x:(2.*a+2.*c)-q.x;
}
float body(vec2 q){return length(vec2(max(abs(q.x)-(half_.x-rr),0.),q.y))-rr;}
float field(vec2 q){
  float d=body(q);
  vec2 m=mouse-PAD-half_;
  float total=4.*(half_.x-rr)+6.2831853*rr;
  float u=along(q),um=along(m);
  float du=u-um;du-=total*floor(du/total+.5);
  float lean=clamp(du*.012,-.45,.45);
  float edge=smoothstep(-rr*.9,2.,body(m));
  float cell=13.;
  float s=(du+lean*max(d,0.)*1.6)/cell;
  float id=floor(s+.5);
  float f=abs(s-id)*2.;
  float jitter=.84+.16*hash(vec2(id,3.));
  float len=reach*pull*edge*exp(-pow(id*cell/(24.+7.*pull),2.))*jitter;
  float up=max(d,0.)/max(len,.01);
  // A Rosensweig spike: wide shoulder, concave flank, fine tip.
  float wide=mix(1.25,.0,pow(clamp(up,0.,1.),.42));
  float spike=(f-wide)*cell*.5;
  float foot=len*.26*exp(-pow(du/30.,2.));
  float base=d-foot;
  float sp=max(spike*.72,d-len);
  float k=4.2;float h=clamp(.5+.5*(sp-base)/k,0.,1.);
  return len>.4?mix(sp,base,h)-k*h*(1.-h):base;
}
float height(vec2 q){
  float still=body(q);
  // Spikes only change the shape near its edge.
  float d=still<-7.?still:mix(field(q),still,smoothstep(-1.,-7.,still));
  float t=clamp(-d/(rr*.62),0.,1.);
  float h=sqrt(t*(2.-t))*rr*.52;
  vec2 m=mouse-PAD-half_;
  float inside=smoothstep(3.,-rr*.7,body(m));
  // Seen from above the same instability is a hexagonal field of cones.
  vec2 g=(q-m)/12.5;vec2 r=vec2(1.,1.7320508),hh=r*.5;
  vec2 a=mod(g,r)-hh,b=mod(g-hh,r)-hh;vec2 c=dot(a,a)<dot(b,b)?a:b;
  float cone=.5+.5*cos(min(length(c)*2.,1.)*3.14159265);
  float dist=length(q-m);
  h+=cone*7.*pull*inside*exp(-dist*dist/420.)*t;
  h-=press*5.*exp(-dist*dist/420.)*t;
  vec3 off=(vec3(dist)-ring*42.)/20.;
  h+=dot(sin(vec3(dist*.34)-ring*7.)*exp(-off*off),max(vec3(0.),1.-ring*.45))*3.2*t;
  return h;
}
void main(){
  vec2 p=P;half_=(R-2.*PAD)*.5;rr=min(half_.y,half_.x);
  vec2 q=p-PAD-half_;float px=1./S;
  float d=field(q);
  float sh=smoothstep(15.,-6.,body(q-vec2(0.,7.)))*.26;
  if(d>px){o=vec4(0.,0.,0.,sh);return;}
  float e=.6;
  vec3 n=normalize(vec3(height(q-vec2(e,0.))-height(q+vec2(e,0.)),height(q+vec2(0.,e))-height(q-vec2(0.,e)),2.*e));
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  vec3 c=vec3(.028,.029,.033);
  c+=vec3(.62,.66,.74)*smoothstep(.30,.95,r.y)*.34*smoothstep(1.,.1,abs(r.x)*.9);
  c+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.35,.72,.55))),0.),46.)*.85;
  c+=vec3(.55,.68,.95)*pow(max(dot(r,normalize(vec3(.75,-.25,.35))),0.),14.)*.22;
  c+=vec3(.9,.72,.55)*pow(max(dot(r,normalize(vec3(-.7,-.55,.3))),0.),18.)*.12;
  float a=smoothstep(px*.7,-px*.7,d);
  o=vec4(c*a,a+sh*(1.-a));
}`;

const css = `
.fg-ferro{appearance:none;position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:14px 30px;border:0;border-radius:99px;background:#08080a;color:#fff;font-family:inherit;font-size:16px;font-weight:550;letter-spacing:-.005em;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.fg-ferro canvas{position:absolute;z-index:-1;pointer-events:none}
.fg-ferro span{pointer-events:none}
.fg-ferro:focus-visible{outline:2px solid #14151a;outline-offset:5px}
.fg-ferro:disabled{opacity:.4;pointer-events:none}
`;
