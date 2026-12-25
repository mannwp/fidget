"use client";
import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from "react";
import { calm, clamp, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface BubbleTipProps {
  /** A few words of plain text. */
  tip: string;
  /** The button or link it belongs to. One element that takes focus. */
  children: ReactElement<{ "aria-describedby"?: string }>;
  /** Milliseconds a mouse has to rest before it is blown. Default 250. */
  delay?: number;
  className?: string;
}

/** A tooltip blown from soap film. Its colours drain while you read, and it pops when you leave. */
export function BubbleTip({ tip, children, delay = 250, className }: BubbleTipProps) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const air = useRef<Spring>({ x: 0, v: 0 });
  const age = useRef(0);
  const hole = useRef(0);
  const wait = useRef(0);
  // Where it breaks, from its middle.
  const prick = useRef([0, 0]);

  useLoop(
    root,
    (dt) => {
      if (open) {
        age.current = calm() ? 5 : age.current + dt;
        // It is still once the film has drained, a few seconds in.
        return spring(air.current, 1, 150, 11, dt) || age.current < 5;
      }
      if (hole.current >= 1) return false;
      hole.current = calm() ? 1 : Math.min(1, hole.current + dt / 0.46);
      return true;
    },
    () => {
      const el = pop.current;
      const c = canvas.current;
      if (!el || !c || !el.matches(":popover-open")) return;
      if (!open && hole.current >= 1) {
        el.hidePopover();
        return;
      }
      const x = air.current.x;
      el.toggleAttribute("data-flat", !shade(c, FRAG, { air: x, wob: clamp(air.current.v * 0.12, -0.6, 0.6), age: Math.min(age.current, 5), hole: hole.current, prick: prick.current }));
      el.style.setProperty("--air", clamp((x - 0.55) / 0.35, 0, 1).toFixed(3));
      el.style.setProperty("--hole", hole.current.toFixed(3));
    },
  );

  useEffect(() => {
    if (!open) return;
    const [el, host] = [pop.current!, root.current!.firstElementChild!];
    [air.current.x, air.current.v, age.current, hole.current] = [calm() ? 1 : 0.12, 0, 0, 0];
    if (!el.matches(":popover-open")) el.showPopover();
    const place = () => {
      const b = host.getBoundingClientRect();
      // On a zoomed page boxes are measured after the zoom and positions are set before it.
      const zoom = el.currentCSSZoom ?? 1;
      const [w, h] = [el.offsetWidth * zoom, el.offsetHeight * zoom];
      const below = b.top < h;
      el.toggleAttribute("data-below", below);
      el.style.left = `${clamp(b.left + b.width / 2 - w / 2, 0, Math.max(0, document.documentElement.clientWidth - w)) / zoom}px`;
      el.style.top = `${(below ? b.bottom : b.top - h) / zoom}px`;
    };
    place();
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", key);
    addEventListener("scroll", place, true);
    addEventListener("resize", place);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("scroll", place, true);
      removeEventListener("resize", place);
    };
  }, [open]);
  useEffect(() => () => clearTimeout(wait.current), []);
  // Nothing is drawn off screen, so a bubble that is scrolled away has to be taken down without its burst.
  useEffect(() => {
    if (open) return;
    const late = setTimeout(() => pop.current?.matches(":popover-open") && pop.current.hidePopover(), 700);
    return () => clearTimeout(late);
  }, [open]);

  const blow = (after: number) => {
    clearTimeout(wait.current);
    // Back while it bursts: the drops land before the next one is blown.
    if (hole.current > 0 && hole.current < 1) after = Math.max(after, (1 - hole.current) * 460 + 40);
    if (after) wait.current = window.setTimeout(() => setOpen(true), after);
    else setOpen(true);
  };
  const leave = (e: React.PointerEvent) => {
    clearTimeout(wait.current);
    const b = pop.current!.getBoundingClientRect();
    const zoom = pop.current!.currentCSSZoom ?? 1;
    prick.current = [(e.clientX - b.left - b.width / 2) / zoom, (e.clientY - b.top - b.height / 2) / zoom];
    if (!root.current?.querySelector(":focus-visible")) setOpen(false);
  };
  return (
    <span
      ref={root}
      className={`fg-bubble ${className ?? ""}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && blow(delay)}
      onPointerLeave={leave}
      onFocus={(e) => e.target.matches(":focus-visible") && blow(0)}
      onBlur={() => {
        clearTimeout(wait.current);
        setOpen(false);
      }}
    >
      <style href="fg-bubble" precedence="fidget">{css}</style>
      {cloneElement(children, { "aria-describedby": [children.props["aria-describedby"], id].filter(Boolean).join(" ") })}
      <span ref={pop} popover="manual" className="fg-bubble-tip" data-gone={!open || undefined}>
        <canvas ref={canvas} aria-hidden="true" />
        <span id={id} role="tooltip">{tip}</span>
      </span>
    </span>
  );
}

const FRAG = `
uniform float air,wob,age,hole;uniform vec2 prick;
void main(){
  float px=.8/S;vec2 c=R*.5,p=P-c;
  // Past full size it only swells by a few pixels, or a long tip would run off its own canvas.
  vec2 half_=(R*.5-39.)*clamp(air,.05,1.)+vec2(1.+wob,1.-wob)*max(air-1.,0.)*18.;
  // The skin shivers when it is blown and calms down.
  float calm=exp(-age*1.7);
  float shiver=(sin(p.x*.052+age*10.+p.y*.03)*1.3+sin(p.x*.031-age*13.-p.y*.05)*.9)*calm;
  float r=min(half_.y,half_.x);
  vec2 q=abs(p)-half_+r;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r+shiver;
  float in_=smoothstep(px,-px,d);
  // Its shadow is faint, because most of the light goes through.
  vec2 qs=abs(p-vec2(0.,5.))-half_+r;
  float under=.17*smoothstep(9.,-9.,length(max(qs,0.))+min(max(qs.x,qs.y),0.)-r)*(1.-in_);
  // Outside the film there is only that, until the drops fly.
  if(d>px&&hole<=0.){o=vec4(vec3(.10,.14,.20)*under,under);return;}
  float deep=clamp(-d/r,0.,1.);
  // Height of a pillow over the shape gives the angle the film is seen at.
  float slope=1.-sqrt(clamp(deep*(2.-deep),0.,1.));
  vec2 n=normalize(p/half_+1e-4)*slope;
  // Film runs down: thin at the top, thick below, with slow curls in it.
  float y=p.y/half_.y*.5+.5,t=age*.35;
  vec2 u=p*.016;
  float curl=fbm(u*vec2(1.,1.8)+vec2(fbm(u*1.6+t),fbm(u*1.4-t+4.))*1.7);
  float film=mix(120.,mix(820.,520.,1.-exp(-age*.7)),y)+curl*380.*mix(1.,.7,1.-calm)+slope*240.;
  vec3 s=sin(6.2831853*1.33*film/vec3(640.,540.,450.));
  vec3 col=s*s;
  // Clear in the middle, where you look straight through, and full of colour at the rim.
  float rim=smoothstep(.02,1.,slope);
  vec3 tint=mix(vec3(1.),mix(vec3(.80),col,.72)*vec3(1.06,.98,1.08),.13+.62*rim);
  vec3 rgb=mix(vec3(.965,.975,.985),vec3(1.),.4)*tint;
  // It curves away below, so the lower side is a little darker and the light gathers just inside it.
  rgb*=1.-.16*smoothstep(.35,1.,y)*(1.-rim*.4);
  rgb+=vec3(1.,.97,.92)*exp(-pow((deep-.30)/.16,2.))*smoothstep(.55,.95,y)*.20;
  // A window, bent along the upper edge, and the same window again, small and upside down, off the far side.
  float arc1=exp(-pow((deep-.34)/.085,2.))*smoothstep(-half_.x+r*.25,-half_.x+r*.75,p.x)*smoothstep(-half_.x+r*2.3,-half_.x+r*1.5,p.x)*step(p.y,0.);
  rgb=mix(rgb,vec3(1.),clamp(arc1*1.1,0.,1.));
  float arc2=exp(-pow((deep-.26)/.06,2.))*smoothstep(half_.x-r*1.7,half_.x-r*1.2,p.x)*smoothstep(half_.x-r*.3,half_.x-r*.7,p.x)*step(0.,p.y);
  rgb=mix(rgb,vec3(1.),arc2*.8);
  // The very edge is seen side on: a fine dark line with a bright one inside it.
  rgb*=1.-.34*smoothstep(1.3,.1,abs(d+.6));
  rgb+=vec3(.5)*smoothstep(1.2,.1,abs(d+2.2))*.45;
  float alpha=in_*mix(.80,.97,rim);
  // It bursts from the side you left by. The hole runs across the film in a tenth of a second and pushes a thick wet edge.
  vec2 from=clamp(prick,-half_*.96,half_*.96);
  float reach=length(half_)+length(from),ran=hole*3.4*reach;
  float gone=length(p-from)+(noise(p*.16+3.)-.5)*13.*step(.001,hole)-ran;
  float left=hole>0.?smoothstep(-1.,1.,gone):1.;
  float lipped=hole>0.?smoothstep(6.,1.,abs(gone-3.)):0.;
  rgb=mix(rgb,mix(vec3(1.),col*vec3(1.05,.95,1.1),.35),lipped*.85);
  rgb*=1.-.35*(hole>0.?smoothstep(1.6,.2,abs(gone-.8)):0.);
  alpha=mix(alpha,in_,lipped)*left;
  under*=left;
  o=vec4(clamp(rgb,0.,1.)*alpha+vec3(.10,.14,.20)*under,alpha+under);
  // The edge breaks up into drops, which fly on, slow down and fall.
  if(hole>0.)for(int i=0;i<34;i++){
    float k=float(i);vec2 h=vec2(hash(vec2(k,1.7)),hash(vec2(k,8.3)));
    vec2 at=(h*2.-1.)*half_*vec2(.97,.9);
    float start=length(at-from)/(3.4*reach),a=clamp((hole-start)/(1.-start),0.,1.);
    if(a<=0.||a>=1.)continue;
    vec2 way=normalize(at-from+vec2(.01,-.02)+(h.yx-.5)*30.);
    vec2 q2=p-at-way*(16.+22.*h.x)*(1.-exp(-a*3.2))-vec2(0.,20.*a*a);
    float size=(1.+2.*h.y*h.y)*(1.-.55*a),e=length(q2)-size;
    if(e>1.5)continue;
    vec3 hue=sin(vec3(5.,6.,7.2)*(1.+h.x*2.));
    // Clear beads: dark round the edge, bright where the window shows.
    vec3 bead=mix(vec3(.93,.96,1.),hue*hue,.30)*mix(1.,.55,smoothstep(-size*.6,0.,e));
    bead+=vec3(.7)*smoothstep(size*.55,0.,length(q2+size*.32));
    float b=smoothstep(px,-px,e)*(1.-a*a*a);
    o=vec4(mix(o.rgb,min(bead,1.),b),o.a+(1.-o.a)*b);
  }
}`;

const css = `
.fg-bubble{display:inline-block}
.fg-bubble-tip{position:fixed;inset:auto;box-sizing:border-box;width:max-content;max-width:min(300px,100vw);margin:0;padding:36px 48px;border:0;background:none;color:#14161f;font-size:15px;font-weight:560;line-height:1.3;text-align:center;text-wrap:balance;overflow:visible;pointer-events:none}
/* The pointer may rest on the film and on the way to it, but not on the empty corners of the box. */
.fg-bubble-tip::before{content:"";position:absolute;inset:15px 15px 0;border-radius:40px 40px 0 0;pointer-events:auto}
.fg-bubble-tip[data-below]::before{inset:0 15px 15px;border-radius:0 0 40px 40px}
.fg-bubble-tip[data-gone]::before{display:none}
.fg-bubble-tip canvas{position:absolute;inset:-24px;width:calc(100% + 48px);height:calc(100% + 48px)}
.fg-bubble-tip>span{position:relative;opacity:calc(var(--air,1) - var(--hole,0)*7);text-shadow:0 0 5px #fffc}
.fg-bubble-tip[data-flat]>span{padding:10px 16px;border-radius:99px;background:#fff}
`;
