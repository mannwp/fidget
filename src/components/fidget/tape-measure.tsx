"use client";
import { useEffect, useId, useRef, useState, type TextareaHTMLAttributes } from "react";
import { clamp, spring, useLoop, useReset, useValue, type Spring } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface TapeMeasureProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange" | "maxLength"> {
  /** Visible label. */
  label: string;
  /** Most characters allowed, counted the way maxLength does. Typing past it is possible but invalid. */
  limit: number;
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Called with the next value. */
  onChange?: (value: string) => void;
  /** Words for the count, given how many characters are left. Below zero is too many. Default "40 left" and "12 too many". */
  count?: (left: number) => string;
}

const words = (left: number) => (left < 0 ? `${(-left).toLocaleString("en")} too many` : `${left.toLocaleString("en")} left`);
const CASE = 46;
const TAIL = 84;

/** A text area with a steel tape measure for a limit. The blade runs out as you type, and past the limit it buckles. */
export function TapeMeasure({ label, limit, value, defaultValue = "", onChange, count = words, className, style, ...rest }: TapeMeasureProps) {
  const [now, set] = useValue(value, defaultValue, onChange);
  const own = useId();
  const id = rest.id ?? own;
  const most = Math.max(1, Math.round(limit) || 1);
  const left = most - now.length;
  const over = left < 0;
  const text = count(left);
  const [said, say] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Share of the way to the limit, so that a new width needs no animation.
  const out = useRef<Spring>({ x: clamp(now.length / most, 0, 1), v: 0 });
  const bend = useRef<Spring>({ x: over ? 1.15 : 0, v: 0 });
  const print = useRef<{ key: string; map: Texture } | null>(null);
  useReset(area, () => value === undefined && set(defaultValue));

  // Forms refuse to send it, as they do for any invalid field.
  useEffect(() => area.current?.setCustomValidity(over ? text || words(left) : ""), [over, text, left]);
  // Screen readers hear the count after a pause in the typing, not at every key.
  const before = useRef(now);
  useEffect(() => {
    if (before.current === now) return;
    const t = setTimeout(() => {
      before.current = now;
      say(text);
    }, 1000);
    return () => clearTimeout(t);
  }, [now, text]);

  useLoop(
    root,
    (dt) => {
      const going = spring(out.current, clamp(now.length / most, 0, 1), 130, 21, dt, 0.0004);
      // It gives way slackly and swings a little, but snaps straight again.
      const hanging = over ? spring(bend.current, 1.08 + Math.min(0.26, (-left / most) * 1.5), 85, 6.5, dt, 0.002) : spring(bend.current, 0, 240, 25, dt, 0.002);
      return going || hanging;
    },
    () => {
      const c = canvas.current;
      if (!c || !c.offsetWidth) return;
      const run = c.offsetWidth - CASE - 16;
      const back = getComputedStyle(c).direction === "rtl";
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const key = [run, most, back, ratio].join();
      if (print.current?.key !== key) print.current = { key, map: { data: scale(run, most, back, ratio), version: 0 } };
      const long = 5 + out.current.x * run;
      c.toggleAttribute("data-live", shade(c, FRAG, { len: long, bend: Math.max(0, bend.current.x), hinge: Math.max(20, long - TAIL), slack: clamp((out.current.x - 0.8) / 0.2, 0, 1), wide: run + 40 }, { blade: print.current.map }));
      c.style.setProperty("--out", `${long}px`);
    },
  );

  return (
    <div ref={root} className={`fg-tape ${className ?? ""}`} style={style} data-over={over || undefined}>
      <style href="fg-tape" precedence="fidget">{css}</style>
      <div className="fg-tape-top">
        <label htmlFor={id}>{label}</label>
        <span id={`${own}n`}>{text}</span>
      </div>
      <textarea
        rows={4}
        {...rest}
        ref={area}
        id={id}
        value={now}
        onChange={(e) => set(e.target.value)}
        aria-invalid={over || rest["aria-invalid"]}
        aria-describedby={[rest["aria-describedby"], `${own}n`].filter(Boolean).join(" ")}
      />
      <div className="fg-tape-room"><canvas ref={canvas} aria-hidden="true" /></div>
      <p role="status">{said}</p>
    </div>
  );
}

