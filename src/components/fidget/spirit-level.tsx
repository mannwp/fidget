"use client";
import { useRef, type CSSProperties } from "react";
import { clamp, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface SpiritLevelProps {
  /** What is measured. Shown above the vial and read out. */
  label: string;
  /** Where things stand now. */
  value: number;
  /** Where they should be. */
  target: number;
  /** How far off still counts as level. The two lines on the glass show it. Default: a tenth of the span. */
  tolerance?: number;
  /** How far off puts the bubble at the end of the vial. Default: a quarter of the target. */
  span?: number;
  /** Formats values. Default: English number format, because the server cannot know the visitor's. */
  format?: (value: number) => string;
  /** The words for too low, right and too high. Default "under", "On target" and "over". */
  words?: [string, string, string];
  /** Colour of the liquid, as "#rrggbb". Default a yellow green. */
  liquid?: string;
  className?: string;
}

const LONG = 0.3; // Half the bubble, as a share of the height of the vial, for each side of its middle.

/** A gauge for things that should be neither too low nor too high. The bubble drifts off as the value does. */
export function SpiritLevel({ label, value, target, tolerance, span, format = (v) => v.toLocaleString("en"), words = ["under", "On target", "over"], liquid = "#cbd94f", className }: SpiritLevelProps) {
  const reach = Math.abs(span ?? (target / 4 || 1)) || 1;
  const slack = Math.min(tolerance ?? reach / 10, reach);
  const off = Number.isFinite(value) ? value - target : 0;
  const level = Math.abs(off) <= slack + 1e-9;
  const to = clamp(off / reach, -1, 1);
  const root = useRef<HTMLDivElement>(null);
  const vial = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<Spring>({ x: to, v: 0 });
  const said = level ? words[1] : `${format(+Math.abs(off).toFixed(8))} ${words[off < 0 ? 0 : 2]}`;

  useLoop(
    root,
    // Liquid is slow to start and slower to settle: it goes past its place and comes back once or twice.
    (dt) => spring(bubble.current, to, 26, 4.6, dt, 0.0008),
    () => {
      const c = canvas.current;
      const v = vial.current;
      if (!c || !v) return;
      const { x, v: speed } = bubble.current;
      v.toggleAttribute("data-flat", !shade(c, FRAG, { at: clamp(x, -1.02, 1.02), speed: clamp(speed, -3, 3), slack: slack / reach, size: LONG, ink: [1, 3, 5].map((i) => parseInt(liquid.slice(i, i + 2), 16) / 255) }));
      v.style.setProperty("--at", `${50 + clamp(x, -1, 1) * 40}%`);
    },
  );

  return (
    <div ref={root} className={`fg-level ${className ?? ""}`}>
      <style href="fg-level" precedence="fidget">{css}</style>
      <div className="fg-level-top" aria-hidden="true">
        <span>{label}</span>
        <span>{format(value)}</span>
      </div>
      <div
        ref={vial}
        role="meter"
        aria-label={label}
        aria-valuemin={target - reach}
        aria-valuemax={target + reach}
        aria-valuenow={clamp(target + off, target - reach, target + reach)}
        aria-valuetext={`${format(value)}, ${said}`}
        className="fg-level-vial"
        style={{ "--liquid": liquid } as CSSProperties}
      >
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="fg-level-said" aria-hidden="true" data-level={level || undefined}>{said}</div>
    </div>
  );
}

const FRAG = `
uniform float at,speed,slack,size;uniform vec3 ink;
float pill(vec2 p,float half_,float r){return length(vec2(max(abs(p.x)-half_,0.),p.y))-r;}
void main(){
  float px=.75/S;vec2 c=R*.5,p=P-c;
  float H=R.y-8.,r=H*.5,W=R.x-8.;
  float tube=pill(p,W*.5-r,r),in_=smoothstep(px,-px,tube);
  float wall=2.4,bore=pill(p,W*.5-r,r-wall);
  float y=p.y/r;
  vec3 lin=ink*ink;
  // Liquid. A round tube of it gathers light along the lower side.
  vec3 col=lin*(.86+.16*smoothstep(-.6,.9,y)-.20*smoothstep(-.35,-1.,y));
  col+=lin*.12*exp(-pow((y-.62)/.24,2.));
  // The two lines, painted on the glass. The bubble fits between them when it is level.
  float R1=r-wall-1.5;
  float run=W*.5-r*size*2.-R1-2.;
  float body=r*size,mark=body+R1*.92+slack*run+2.5;
  // The bubble. Moving, it is dragged out long and its tail thins.
  float drag=clamp(abs(speed)*.16,0.,.32),bx=at*run;
  vec2 b=p-vec2(bx,-r*.10);
  float along=b.x*sign(speed+1e-6);
  float thin=1.-drag*.8*smoothstep(0.,-1.,along/(body+R1));
  float rb=R1*.80*thin;
  float bub=pill(b,body*(1.+drag*2.),rb);
  float air=smoothstep(px,-px,bub),rim=clamp(-bub/rb,0.,1.);
  // Shadow and gathered light under it.
  col*=1.-.34*smoothstep(9.,-3.,pill(b-vec2(0.,4.),body*(1.+drag*2.),rb))*(1.-air);
  // Air turns the light the other way, so its edge is dark and its middle is pale.
  vec3 gas=mix(lin*.16,lin*.72+vec3(.24,.26,.20),smoothstep(0.,.55,rim));
  gas+=vec3(.30,.32,.26)*smoothstep(.15,.9,rim)*smoothstep(.9,-.5,b.y/rb);
  gas+=vec3(1.)*smoothstep(1.2,0.,abs(pill(b+vec2(0.,rb*.34),body*.72,rb*.12))-1.1)*.35;
  gas+=lin*.4*exp(-pow((b.y/rb-.72)/.16,2.))*smoothstep(0.,.3,rim);
  col=mix(col,gas,air);
  float line=smoothstep(px,-px,abs(abs(p.x)-mark)-1.);
  col=mix(col,vec3(.012),line*.92*smoothstep(1.02,.9,abs(y)));
  // Glass wall and the window it mirrors.
  float w=smoothstep(-px,px,bore);
  col=mix(col,mix(vec3(.80,.84,.86),vec3(.30,.34,.36),smoothstep(-1.,1.,y))*.9,w*.72);
  col+=vec3(1.)*exp(-pow((y+.70)/.085,2.))*smoothstep(W*.5-r*.55,W*.5-r*1.3,abs(p.x))*.22;
  col*=1.-.22*smoothstep(1.4,0.,-tube);
  float drop=.22*smoothstep(4.,-3.,pill(p-vec2(0.,2.5),W*.5-r,r));
  o=vec4(sqrt(clamp(col,0.,1.))*in_,max(in_,drop));
}`;

const css = `
.fg-level{display:grid;gap:10px;width:380px;max-width:100%}
.fg-level-top{display:flex;justify-content:space-between;gap:16px;font-size:16px;font-weight:550;font-variant-numeric:tabular-nums}
.fg-level-vial{position:relative;height:38px;border-radius:99px}
.fg-level canvas{position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px)}
.fg-level-said{font-size:15px;text-align:center;opacity:.72;font-variant-numeric:tabular-nums}
.fg-level-said:not([data-level]){opacity:1;font-weight:620}
.fg-level-vial[data-flat]{background:radial-gradient(closest-side,#fff,#fff0) var(--at) 50%/60px 28px no-repeat var(--liquid)}
`;
