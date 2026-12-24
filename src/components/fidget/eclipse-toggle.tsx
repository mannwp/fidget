"use client";
import { useRef } from "react";
import { calm, spring, useLoop, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface EclipseToggleProps {
  /** Accessible name. Default "Dark mode". */
  label?: string;
  /** Controlled state. */
  dark?: boolean;
  /** Starting state when uncontrolled. Default false. */
  defaultDark?: boolean;
  /** Called with the next state. */
  onChange?: (dark: boolean) => void;
  /** Diameter in pixels. Default 56. */
  size?: number;
  className?: string;
}

/** A theme toggle that eclipses the sun. The last bead of light flares, then the corona comes out. */
export function EclipseToggle({ label = "Dark mode", dark, defaultDark = false, onChange, size = 56, className }: EclipseToggleProps) {
  const [on, set] = useValue(dark, defaultDark, onChange);
  const root = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const moon = useRef<Spring>({ x: on ? 0 : 1, v: 0 });
  const time = useRef(0);

  useLoop(
    root,
    (dt) => {
      time.current += dt;
      const moving = spring(moon.current, on ? 0 : 1, 17, 8.2, dt, 0.0006);
      return moving || (on && !calm()); // the corona keeps drifting while it is out
    },
    () => {
      if (canvas.current) shade(canvas.current, FRAG, { gap: moon.current.x, time: time.current });
    },
  );

  return (
    <button ref={root} type="button" role="switch" aria-checked={on} aria-label={label} className={`fg-eclipse ${className ?? ""}`} style={{ width: size, height: size }} onClick={() => set(!on)}>
      <style href="fg-eclipse" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
    </button>
  );
}

const FRAG = `
uniform float gap,time;
void main(){
  float z=R.x*.5,px=1./S/z;vec2 q=(P-z)/z; // -1 to 1
  float disc=smoothstep(1.,1.-px*1.6,length(q));
  float rs=.335,rm=.345;
  vec2 m=vec2(.94,-.66)*gap*1.02;
  float ds=length(q),dm=length(q-m);
  // How much of the sun is still showing drives everything else.
  float d=length(m);
  float cover=1.-smoothstep(0.,rs+rm,d);
  float open=smoothstep(.0,.20,d);
  float day=pow(smoothstep(.02,.62,d),1.15);
  vec3 blue=mix(vec3(.34,.58,.90),vec3(.70,.85,.985),q.y*.5+.5);
  vec3 dusk=mix(vec3(.012,.017,.040),vec3(.070,.075,.130),smoothstep(.1,1.,q.y));
  dusk+=vec3(.30,.14,.05)*smoothstep(.45,1.05,q.y)*.55;
  vec3 c=mix(dusk,blue,day);
  float stars=step(.9965,hash(floor((q+2.)*z*S/2.)))*smoothstep(.45,.7,ds);
  c+=stars*(1.-day)*.55;
  // Corona: streamers that are long at the equator and short at the poles.
  float a=atan(q.y,q.x);
  float r=max(ds-rs,0.);
  float reach=.17+.13*pow(abs(cos(a-.35)),2.);
  float rays=.55+.75*fbm(vec2(a*3.2+sin(a*2.)*.6,r*1.3-time*.035))+.35*noise(vec2(a*17.,r*3.-time*.05));
  float corona=exp(-r/reach*1.35)*rays;
  float inner=exp(-r/.030);
  float total=1.-smoothstep(.0,.16,d);
  vec3 cor=vec3(.86,.92,1.)*corona*.72+vec3(1.,.97,.93)*inner*.55;
  cor+=vec3(1.,.22,.20)*exp(-r/.012)*smoothstep(.80,.92,noise(vec2(a*6.,2.)))*.9;
  c+=cor*total*step(rs-.01,ds+.02);
  // Sun and glare in proportion to what is showing.
  float sun=smoothstep(rs+px,rs-px,ds)*smoothstep(rm-px,rm+px,dm);
  vec3 face=vec3(1.,.985,.92);
  c+=vec3(1.,.90,.68)*exp(-max(ds-rs,0.)/.26)*.55*day;
  c=mix(c,face,sun);
  // By day the moon is invisible until it is in front of the sun, just as it is in life.
  float moon=smoothstep(rm+px,rm-px,dm);
  c=mix(c,mix(vec3(.006,.008,.015),c,smoothstep(.06,.5,d)),moon*(1.-sun));
  // Diamond ring.
  vec2 dir=normalize(m+vec2(1e-4));
  vec2 bead=-dir*rs;
  float ring=exp(-pow((d-.045)/.030,2.));
  float b=length(q-bead);
  c+=vec3(1.,.97,.90)*ring*(.020/(b*b+.006)*.55+exp(-abs(dot(q-bead,vec2(-dir.y,dir.x)))/.012)*exp(-b/.30)*.6)*mix(1.,smoothstep(rm-.02,rm+.02,dm),.92);
  // The rim of the porthole.
  c*=1.-smoothstep(.86,1.,ds)*.22;
  c+=smoothstep(.035,.0,abs(ds-.975))*smoothstep(.1,-1.,q.y)*.25;
  c=c/(1.+max(max(c.r,max(c.g,c.b))-1.,0.));
  o=vec4(c,1.)*disc;
}`;

const css = `
.fg-eclipse{appearance:none;display:block;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;transition:scale .25s cubic-bezier(.2,.8,.2,1);-webkit-tap-highlight-color:transparent}
.fg-eclipse:active{scale:.95}
.fg-eclipse canvas{display:block;width:100%;height:100%;border-radius:50%;box-shadow:0 1px 2px #0000002e,0 8px 18px -8px #00000059}
.fg-eclipse canvas{background:#93b9ea}
.fg-eclipse[aria-checked=true] canvas{background:#0b0d18}
.fg-eclipse:focus-visible{outline:2px solid currentColor;outline-offset:4px}
`;
