"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { calm, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface BlownFuseProps {
  /** What went wrong, in a few words. */
  title: string;
  /** What the person can do about it. */
  children?: ReactNode;
  /** Tries again. The wire glows until your promise settles. It has to reject when the try failed, or the message will say it worked. */
  onRetry: () => Promise<unknown>;
  /** Button text. Default "Try again". */
  action?: string;
  /** Said while it is trying. Default "Trying". */
  trying?: string;
  /** Said when it failed once more. Default "Still not working". */
  again?: string;
  /** Takes the place of the title when it worked, until you take the message away. Default "Working again". */
  done?: string;
  className?: string;
}

/** An error message with a glass fuse. The wire has burnt through, glows while you try again, and holds when it works. */
export function BlownFuse({ title, children, onRetry, action = "Try again", trying = "Trying", again = "Still not working", done = "Working again", className }: BlownFuseProps) {
  const [state, setState] = useState<"blown" | "trying" | "whole">("blown");
  const [fails, setFails] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const said = useRef<HTMLElement>(null);
  const gap = useRef<Spring>({ x: 0, v: 0 });
  const soot = useRef<Spring>({ x: 0, v: 0 });
  const heat = useRef(0.2);
  const flash = useRef(0);
  const time = useRef(0);
  // Seconds left until an overloaded wire gives way.
  const fuse = useRef(0.42);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  useLoop(
    root,
    (dt) => {
      time.current += dt;
      if (calm()) {
        [fuse.current, flash.current, heat.current] = [0, 0, state === "trying" ? 0.6 : 0];
        spring(gap.current, +(state === "blown"), 1, 1, dt);
        return spring(soot.current, +(state === "blown"), 1, 1, dt);
      }
      const ease = (to: number, rate: number) => (heat.current += (to - heat.current) * (1 - Math.exp(-dt * rate)));
      if (state === "blown" && fuse.current > 0) {
        fuse.current -= dt;
        ease(1.5, 9);
        if (fuse.current <= 0) flash.current = 1;
        return true;
      }
      const broken = state === "blown" ? 1 : 0;
      let moving = spring(gap.current, broken, broken ? 420 : 60, broken ? 26 : 15, dt, 0.002);
      moving = spring(soot.current, broken, broken ? 34 : 22, broken ? 11 : 9.4, dt, 0.002) || moving;
      flash.current *= Math.exp(-dt * 9);
      ease(state === "trying" ? 0.62 + 0.16 * Math.sin(time.current * 5.2) : 0, state === "trying" ? 6 : 3.2);
      return moving || state === "trying" || heat.current > 0.004 || flash.current > 0.004;
    },
    () => {
      if (canvas.current) root.current?.toggleAttribute("data-live", shade(canvas.current, FRAG, { gap: gap.current.x, soot: soot.current.x, heat: heat.current, flash: flash.current }));
    },
  );

  const retry = async () => {
    if (state !== "blown") return;
    setState("trying");
    try {
      await onRetry();
      if (!alive.current) return;
      // The button is about to go, and would take the keyboard's place on the page with it.
      if (root.current?.contains(document.activeElement)) said.current?.focus();
      setState("whole");
    } catch {
      if (!alive.current) return;
      fuse.current = 0.42;
      setFails((n) => n + 1);
      setState("blown");
    }
  };

  return (
    <div ref={root} className={`fg-fuse ${className ?? ""}`} data-state={state}>
      <style href="fg-fuse" precedence="fidget">{css}</style>
      <span className="fg-fuse-glass" aria-hidden="true"><canvas ref={canvas} /></span>
      <div role="alert">
        <strong ref={said} className="fg-fuse-title" tabIndex={-1}>{state === "whole" ? done : title}</strong>
        {children && <div className="fg-fuse-more">{children}</div>}
      </div>
      <div className="fg-fuse-act">
        {state !== "whole" && <button type="button" aria-disabled={state === "trying"} onClick={retry}>{action}</button>}
        <span role="status">{state === "trying" ? trying : state === "blown" && fails ? again : ""}</span>
      </div>
    </div>
  );
}

