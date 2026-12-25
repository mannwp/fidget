"use client";
import { useId, useRef, useState, type InputHTMLAttributes } from "react";
import { spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface RopePasswordProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type"> {
  /** Visible label. */
  label: string;
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Called with the next value. */
  onChange?: (value: string) => void;
  /** Your own judge of strength, from 1 (weak) to 4 (strong). The built-in one is a rough guess. */
  rate?: (password: string) => number;
  /** The words for strength 1 to 4. Default Weak, Fair, Good, Strong. */
  words?: string[];
  /** Colour of the marker strand, as "#rrggbb". Default navy. */
  marker?: string;
}

/** A password field underlined by a rope. A weak password hangs by one strand, and each step up lays another one in. */
export function RopePassword({ label, value, defaultValue = "", onChange, rate = guess, words = WORDS, marker = "#2b4c86", className, style, ...rest }: RopePasswordProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const [shown, setShown] = useState(false);
  const own = useId();
  const id = rest.id ?? own;
  const level = now ? Math.min(4, Math.max(1, Math.round(rate(now)))) : 0;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useReset(input, () => value === undefined && set(defaultValue));
  // How far each strand has been laid in, from the left end to the right.
  const laid = useRef<Spring[]>([1, 2, 3, 4].map((n) => ({ x: level >= n ? 1 : 0, v: 0 })));
  const pluck = useRef<Spring>({ x: 0, v: 0 });
  const last = useRef(now);

  useLoop(
    root,
    (dt) => {
      // Every key plucks the rope. The thicker it is, the less it gives.
      if (last.current !== now) pluck.current.v += [90, 90, 55, 32, 18][level];
      last.current = now;
      let moving = spring(pluck.current, 0, 900, 9, dt, 0.03);
      laid.current.forEach((s, i) => (moving = spring(s, level > i ? 1 : 0, 46, 13, dt, 0.001) || moving));
      return moving;
    },
    () => {
      const c = canvas.current;
      if (c) c.toggleAttribute("data-live", shade(c, FRAG, { laid: laid.current.map((s) => s.x), pluck: pluck.current.x, mark: [1, 3, 5].map((i) => parseInt(marker.slice(i, i + 2), 16) / 255) }));
    },
  );

  return (
    <div ref={root} className={`fg-rope ${className ?? ""}`} style={style}>
      <style href="fg-rope" precedence="fidget">{css}</style>
      <label htmlFor={id}>{label}</label>
      <div className="fg-rope-line">
        <input autoComplete="new-password" spellCheck={false} autoCapitalize="none" {...rest} ref={input} id={id} type={shown ? "text" : "password"} value={now} onChange={(e) => set(e.target.value)} aria-describedby={[rest["aria-describedby"], `${own}-word`].filter(Boolean).join(" ")} />
        <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <output id={`${own}-word`} htmlFor={id}>{level ? words[level - 1] : ""}</output>
    </div>
  );
}

const WORDS = ["Weak", "Fair", "Good", "Strong"];

/** Roughly how many guesses it takes. Runs like "aaa" and "1234" and the usual words count as almost nothing. */
function guess(password: string) {
  const p = password.replace(/pass(word)?|qwerty\w*|letmein|admin|welcome|iloveyou|monkey|dragon/gi, "a");
  const step = (i: number) => p.charCodeAt(i) - p.charCodeAt(i - 1);
  const length = [...p].filter((_, i) => i < 2 || Math.abs(step(i)) > 1 || step(i) !== step(i - 1)).length;
  const pool = (/[a-z]/.test(p) ? 26 : 0) + (/[A-Z]/.test(p) ? 26 : 0) + (/\d/.test(p) ? 10 : 0) + (/[^a-zA-Z\d]/.test(p) ? 32 : 0);
  const bits = length * Math.log2(pool || 1);
  return bits < 45 ? 1 : bits < 70 ? 2 : bits < 100 ? 3 : 4;
}