/** The print on the blade: a tick for every few characters and a number where there is room. The tip is at the right. */
function scale(run: number, most: number, back: boolean, ratio: number) {
  const c = document.createElement("canvas");
  const wide = run + 40;
  c.width = Math.round(wide * ratio);
  c.height = Math.round(16 * ratio);
  const g = c.getContext("2d")!;
  g.scale(c.width / wide, c.height / 16);
  g.fillStyle = "#f3c623";
  g.fillRect(0, 0, wide, 16);
  const each = run / most;
  const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4, 2e4, 5e4, 1e5];
  const named = nice.find((n) => n * each >= 34) ?? 1e6;
  const tick = nice.find((n) => n * each >= 4 && named % n === 0) ?? named;
  g.fillStyle = "#1b1a16";
  g.font = "700 9px system-ui,sans-serif";
  g.textAlign = back ? "left" : "right";
  for (let n = tick; n * each < run + 30; n += tick) {
    const x = wide - n * each;
    const half = n % (named / 2) === 0;
    const h = n % named === 0 ? 16 : half ? 7 : 4;
    // Red where the limit is.
    g.fillStyle = n > most ? "#c02a17" : "#1b1a16";
    g.fillRect(x - 0.4, 16 - h, 0.8, h);
    if (n % named) continue;
    g.save();
    g.translate(x - 2.5, 8.6);
    if (back) g.scale(-1, 1);
    g.fillText(String(n), 0, 0);
    g.restore();
  }
  return c;
}

