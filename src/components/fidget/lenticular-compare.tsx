"use client";
import { useEffect, useRef, useState } from "react";
import { clamp, spring, useLoop, useValue, type Spring } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface LenticularCompareProps {
  /** Accessible name, such as "Compare day and night". */
  label: string;
  /** Image seen from the left. Must be the same shape as the other one. */
  before: { src: string; alt: string };
  /** Image seen from the right. */
  after: { src: string; alt: string };
  /** Width divided by height. Default 1.45. */
  ratio?: number;
  /** Controlled angle, 0 to 100. */
  value?: number;
  /** Starting angle when uncontrolled. Default 0. */
  defaultValue?: number;
  /** Called with the next angle. */
  onChange?: (value: number) => void;
  /** Width of one lens in pixels. Default 4. */
  pitch?: number;
  className?: string;
}

/** Before and after on one ribbed print. Drag to tilt it and one picture flips into the other, a few lenses at a time. */
export function LenticularCompare({ label, before, after, ratio = 1.45, value, defaultValue = 0, onChange, pitch = 4, className }: LenticularCompareProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const maps = useRef<{ a?: Texture; b?: Texture; shape?: number }>({});
  const [start] = useState(now);
  const tilt = useRef<Spring>({ x: now / 100, v: 0 });

  const wake = useLoop(
    root,
    (dt) => spring(tilt.current, clamp(now, 0, 100) / 100, 130, 15, dt, 0.0004),
    () => {
      const t = tilt.current.x;
      const { a, b, shape = 1 } = maps.current;
      const r = shape / ratio;
      if (!canvas.current || !card.current || !over.current) return;
      const drawn = !!a && !!b && shade(canvas.current, FRAG, { tilt: t, pitch: Math.max(1, pitch), crop: [Math.min(1, 1 / r), Math.min(1, r)] }, { a, b });
      card.current.toggleAttribute("data-live", drawn);
      // Without WebGL the plain pictures fade into each other.
      over.current.style.opacity = `${drawn ? 0 : clamp((t - 0.35) / 0.3, 0, 1)}`;
    },
  );
  useEffect(() => {
    let live = true;
    const load = (src: string) =>
      new Promise<Texture>((ok, no) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => ok({ data: img, version: 0, mipmap: true });
        img.onerror = no;
        img.src = src;
      });
    Promise.all([load(before.src), load(after.src)]).then(
      ([a, b]) => {
        if (!live) return;
        const img = a.data as HTMLImageElement;
        maps.current = { a, b, shape: img.naturalWidth / img.naturalHeight };
        wake();
      },
      () => {
        if (!live) return;
        maps.current = {}; // The plain images show instead.
        wake();
      },
    );
    return () => {
      live = false;
    };
  }, [before.src, after.src, wake]);

  return (
    <div ref={root} className={`fg-lenti ${className ?? ""}`}>
      <style href="fg-lenti" precedence="fidget">{css}</style>
      <div ref={card} className="fg-lenti-card" style={{ aspectRatio: ratio }}>
        <img src={before.src} alt={before.alt} />
        <img ref={over} src={after.src} alt={after.alt} style={{ opacity: start < 50 ? 0 : 1 }} />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <input type="range" aria-label={label} min={0} max={100} value={now} aria-valuetext={now < 50 ? before.alt : after.alt} onChange={(e) => set(+e.target.value)} />
    </div>
  );
}

// The sheet is turned in here and not with a CSS transform. Turning a finished picture squeezes ribs this fine
// off the pixel grid, and whole groups of them double up or vanish.
const FRAG = `
uniform sampler2D a,b;uniform float tilt,pitch;uniform vec2 crop;
float sq(float x){return x*x;}
void main(){
  vec2 W=R-vec2(28.,48.),q=P-R*.5; // the canvas is a little larger than the sheet, as in the css below
  float turn=(.5-tilt)*.4538,far=max(1100.,max(W.x*2.4,W.x*W.y*.0034));
  float x=q.x*far/(cos(turn)*far-q.x*sin(turn));
  vec2 p=vec2(x,q.y*(far+x*sin(turn))/far)+W*.5;
  vec2 e=abs(p-W*.5)-W*.5+10.;
  float d=length(max(e,0.))+min(max(e.x,e.y),0.)-10.;
  float inside=clamp(.5-d/max(length(vec2(dFdx(d),dFdy(d))),1e-4),0.,1.);
  // Eye angle changes across the sheet, so the flip travels over it like a wave.
  float eye=(tilt-.5)*2.6-(p.x/W.x-.5)*1.05;
  vec2 uv=(p/W-.5)*.955+.5+vec2(eye*.010,0.);uv=(uv-.5)*crop+.5; // enough overscan that the parallax never runs off the picture
  vec3 A=texture(a,uv).rgb,B=texture(b,uv).rgb;
  // Each pixel averages the ribs it covers, so they stay even at any angle.
  int n=S<1.5?5:3;
  float wide=(S<1.5?1.5:1.)*abs(dFdx(p.x)),shine=0.,cool=0.,slope=clamp(eye*.85,-1.4,1.4);
  vec3 one=vec3(0.),two=vec3(0.);
  for(int i=0;i<n;i++){
    float at=(p.x+wide*((float(i)+.5)/float(n)-.5))/pitch,lens=floor(at),f=(at-lens)*2.-1.; // -1 to 1 across one lens
    float m=smoothstep(-.17,.17,eye+f*.20+(hash(vec2(lens+7.,2.))-.5)*.10);
    vec3 mix3=clamp(m+vec3(.03,0.,-.03)*(1.-abs(2.*m-1.)),0.,1.)*.945+.0275; // a ghost of the other picture
    float k=.80+.23*sqrt(max(0.,1.-f*f)); // cylindrical lenses have dark valleys
    one+=(1.-mix3)*k;two+=mix3*k;
    shine+=exp(-sq((f-slope)/.26));cool+=exp(-sq((f-slope-.35)/.2));
  }
  // And a glint that slides as the sheet turns.
  float window=exp(-sq((p.x/W.x-.5+eye*.42)/.20));
  vec3 c=A*one+B*two+vec3(1.,.98,.95)*shine*(.05+.26*window)+vec3(.55,.75,1.)*cool*window*.07;
  c=c/float(n)+(1.-smoothstep(.2,1.3,p.y))*.22;
  o=vec4(clamp(c,0.,1.)*inside,inside);
}`;

const css = `
.fg-lenti{position:relative;width:480px;max-width:100%}
.fg-lenti-card{position:relative;border-radius:10px;background:#0d1016}
/* Smaller than the sheet, so that its shadow never shows an edge when the sheet turns. */
.fg-lenti-card::before{content:"";position:absolute;inset:30px;box-shadow:0 34px 50px #000000b3}
.fg-lenti-card img{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;object-fit:cover}
.fg-lenti-card canvas{position:absolute;inset:-24px -14px;width:calc(100% + 28px);height:calc(100% + 48px);pointer-events:none}
.fg-lenti-card[data-live]{background:none}
.fg-lenti-card[data-live] img{opacity:0}
.fg-lenti input{appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;overflow:hidden;touch-action:pan-y}
.fg-lenti input::-webkit-slider-thumb{appearance:none;width:60px;height:400px}
.fg-lenti:has(input:focus-visible){outline:2px solid currentColor;outline-offset:8px;border-radius:12px}
`;