const FRAG = `
uniform vec4 laid;uniform float pluck;uniform vec3 mark;
const float TAU=6.28318;
float front(float x,float t){return smoothstep(0.,70.,t*(R.x+70.)-x);}
void main(){
  float x=P.x,mid=R.y*.5+pluck*sin(3.14159*x/R.x);
  float thick=front(x,laid.x);
  // How many strands there are at this point along the rope. New ones slip out from behind the last.
  float n=1.+front(x,laid.y)+front(x,laid.z)+front(x,laid.w);
  float r=mix(.8,2.9,thick);
  float spread=r*(n<2.?n-1.:n<3.?mix(1.,1.16,n-2.):mix(1.16,1.36,n-3.));
  float turn=x*TAU/mix(34.,46.,(n-1.)/3.);
  vec3 col=vec3(0.);float a=0.,top=-9.;
  for(int k=0;k<4;k++){
    float there=clamp(n-float(k),0.,1.);
    if(there<=0.)continue;
    float ang=turn+TAU*float(k)/n;
    float slope=spread*cos(ang)*TAU/40.;
    float d=(P.y-mid-spread*sin(ang))/sqrt(1.+slope*slope);
    float rr=r*mix(.4,1.,there),t=d/rr;
    float cover=smoothstep(.5,-.5,abs(d)-rr)*smoothstep(0.,.25,there);
    if(cover<=0.)continue;
    float z=spread*cos(ang)+rr*sqrt(max(0.,1.-t*t));
    // Fibres run round the strand against the lay of the rope.
    float f=noise(vec2((x*.55+d*1.5),d*.35+float(k)*17.))*.6+noise(vec2(x*1.3+d*3.1,d*.8+float(k)*31.))*.4;
    vec3 base=k==1?mark:vec3(.80,.72,.58);
    float light=.40+.62*smoothstep(-1.1,.95,t*.8+.25)*mix(.82,1.,smoothstep(-spread-1.,spread+1.,z));
    vec3 c=base*light*(.74+.52*f);
    c*=mix(.55,1.,smoothstep(1.05,.55,abs(t)));
    // Behind the others and against them it is darker.
    c*=mix(1.,.62,smoothstep(.2,1.,-cos(ang))*step(1.5,n));
    if(z>top){col=mix(col,c,cover);a=max(a,cover);top=mix(top,z,step(.5,cover));}
    else col=mix(c,col,a),a=max(a,cover);
  }
  // Stray hairs, more of them on a thin rope.
  float edge=abs(P.y-mid)-spread-r;
  float hair=smoothstep(.62,.80,noise(vec2(x*.42+P.y*.9,P.y*.22+3.)))*smoothstep(3.6,0.,edge)*step(0.,edge)*thick*mix(.42,.16,(n-1.)/3.);
  float drop=smoothstep(3.2,-1.5,abs(P.y-mid+spread+1.4)-r*.7)*.16*thick;
  vec4 under=vec4(vec3(.52,.44,.32)*hair,hair);
  under+=vec4(0.,0.,0.,drop)*(1.-under.a);
  float ends=smoothstep(0.,3.,x)*smoothstep(0.,3.,R.x-x);
  o=(vec4(col*a,a)+under*(1.-a))*ends;
}`;

const css = `
.fg-rope{display:grid;gap:4px;width:340px;max-width:100%}
.fg-rope label{font-size:14px;opacity:.72}
.fg-rope-line{position:relative;display:flex;align-items:center;gap:12px;padding-bottom:24px}
.fg-rope input{appearance:none;flex:1;min-width:0;height:44px;padding:0;border:0;border-radius:0;background:none;color:inherit;font:inherit;font-size:22px;outline:none}
.fg-rope button{appearance:none;flex:none;min-height:32px;margin:0 -8px 0 0;padding:0 8px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;font-size:14px;opacity:.72;cursor:pointer;-webkit-tap-highlight-color:transparent}
@media (hover:hover){.fg-rope button:hover{opacity:1}}
.fg-rope button:focus-visible{outline:2px solid currentColor;opacity:1}
.fg-rope canvas{position:absolute;left:0;bottom:0;width:100%;height:28px;pointer-events:none}
.fg-rope:dir(rtl) canvas{transform:scaleX(-1)}
.fg-rope canvas:not([data-live]){background:linear-gradient(currentColor 0 0) 0 50%/100% 1px no-repeat}
.fg-rope:has(input:focus-visible) label{opacity:1}
.fg-rope output{min-height:1.4em;font-size:15px}
.fg-rope:has(input:disabled){opacity:.45}
`;
