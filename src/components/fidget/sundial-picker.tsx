"use client";
import { useEffect, useRef } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface SundialPickerProps {
  /** Accessible name. */
  label: string;
  /** Controlled time, as "14:30". */
  value?: string;
  /** Starting time when uncontrolled. Default "10:00". */
  defaultValue?: string;
  /** Called with the next time, as "14:30". */
  onChange?: (value: string) => void;
  /** Earliest time. A sundial starts at "06:00", which is the default. */
  min?: string;
  /** Latest time. A sundial ends at "18:00", which is the default. */
  max?: string;
  /** Minutes between choices. Default 15. */
  step?: number;
  /** Writes the time out. Default: 24 hours, as "14:30". */
  format?: (value: string) => string;
  /** Name of the field in a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
}

const LAT = (50 * Math.PI) / 180;
const SUMMER = (20 * Math.PI) / 180;
const minutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return clamp(h * 60 + (m || 0) || 0, 360, 1080);
};
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hourAngle = (m: number) => ((m - 720) / 720) * Math.PI;
/** Where the shadow falls, from north. Hours are not evenly spaced on a flat dial. */
const shadowAngle = (m: number) => Math.atan2(Math.sin(LAT) * Math.sin(hourAngle(m)), Math.cos(hourAngle(m)));

/** A time picker for daytime hours. Drag the shadow round a sundial and the light changes with the hour. */
export function SundialPicker({ label, value, defaultValue = "10:00", onChange, min = "06:00", max = "18:00", step = 15, format = (v) => v, name, disabled, className }: SundialPickerProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lo = minutes(min);
  // Without a step it moves by the minute, as the input in it does.
  const by = step > 0 ? step : 1;
  // The last choice, which can be before `max`.
  const hi = lo + Math.max(0, Math.floor((minutes(max) - lo) / by)) * by;
  const at = clamp(minutes(now), lo, hi);
  const sun = useRef<Spring>({ x: at, v: 0 });
  const cuts = useRef<Texture | null>(null);
  useReset(root, () => value === undefined && set(defaultValue));

  const wake = useLoop(
    root,
    (dt) => spring(sun.current, at, 70, 15, dt, 0.05),
    () => {
      const c = canvas.current;
      if (!c) return;
      const H = hourAngle(clamp(sun.current.x, 360, 1080));
      const light = [
        -Math.cos(SUMMER) * Math.sin(H),
        Math.cos(LAT) * Math.sin(SUMMER) - Math.sin(LAT) * Math.cos(SUMMER) * Math.cos(H),
        Math.sin(LAT) * Math.sin(SUMMER) + Math.cos(LAT) * Math.cos(SUMMER) * Math.cos(H),
      ];
      root.current?.toggleAttribute("data-flat", !shade(c, FRAG, { sun: light }, { cuts: carve(c, cuts) }));
      root.current?.style.setProperty("--turn", `${shadowAngle(sun.current.x)}rad`);
    },
  );

  useEffect(() => {
    // Numbers carved before the page font arrived have to be cut again.
    document.fonts.ready.then(() => {
      if (cuts.current) (cuts.current.data as HTMLCanvasElement).width = 0;
      wake();
    });
  }, [wake]);

  const point = (e: React.PointerEvent) => {
    if (disabled) return;
    const b = canvas.current!.getBoundingClientRect();
    const theta = clamp(Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height * FOOT - e.clientY), -Math.PI / 2, Math.PI / 2);
    const H = Math.atan2(Math.sin(theta), Math.cos(theta) * Math.sin(LAT));
    const m = 720 + (H / Math.PI) * 720;
    set(clock(clamp(lo + Math.round((m - lo) / by) * by, lo, hi)));
  };
  return (
    <div ref={root} className={`fg-sundial ${className ?? ""}`} data-disabled={disabled || undefined}>
      <style href="fg-sundial" precedence="fidget">{css}</style>
      <div
        className="fg-sundial-face"
        onPointerDown={(e) => {
          if (e.button || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          point(e);
        }}
        onPointerMove={(e) => e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId) && point(e)}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <input type="range" aria-label={label} aria-valuetext={format(clock(at))} min={lo} max={hi} step={step} value={at} disabled={disabled} onChange={(e) => set(clock(+e.target.value))} />
        {Array.from({ length: 13 }, (_, i) => {
          const a = shadowAngle(360 + i * 60);
          return <span key={i} aria-hidden="true" style={{ left: `${50 + Math.sin(a) * OUT * 100}%`, top: `${(FOOT - Math.cos(a) * OUT * RATIO) * 100}%` }}>{i + 6}</span>;
        })}
      </div>
      <output aria-hidden="true">{format(clock(at))}</output>
      {name && <input type="hidden" name={name} value={clock(at)} disabled={disabled} />}
    </div>
  );
}

