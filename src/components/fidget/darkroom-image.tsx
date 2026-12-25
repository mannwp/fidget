"use client";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { calm, useLoop } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface DarkroomImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "width" | "height"> {
  /** Image address. Needs CORS headers if it is on another domain. */
  src: string;
  /** Describes the picture. */
  alt: string;
  /** Natural width, to hold the space while it loads. */
  width: number;
  /** Natural height. */
  height: number;
  /** Seconds in the developer. Default 4.5. */
  seconds?: number;
  /** Called when the lights come on. */
  onDeveloped?: () => void;
}

/** An image that arrives the way a print does: blank paper in a tray, shadows first, under a red safelight. */
export function DarkroomImage({ src, alt, width, height, seconds = 4.5, onDeveloped, className, style, ...rest }: DarkroomImageProps) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const map = useRef<Texture | null>(null);
  const time = useRef({ bath: 0, dev: 0 });
  const [state, setState] = useState<"bath" | "done">("bath");

  const wake = useLoop(
    root,
    (dt) => {
      const t = time.current;
      if (state === "done") return false;
      t.bath += dt;
      if (map.current) t.dev += dt / seconds;
      if (t.dev >= 1) {
        setState("done");
        onDeveloped?.();
        return false;
      }
      return true;
    },
    () => {
      if (canvas.current && state === "bath") shade(canvas.current, FRAG, { t: time.current.dev, bath: time.current.bath, shape: img.current?.naturalWidth ? img.current.naturalWidth / img.current.naturalHeight : 1 }, { photo: map.current ?? BLANK });
    },
  );
  useEffect(() => {
    const el = img.current!;
    let live = true;
    time.current = { bath: 0, dev: 0 };
    map.current = null;
    setState("bath");
    const ready = () => {
      if (!live) return;
      if (!el.naturalWidth) return setState("done");
      map.current = { data: el, version: 0 };
      if (calm()) time.current.dev = 1;
      wake();
    };
    el.decode().then(ready, ready);
    wake();
    return () => {
      live = false;
    };
  }, [src, wake]);

  return (
    <span ref={root} className={`fg-dark ${className ?? ""}`} style={{ aspectRatio: `${width}/${height}`, maxWidth: width, ...style }} data-state={state}>
      <style href="fg-dark" precedence="fidget">{css}</style>
      <img {...rest} ref={img} src={src} alt={alt} width={width} height={height} crossOrigin="anonymous" />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  );
}

const BLANK: Texture = { data: new Float32Array([1]), width: 1, height: 1, version: 0 };

const FRAG = `
uniform sampler2D photo;uniform float t,bath,shape;
float ripple(vec2 p){return fbm(p*.011+vec2(bath*.16,-bath*.10))+.5*noise(p*.026-vec2(bath*.32,bath*.21));}
void main(){
  vec2 p=P,uv=p/R;
  // The tray is being rocked: refraction and a slow band of light on the surface, calming as the print finishes.
  float live=1.-smoothstep(.72,.97,t);
  vec2 g=vec2(0.);
  if(live>0.){float h=ripple(p);g=vec2(dFdx(h),-dFdy(h))*S;} // up is down in P
  vec2 q=clamp(uv+g*vec2(R.y/R.x,1.)*.42*live,0.,1.);
  float box=R.x/R.y;q=(q-.5)*vec2(min(1.,box/shape),min(1.,shape/box))+.5; // object-fit: cover
  vec3 full=t>0.?texture(photo,q).rgb:vec3(1.);
  float lum=dot(full,vec3(.299,.587,.114));
  // Dense areas come up first. Agitation makes some patches run ahead.
  float patchy=(fbm(p*.008+4.)-.5)*.34+(noise(p*.05)-.5)*.05;
  float clock=t/.80*1.55+patchy;
  float up=smoothstep(0.,1.,(clock-lum*.62-.06)/.62);
  vec3 paper=vec3(.955,.945,.925);
  vec3 c=mix(paper,full,up);
  c+=(hash(p*S+floor(bath*18.))-.5)*.05*(1.-up)*step(.01,t);
  // Safelight, then the room light.
  float lit=smoothstep(.80,1.,t);
  float l=dot(c,vec3(.34,.5,.16));
  float fall=1.05-.55*length((uv-vec2(.5,.32))*vec2(1.,.9));
  vec3 red=vec3(.93,.105,.045)*pow(l,1.15)*fall+vec3(.030,.0,.0);
  float shine=smoothstep(.013,.055,g.y+g.x*.6);
  red+=vec3(1.,.30,.20)*shine*.22*live;
  c=mix(red,c,lit);
  o=vec4(c,1.);
}`;

const css = `
.fg-dark{position:relative;display:block;width:100%;overflow:hidden;background:#3a0a06;color:#f3dcd4;border-radius:3px}
.fg-dark img,.fg-dark canvas{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
.fg-dark canvas{transition:opacity .5s}
@media (scripting:enabled) and (prefers-reduced-motion:no-preference){.fg-dark[data-state=bath] img{visibility:hidden}}
.fg-dark[data-state=done] canvas{opacity:0}
@media (prefers-reduced-motion:reduce){.fg-dark canvas{display:none}}
@media (scripting:none){.fg-dark canvas{display:none}}
`;