const FRAG = `
uniform float len,bend,hinge,slack,wide;uniform sampler2D blade;
const float X=${CASE - 6}.,Y=30.,HALF=8.,BEND=9.5;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// Straight out of the case, round a bend, and straight down. Gives the distance to the blade and the place on it.
float strip(vec2 q,out vec2 at){
  float s=clamp(q.x/max(len,1.),0.,1.2);
  q.y-=slack*4.*s*s*s;
  if(bend<.001){at=q;return max(abs(q.y)-HALF,q.x-len);}
  vec2 c=q-vec2(hinge,BEND);
  vec2 dir=vec2(cos(bend),sin(bend)),e=q-vec2(hinge+BEND*sin(bend),BEND-BEND*cos(bend));
  vec2 tail=vec2(hinge+BEND*bend+dot(e,dir),dot(e,vec2(-dir.y,dir.x)));
  float a=atan(c.x,-c.y);
  // Each piece reaches a pixel into the next, so no seam shows.
  float one=max(abs(q.y)-HALF,q.x-hinge-1.);
  float three=max(max(abs(tail.y)-HALF,hinge+BEND*bend-tail.x-1.),tail.x-len);
  float two=max(max(abs(BEND-length(c))-HALF,-a*BEND-1.),(a-bend)*BEND-1.);
  if(a<-1.5708)two=99.;
  if(one<=two&&one<=three)at=q;
  else if(two<=three)at=vec2(hinge+a*BEND,BEND-length(c));
  else at=tail;
  return min(one,min(two,three));
}
void main(){
  vec2 q=P-vec2(X,Y),at,far;
  float px=.6/S+.15;
  float d=strip(q,at);
  float shade_=strip(q-vec2(0.,5.),far);
  float dark=smoothstep(6.,-4.,shade_)*step(0.,q.x)*.26;
  // Printed steel, dished along its length. The dish goes flat where it folds.
  float v=at.y/HALF,fold=exp(-pow(abs(at.x-hinge-BEND*bend*.5)/13.,2.))*smoothstep(0.,.6,bend);
  vec3 c=texture(blade,vec2(1.-(len-at.x)/wide,clamp(v*.5+.5,.01,.99))).rgb;
  c*=c;
  float dish=mix(.70+.42*smoothstep(-1.15,.35,-v+.1)-.16*smoothstep(.45,1.,-v),.96,fold);
  c*=dish*mix(1.,.80,smoothstep(hinge,hinge+BEND*max(bend,.01),at.x)*smoothstep(0.,1.,bend));
  c+=vec3(1.,.97,.85)*exp(-pow(abs(v+.42)/.13,2.))*.20*(1.-fold);
  c+=vec3(1.,.97,.85)*fold*.16;
  // Shadow of the case mouth on the blade.
  c*=mix(.35,1.,smoothstep(4.,16.,at.x));
  float on=smoothstep(px,-px,d)*step(0.,q.x);
  vec4 r=vec4(0.,0.,0.,dark);
  r=mix(r,vec4(sqrt(c),1.),on);
  // The hook at the end.
  float hd=box(vec2(at.x-len,at.y-2.),vec2(1.9,HALF+3.),.8);
  if(at.x>hinge-2.||bend<.001)r=mix(r,vec4(mix(vec3(.80,.81,.83),vec3(.38,.39,.42),smoothstep(-1.5,1.8,at.x-len)),1.),smoothstep(px,-px,hd));
  // The case.
  vec2 k=P-vec2(${CASE / 2}.,22.);
  float b=box(k,vec2(${CASE / 2 - 1}.,20.),9.);
  r+=vec4(0.,0.,0.,smoothstep(7.,-5.,box(k-vec2(0.,4.),vec2(${CASE / 2 - 2}.,19.),9.))*.34)*(1.-r.a);
  float up=k.y/20.;
  vec3 body=mix(vec3(.215,.22,.24),vec3(.085,.088,.10),up*.5+.5);
  body+=smoothstep(1.6,0.,abs(b+1.2))*smoothstep(.1,-1.,up)*.30;
  float m=length(k-vec2(-2.,-1.))-12.5;
  float turn=atan(k.y+1.,k.x+2.);
  vec3 steel=vec3(.70,.71,.73)*(.62+.38*pow(abs(cos(turn-.9)),3.)+.16*pow(abs(sin(turn-.9)),8.))*(.97+.05*noise(vec2(length(k-vec2(-2.,-1.))*5.,1.)));
  body=mix(body,steel,smoothstep(px,-px,m));
  body*=1.-.55*smoothstep(1.3,0.,abs(m));
  r=mix(r,vec4(body,1.),smoothstep(px,-px,b));
  o=vec4(r.rgb*r.a,r.a);
}`;

const css = `
.fg-tape{position:relative;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;width:420px;max-width:100%}
.fg-tape-top{display:flex;align-items:baseline;justify-content:space-between;gap:16px;font-size:16px}
.fg-tape-top span{flex:none;font-size:15px;font-variant-numeric:tabular-nums;opacity:.72}
.fg-tape[data-over] .fg-tape-top span{color:#b3231b;font-weight:600;opacity:1}
.fg-tape textarea{appearance:none;box-sizing:border-box;display:block;width:100%;min-height:96px;margin:0;padding:12px 14px;border:0;border-radius:10px;background:color-mix(in srgb,currentColor 7%,#0000);color:inherit;font:inherit;font-size:17px;line-height:1.5;resize:vertical}
.fg-tape textarea:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.fg-tape-room{position:relative;height:48px;pointer-events:none}
/* Taller than its room, for the blade to hang into. */
.fg-tape canvas{position:absolute;top:0;left:0;width:100%;height:140px}
.fg-tape:dir(rtl) canvas{transform:scaleX(-1)}
.fg-tape canvas:not([data-live]){height:3px;background:linear-gradient(currentColor 0 0) 0 0/var(--out,0) 100% no-repeat}
.fg-tape:has(textarea:disabled){opacity:.45}
.fg-tape [role=status]{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`;