const RATIO = 1.6;
const FOOT = 0.845;
const OUT = 0.415; // How far out the numbers are, as a share of the width.

/** Draws what is cut into the stone: white is deep. The shader lights the edges of it from where the sun is. */
function carve(face: HTMLCanvasElement, kept: { current: Texture | null }) {
  const [w, h] = [face.offsetWidth, face.offsetHeight];
  const mask = (kept.current?.data as HTMLCanvasElement | undefined) ?? document.createElement("canvas");
  if (kept.current && mask.width === w * 3) return kept.current;
  [mask.width, mask.height] = [w * 3, h * 3];
  const g = mask.getContext("2d")!;
  g.scale(3, 3);
  g.fillRect(0, 0, w, h);
  g.translate(w / 2, h * FOOT);
  g.strokeStyle = g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `640 ${w * 0.043}px ${getComputedStyle(face).fontFamily}`;
  for (let i = 0; i <= 24; i++) {
    const a = shadowAngle(360 + i * 30);
    const [x, y] = [Math.sin(a) * w, -Math.cos(a) * w];
    g.lineWidth = i % 2 ? 1.1 : 1.9;
    const from = i % 2 ? 0.325 : 0.225;
    g.beginPath();
    g.moveTo(x * from, y * from);
    g.lineTo(x * 0.352, y * 0.352);
    g.stroke();
    if (i % 2 === 0) g.fillText(`${6 + i / 2}`, x * OUT, y * OUT + 1);
  }
  for (const [r, wide] of [[0.362, 2], [0.372, 0.9]]) {
    g.lineWidth = wide;
    g.beginPath();
    g.arc(0, 0, r * w, Math.PI, 0);
    g.stroke();
  }
  kept.current = { data: mask, version: (kept.current?.version ?? 0) + 1, mipmap: true };
  return kept.current;
}