const FRAG = `
uniform float gap,soot,heat,flash;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void over(inout vec4 a,vec3 c,float k){a=vec4(c*k,k)+a*(1.-k);}
void main(){
  float W=R.x-32.,H=R.y-32.,px=1./S;
  vec2 p=P-16.;
  float v=(p.y/H-.5)*2.,cap=H*.74,t=(p.x-cap)/(W-2.*cap);
  o=vec4(0.);
  float all=box(p-vec2(W,H)*.5,vec2(W,H)*.5,4.);
  over(o,vec3(0.),smoothstep(11.,-4.,box(p-vec2(W*.5,H*.5+7.),vec2(W*.5-3.,H*.32),6.))*.34);
  float inside=step(0.,t)*step(t,1.);
  float g=v/.86,glass=inside*smoothstep(1.+px*2.4/H,1.,abs(g));
  // The back of the tube, then the wire, then the front.
  over(o,mix(vec3(.55,.62,.68),vec3(.80,.86,.90),.5+.5*g),glass*(.10+.34*pow(abs(g),6.)));
  // The deposit a blown wire leaves on the glass.
  float cloud=fbm(vec2(t*7.,g*1.5+3.));
  float smoke=glass*soot*smoothstep(.0,.55,exp(-pow((t-.5)/.23,2.))*1.05+(cloud-.5)*.75-.12);
  over(o,mix(vec3(.15,.12,.10),vec3(.47,.41,.35),smoothstep(-.9,.5,-g)*cloud*1.6),smoke*.88);
  // The wire sags, and its loose ends curl away from each other.
  float side=t<.5?-1.:1.,open=gap*(side<0.?.135:.115),away=abs(t-.5)-open;
  float curl=gap*exp(-max(away,0.)*13.)*H*.13*side;
  float y=H*(.5+.05*sin(3.14159*t))+curl;
  float slope=gap*exp(-max(away,0.)*13.)*13.*H*.13/(W-2.*cap);
  float d=abs(p.y-y)/sqrt(1.+slope*slope)-1.15;
  float wire=inside*smoothstep(px*.7,-px*.7,d)*(gap>.002?smoothstep(-px/W,px/W,away):1.);
  vec2 tip=vec2(cap+(.5+side*open)*(W-2.*cap),H*.55+H*.13*side*gap);
  float bead=length(p-tip)-2.7*smoothstep(.0,.5,gap),blob=smoothstep(px,-px,bead)*step(.02,gap);
  float hot=heat*exp(-pow((t-.5)/.40,2.));
  vec3 metal=mix(vec3(.36,.38,.41),vec3(.93,.95,.97),smoothstep(1.2,-1.2,(p.y-y)*1.4+.3));
  vec3 fire=mix(vec3(.85,.13,.02),mix(vec3(1.,.55,.12),vec3(1.,.95,.78),smoothstep(.65,1.4,hot)),smoothstep(.15,.7,hot));
  over(o,mix(metal,fire,smoothstep(.06,.45,hot)),wire);
  vec2 b=(p-tip)/2.7;
  over(o,mix(mix(vec3(.17,.17,.18),vec3(.80,.81,.83),smoothstep(.75,.0,length(b-vec2(-.3,-.35)))),fire,smoothstep(.06,.45,hot)),blob);
  // Glow is light, so it adds.
  float near=max(d,0.)+(gap>.002?max(-away,0.)*(W-2.*cap)*.7:0.);
  float glow=inside*(exp(-near/2.4)*.75+exp(-near/9.)*.42)*smoothstep(.05,1.,hot)*mix(1.,smoothstep(0.,.07,abs(t-.5)),smoothstep(0.,.2,gap));
  vec3 add=vec3(1.,.46,.13)*glow;
  add+=vec3(1.,.93,.80)*flash*exp(-length((p-vec2(W,H)*.5)*vec2(.55,1.))/(H*.62))*1.5;
  // Nothing may reach the edge of the canvas, or its box would show.
  add*=smoothstep(15.,2.,all);
  o=vec4(o.rgb+add*(1.-o.rgb),max(o.a,clamp(max(add.r,max(add.g,add.b)),0.,1.)));
  // Front of the glass: one long window and its reflection.
  over(o,vec3(1.),glass*(smoothstep(.10,.03,abs(g+.58))*.62*smoothstep(.02,.07,t)*smoothstep(.98,.93,t)+smoothstep(.09,.0,abs(g-.70))*.20));
  // Caps: turned metal with a rolled lip.
  float ends=min(p.x,W-p.x),capd=max(all,ends-cap);
  float n=clamp(v,-1.,1.),z=sqrt(1.-n*n*.97);
  float sky=smoothstep(.05,-.75,n)*.85+smoothstep(.2,.95,n)*.22;
  vec3 brass=mix(vec3(.20,.17,.13),vec3(.90,.86,.78),clamp(sky*z+.16*z,0.,1.));
  brass+=vec3(1.)*smoothstep(.13,.0,abs(n+.52))*.35;
  float lip=smoothstep(1.6,.4,abs(ends-cap+3.2))+smoothstep(1.4,.3,abs(ends-3.4))*.7;
  brass*=1.-.42*lip;
  brass+=vec3(1.,.6,.25)*smoothstep(cap*.4,cap,ends)*clamp(heat,0.,1.)*.10;
  over(o,brass,smoothstep(px*.6,-px*.6,capd));
}`;

const css = `
.fg-fuse{display:grid;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere;justify-items:start;gap:18px;width:360px;max-width:100%}
.fg-fuse-glass{position:relative;width:148px;height:34px}
.fg-fuse-glass canvas{position:absolute;inset:-16px;width:calc(100% + 32px);height:calc(100% + 32px)}
.fg-fuse:not([data-live]) .fg-fuse-glass{background:linear-gradient(90deg,currentColor 44%,#0000 0 56%,currentColor 0) 0/100% 4px no-repeat}
.fg-fuse:not([data-live])[data-state=whole] .fg-fuse-glass{background-image:linear-gradient(currentColor 0 0)}
.fg-fuse-title{outline:none;display:block;font-size:20px;font-weight:620;line-height:1.3;text-wrap:balance}
.fg-fuse-more{margin-top:4px;font-size:16px;line-height:1.5;opacity:.78;text-wrap:pretty}
.fg-fuse-act{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;min-height:44px;font-size:16px}
.fg-fuse[data-state=whole] .fg-fuse-more{visibility:hidden}
.fg-fuse-act button{appearance:none;min-height:44px;max-width:100%;padding:8px 20px;border:1.5px solid;border-radius:10px;background:color-mix(in srgb,currentColor 9%,#0000);color:inherit;font:inherit;font-weight:560;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:scale .16s cubic-bezier(.23,1,.32,1),opacity .16s,background-color .16s}
.fg-fuse-act button:active{scale:.97}
.fg-fuse-act button:focus-visible{outline:2px solid currentColor;outline-offset:3px}
@media (hover:hover){.fg-fuse-act button:not([aria-disabled=true]):hover{background:color-mix(in srgb,currentColor 17%,#0000)}}
.fg-fuse-act button[aria-disabled=true]{opacity:.55;cursor:progress}
@media (prefers-reduced-motion:reduce){.fg-fuse-act button{transition:none}}
`;
