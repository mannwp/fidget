"use client";
import { useRef } from "react";
import { clamp, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface ChromaStepperProps {
  /** Three to six short step names. */
  steps: string[];
  /** Index of the current step. Pass steps.length when everything is done. */
  current: number;
  /** Called when someone picks a step. Leave it out for a read-only stepper. */
  onChange?: (step: number) => void;
  /** Accessible name. Default "Progress". */
  label?: string;
  className?: string;
}

/** A stepper on filter paper. The ink soaks its way to the current step, and separates into its colours as it goes. */
export function ChromaStepper({ steps, current, onChange, label = "Progress", className }: ChromaStepperProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const n = steps.length;
  const now = clamp(current || 0, 0, n);
  const goal = !n ? 0 : now >= n ? 1 : (now + 0.5) / n;
  const front = useRef<Spring>({ x: goal * 0.6, v: 0 });

  // Wicking slows down as it goes, so this is heavily damped on purpose.
  useLoop(
    root,
    (dt) => spring(front.current, goal, 15, 8.6, dt, 0.0003),
    () => {
      if (canvas.current) shade(canvas.current, FRAG, { front: front.current.x, n });
    },
  );

  return (
    <div ref={root} className={`fg-chroma ${className ?? ""}`}>
      <style href="fg-chroma" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <ol aria-label={label} style={{ gridTemplateColumns: `repeat(${n},minmax(0,1fr))` }}>
        {steps.map((step, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={!onChange}
              aria-current={i === now ? "step" : undefined}
              aria-label={`${step}, step ${i + 1} of ${n}${i < now ? ", done" : ""}`}
              data-done={i < now || undefined}
              onClick={() => i !== now && onChange?.(i)}
            >
              {step}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

const FRAG = `
uniform float front,n;
void main(){
  vec2 p=P;float W=R.x,H=R.y,px=1./S;
  // Paper: long fibres over a fine tooth.
  float tooth=noise(p*1.9)*.5+noise(p*vec2(.35,2.6))*.5;
  float fibre=fbm(p*vec2(.09,.55))-.5;
  float cloud=fbm(p*.045+9.)-.5;
  vec3 c=vec3(.982,.978,.965)-tooth*.030-cloud*.03;
  c-=smoothstep(.80,.86,noise(p*vec2(.12,.9)+40.))*.018;
  float start=10.,run=(W-start)*front;
  // Capillaries run ahead unevenly; the unevenness grows with distance travelled.
  float ragged=(fbm(vec2(p.y*.10,3.+p.x*.006))-.5)*(10.+run*.055)+(noise(vec2(p.y*.55,p.x*.03))-.5)*6.+fibre*9.;
  float x=p.x-start-ragged;
  float bow=pow(abs(p.y/H-.5)*2.,2.)*(-7.-run*.012);
  x-=bow;
  vec3 dye=vec3(0.);
  // Each pigment travels a fixed share of the way, spreads as it goes, and drags a tail.
  #define INK(rf,amount,absorb) {float at=run*rf;float s=5.+run*.046*(1.2-rf*.4);float d=x-at;float g=exp(-pow(d/(d>0.?s*.62:s*1.7),2.));dye+=absorb*g*amount;}
  INK(.965,.95,vec3(.95,.24,.03))
  INK(.80,.80,vec3(.72,.66,.05))
  INK(.61,1.00,vec3(.08,.95,.42))
  INK(.42,.72,vec3(.02,.36,1.00))
  INK(.24,.62,vec3(.06,.62,.90))
  float smear=smoothstep(run+4.,run*.2,x)*smoothstep(-14.,6.,p.x-start*.2);
  dye+=vec3(.13,.17,.10)*smear*.55;
  // Where the pen sat.
  dye+=vec3(.90,.92,.80)*exp(-pow((p.x-start-2.-ragged*.12)/6.,2.))*.95;
  dye*=.86+fibre*.55+tooth*.22;
  // Clean water just ahead, and the tide mark where it dries.
  float wet=smoothstep(run+16.,run+9.,x);
  c*=1.-wet*vec3(.030,.024,.016);
  dye+=vec3(.20,.10,.06)*exp(-pow((x-run-12.)/1.5,2.))*.40;
  c*=exp(-max(dye,0.)*1.55);
  // Pencil ticks.
  for(float i=0.;i<n;i++){float tx=W*(i+.5)/n;float tick=smoothstep(.9,.2,abs(p.x-tx))*step(H-11.,p.y)*(.55+.45*noise(p*2.));c=mix(c,vec3(.30,.30,.32),tick*.6);}
  c+=(hash(p*S)-.5)*.014;
  float d=max(max(-p.x,p.x-W),max(-p.y,p.y-H))+2.;
  float a=smoothstep(2.+px,2.-px,d+max(0.,0.));
  o=vec4(c,1.)*a;
}`;

const css = `
.fg-chroma{width:500px;max-width:100%}
.fg-chroma canvas{display:block;width:100%;height:74px;border-radius:2px;box-shadow:0 0 0 .5px #2b2a2526,0 1px 2px #2b2a251f,0 16px 26px -20px #2b2a2580}
.fg-chroma:dir(rtl) canvas{scale:-1 1}
.fg-chroma ol{display:grid;margin:8px 0 0;padding:0;list-style:none}
.fg-chroma button{appearance:none;width:100%;min-height:36px;padding:4px 2px;border:0;background:none;color:inherit;font-family:inherit;font-size:15px;font-weight:480;line-height:1.25;overflow-wrap:anywhere;hyphens:auto;opacity:.66;cursor:pointer;transition:opacity .3s}
.fg-chroma button:disabled{cursor:default}
.fg-chroma button[data-done]{opacity:.9}
.fg-chroma button[aria-current]{opacity:1;font-weight:640}
.fg-chroma button:focus-visible{outline:2px solid currentColor;outline-offset:-2px;border-radius:6px}
@media (max-width:420px){.fg-chroma button{font-size:13px}}
`;