const FRAG = `
uniform vec3 sun;uniform sampler2D cuts;
float tri(vec2 p,vec2 a,vec2 b,vec2 c){
  vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;
  vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
  float s=sign(e0.x*e2.y-e0.y*e2.x);
  vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y);
}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// The slab was sawn and then dressed by hand, so its edge is never quite straight.
float slab(vec2 p){return box(p-R*.5,R*.5-9.,7.)+(fbm(p*.07)-.5)*1.1;}
// Broad stains need only the first turns of fbm. The rest is given its average.
float broad(vec2 p){return .5*noise(p)+.25*noise(p*2.+3.)+.125*noise(p*4.+7.)+.047;}
// The slope of the noise at p. It costs no more than the noise itself, where comparing neighbours costs three times that.
vec2 tilt(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);
  float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),k=a-b-c+hash(i+vec2(1,1));
  return d*vec2(b-a+k*u.y,c-a+k*u.x);
}
vec2 grain(vec2 p){
  mat2 m=mat2(.05);float a=.55;vec2 g=.077*tilt(p*.7+9.)+.092*tilt(p*1.4+3.);
  for(int i=0;i<5;i++){g+=a*tilt(m*p)*m;m=mat2(1.6,1.2,-1.2,1.6)*m;a*=.5;}
  return g;
}
vec3 brass(float k){return mix(vec3(.24,.16,.07),vec3(.88,.70,.40),smoothstep(-.9,.8,k))+vec3(.9,.8,.55)*exp(-pow((k-.6)/.2,2.))*.4;}
void main(){
  float px=.75/S,w=R.x;
  vec2 F=vec2(w*.5,R.y*${FOOT}),p=P-F;
  float rough=box(P-R*.5,R*.5-9.,7.);
  float under=.34*smoothstep(9.,-7.,box(P-R*.5-vec2(-normalize(sun).x*3.,3.),R*.5-9.,7.));
  // Off the slab there is only its shadow.
  if(rough>2.){o=vec4(0.,0.,0.,under);return;}
  float body=slab(P),in_=smoothstep(px,-px,body);
  vec3 L=normalize(vec3(sun.x,-sun.y,sun.z));
  vec2 e=vec2(.8,0.);
  // Left, right, above and below: together they say how deep it is here, and their differences which way it leans.
  vec4 near=vec4(texture(cuts,(P-e)/R).r,texture(cuts,(P+e)/R).r,texture(cuts,(P-e.yx)/R).r,texture(cuts,(P+e.yx)/R).r);
  float c=dot(near,vec4(.25));
  vec3 n=vec3(-.8*grain(P),1.7);
  // The walls of a cut lean in, so the near one is dark and the far one catches the sun.
  n.xy+=(near.yw-near.xz)*1.5;
  // Only the rim is bevelled.
  if(rough>-6.)n.xy+=vec2(slab(P+e)-slab(P-e),slab(P+e.yx)-slab(P-e.yx))/1.6*smoothstep(-4.5,-.5,body)*1.7;
  n=normalize(n);
  float len=w*.15,h=len*1.19;
  vec2 N=vec2(0.,-len),T=N-L.xy/max(L.z,.08)*h;
  // A shadow is sharp where it starts and soft where the brass is high above the stone.
  float soft=.6+.026*length(p)+.045*length(p-N)*(1.-L.z);
  float dark=smoothstep(soft,-soft,tri(p,vec2(0.),N,T)-.9);
  float high=smoothstep(.24,.80,L.z);
  vec3 beam=mix(vec3(1.20,.90,.62),vec3(1.05,1.,.91),high),sky=mix(vec3(.42,.44,.52),vec3(.42,.46,.53),high);
  vec3 stone=mix(vec3(.80,.775,.72),vec3(.735,.70,.635),smoothstep(.3,.7,broad(P*vec2(.012,.03)+7.)));
  stone*=.965+.07*hash(floor(P*S));
  // Faint beds, the way limestone was laid down.
  stone*=1.-.05*smoothstep(.45,.75,broad(vec2(P.x*.008,P.y*.12+broad(P*.02)*3.)));
  stone=mix(stone,vec3(.27,.23,.19),c*.70);
  float lit=max(dot(n,L),0.)/mix(.50,1.,high);
  vec3 col=stone*(sky*.92+beam*min(lit,1.45)*.78*(1.-dark));
  // The plate the fin stands on, with a screw at each end.
  vec2 q=p-vec2(0.,-len*.5);
  float plate=box(q,vec2(6.5,len*.5+11.),3.);
  col*=1.-.35*smoothstep(4.,-1.,box(q-vec2(-L.x*1.6,1.),vec2(6.5,len*.5+11.),3.))*step(0.,plate);
  float side=clamp(-L.x*q.x/6.5*-1.,-1.,1.);
  vec3 metal=brass(.10+.35*side+.30*(noise(vec2(q.x*5.,q.y*.25))-.5))*mix(vec3(1.05,.86,.68),vec3(1.),high)*(1.-.52*dark);
  metal+=.22*smoothstep(1.,.2,abs(plate+.8));
  vec2 sc=vec2(q.x,abs(q.y)-len*.5-5.5);float hd=length(sc);
  metal*=1.-.55*smoothstep(px,-px,abs(hd-2.9)-.45);
  metal*=1.-.7*smoothstep(px,-px,max(abs(sc.x*.8+sc.y*.6)-.5,hd-2.3));
  col=mix(col,metal,smoothstep(px,-px,plate));
  float fin=smoothstep(px,-px,box(q,vec2(2.,len*.5),.8));
  vec3 top_=brass(.55+.35*clamp(q.x*sign(L.x+1e-4),-1.,1.))*mix(vec3(1.12,.90,.68),vec3(1.12),high);
  col=mix(col,top_,fin);
  o=vec4(clamp(col,0.,1.)*in_,max(in_,under*(1.-in_)));
}`;

const css = `
.fg-sundial{display:grid;justify-items:center;gap:12px;width:400px;max-width:100%}
.fg-sundial-face{position:relative;width:100%;aspect-ratio:${RATIO};touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;border-radius:12px}
.fg-sundial-face:active{cursor:grabbing}
.fg-sundial canvas{position:absolute;inset:0;width:100%;height:100%}
.fg-sundial input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.fg-sundial-face:has(:focus-visible){outline:2px solid currentColor;outline-offset:4px}
.fg-sundial span{position:absolute;translate:-50% -50%;font-size:15px;font-weight:620;line-height:1;color:#3a2f22;visibility:hidden;pointer-events:none}
.fg-sundial[data-flat] span{visibility:visible}
.fg-sundial output{font-size:30px;font-weight:600;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.fg-sundial[data-disabled]{opacity:.45}
.fg-sundial[data-disabled] .fg-sundial-face{cursor:not-allowed}
.fg-sundial[data-flat] .fg-sundial-face{background:#cfc4b2}
.fg-sundial[data-flat] .fg-sundial-face::after{content:"";position:absolute;left:50%;bottom:15.5%;width:3px;height:52%;margin-left:-1.5px;background:#3a2f22;transform-origin:50% 100%;rotate:var(--turn)}
`;
