"use client";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { clamp, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface LoupeZoomProps {
  /** Address of the picture. It should be larger than it is shown, or there is nothing more to see. */
  src: string;
  /** What the picture shows. */
  alt: string;
  /** Width divided by height. The picture is cropped to fit. Default 1.25. */
  ratio?: number;
  /** How many times larger things look in the middle of the glass. Default 2.5. */
  zoom?: number;
  /** Diameter of the glass in pixels. Default 170. */
  size?: number;
  className?: string;
}

const RIM = 24; // Room around the glass for its metal rim and shadow.

/** A picture with a loupe. The glass comes down on it, bends what is near the rim and splits it into colours. */
export function LoupeZoom({ src, alt, ratio = 1.25, zoom = 2.5, size = 170, className }: LoupeZoomProps) {
  const help = useId();
  // Set down by a click, a tap or Enter. Without that it follows the mouse and leaves with it.
  const [down, setDown] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useRef<Texture | null>(null);
  const near = useRef<Spring>({ x: 0, v: 0 });
  const goal = useRef({ x: 0.5, y: 0.5 });
  const spot = useRef<Spring[]>([{ x: 0.5, v: 0 }, { x: 0.5, v: 0 }]);
  const over = useRef(false);
  const finger = useRef(false);

  const wake = useLoop(
    root,
    (dt) => {
      const [x, y] = spot.current;
      if (near.current.x < 0.02) {
        // It comes down where it is wanted and does not slide in from the last place.
        x.x = goal.current.x;
        y.x = goal.current.y;
        x.v = y.v = 0;
      }
      let moving = spring(near.current, down || over.current ? 1 : 0, 170, 22, dt, 0.002);
      moving = spring(x, goal.current.x, 900, 55, dt, 0.0003) || moving;
      return spring(y, goal.current.y, 900, 55, dt, 0.0003) || moving;
    },
    () => {
      const [el, c, box] = [lens.current, canvas.current, root.current];
      if (!el || !c || !box) return;
      const n = clamp(near.current.x, 0, 1);
      const [w, h] = [box.offsetWidth, box.offsetHeight];
      const at = [spot.current[0].x * w, spot.current[1].x * h];
      const half = size / 2 + RIM;
      el.style.display = n > 0.004 ? "block" : "none";
      el.style.opacity = `${Math.min(1, n * 2.4)}`;
      el.style.transform = `translate(${at[0] - half}px,${at[1] - half}px)`;
      // Cut off at the edge of the page, or a phone could scroll sideways to the rest of it.
      // Inside a page with CSS zoom, the box and the page count in different pixels.
      const b = box.getBoundingClientRect();
      el.style.width = `${clamp((document.documentElement.clientWidth - b.left) / (b.width / w || 1) - at[0] + half, 0, half * 2)}px`;
      if (n <= 0.004) return;
      const img = map.current?.data as HTMLImageElement | undefined;
      const r = img ? img.naturalWidth / img.naturalHeight / ratio : 1;
      // Lifted off the paper a loupe magnifies less and its shadow is wider.
      const drawn = !!map.current && shade(c, FRAG, { at: [at[0], at[1]], sheet: [w, h], crop: [Math.min(1, 1 / r), Math.min(1, r)], zoom: 1 + (Math.max(1, zoom) - 1) * n, near: n, rad: size / 2 }, { photo: map.current });
      el.toggleAttribute("data-flat", !drawn);
      if (!drawn) {
        // Cropped the way the picture under it is.
        const { naturalWidth: nw, naturalHeight: nh } = box.querySelector("img")!;
        const k = Math.max(w / nw, h / nh) * zoom || 0;
        el.style.backgroundSize = `${nw * k}px ${nh * k}px`;
        el.style.backgroundPosition = `${half - at[0] * zoom - (nw * k - w * zoom) / 2}px ${half - at[1] * zoom - (nh * k - h * zoom) / 2}px`;
      }
    },
  );

  useEffect(() => {
    let live = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!live) return;
      map.current = { data: img, version: 0, mipmap: true };
      wake();
    };
    // From a server that does not share its pictures the glass still enlarges, without the optics.
    img.onerror = () => live && ((map.current = null), wake());
    img.src = src;
    return () => {
      live = false;
    };
  }, [src, wake]);

  const aim = (x: number, y: number) => {
    goal.current = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
    wake();
  };
  const follow = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    aim((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };
  return (
    <div ref={root} className={`fg-loupe ${className ?? ""}`} style={{ aspectRatio: ratio }}>
      <style href="fg-loupe" precedence="fidget">{css}</style>
      <img src={src} alt={alt} draggable={false} />
      <div ref={lens} className="fg-loupe-lens" aria-hidden="true" style={{ width: size + RIM * 2, height: size + RIM * 2, backgroundImage: `url("${src}")`, "--fg-loupe-r": `${size / 2 + RIM}px` } as CSSProperties}>
        <canvas ref={canvas} />
      </div>
      <button
        type="button"
        aria-label={`Magnify: ${alt}`}
        aria-pressed={down}
        aria-describedby={help}
        onClick={(e) => {
          // The keyboard sets no position, so the glass goes where it was last.
          if (e.detail) follow(e as unknown as React.PointerEvent);
          setDown(!down);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && down) {
            e.preventDefault();
            setDown(false);
          }
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!by || !down) return;
          e.preventDefault();
          const far = e.shiftKey ? 0.15 : 0.05;
          aim(goal.current.x + by[0] * far, goal.current.y + by[1] * far);
        }}
        onPointerDown={(e) => {
          finger.current = e.pointerType !== "mouse";
          if (finger.current && down) follow(e);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") {
            over.current = true;
            follow(e);
          } else if (down && e.isPrimary) follow(e);
        }}
        onPointerLeave={() => {
          over.current = false;
          wake();
        }}
      />
      <span id={help} hidden>Press Enter to set the glass down, arrow keys to move it, Escape to take it away.</span>
    </div>
  );
}

const FRAG = `
uniform sampler2D photo;uniform vec2 at,sheet,crop;uniform float zoom,near,rad;
vec3 look(vec2 p){vec2 uv=clamp(p/sheet,0.,1.);return texture(photo,(uv-.5)*crop+.5).rgb;}
void main(){
  float px=.75/S;vec2 q=P-R*.5;float r=length(q),u=r/rad;
  float glass=smoothstep(px,-px,r-rad+7.),body=smoothstep(px,-px,r-rad);
  // Shadow of the rim on the paper. Wide and faint while it is up, tight once it stands.
  float lift=1.-near;
  float far=length(q-vec2(0.,5.+lift*7.));
  float shadow=.42*smoothstep(rad+7.+lift*9.,rad-9.-lift*6.,far);
  // A strong lens bends more the further out you look, and blue more than red.
  float bend=1.+.34*pow(clamp(u,0.,1.),4.)*near;
  float split=.022*u*u*u*near;
  vec2 d=q/zoom*bend;
  vec3 c=vec3(look(at+d*(1.+split)).r,look(at+d).g,look(at+d*(1.-split)).b);
  // Past the edge of the picture there is only the page, so the glass is clear there.
  vec2 e=abs(at+d-sheet*.5)-sheet*.5;
  float print=smoothstep(.75,-.75,max(e.x,e.y)*zoom);
  float dim=.42*smoothstep(.72,1.,u);
  c*=1.-dim;
  // Window on the glass, top left, and its faint copy from the lower face.
  vec2 g=q/rad;
  float win=smoothstep(.92,.80,length(g))*smoothstep(.55,.95,length(g-vec2(.16,.20)))*smoothstep(.25,-.35,g.x+g.y*.9);
  float gleam=win*.07;
  float back=smoothstep(.90,.86,length(g))*smoothstep(.80,.88,length(g+vec2(.05,.06)))*smoothstep(-.1,.7,g.x+g.y);
  vec3 sheen=vec3(gleam)+back*vec3(.08,.10,.13);
  // Black enamel rim with one bright edge.
  float ring=(rad-r)/7.,a=atan(q.y,q.x);
  float hump=sin(clamp(ring,0.,1.)*3.14159);
  vec3 rim=vec3(.055,.058,.066)+vec3(.95,.97,1.)*pow(hump,3.)*(.52*exp(-pow(abs(a+2.2),2.)/.35)+.16*exp(-pow(abs(a-.9),2.)/.3));
  rim+=.10*smoothstep(.16,.0,abs(ring-.94));
  float solid=mix(1.,max(print,dim*.5),glass);
  c=mix(rim,c*print+sheen*max(print,.4),glass);
  float a_=max(solid*body,shadow*(1.-body));
  o=vec4(min(clamp(c,0.,1.)*body,vec3(a_)),a_);
}`;

const css = `
.fg-loupe{position:relative;width:440px;max-width:100%;isolation:isolate}
.fg-loupe img{display:block;width:100%;height:100%;border-radius:4px;object-fit:cover}
.fg-loupe-lens{position:absolute;top:0;left:0;display:none;pointer-events:none;background-repeat:no-repeat;overflow:clip;clip-path:circle(var(--fg-loupe-r) at var(--fg-loupe-r) var(--fg-loupe-r))}
.fg-loupe-lens:not([data-flat]){background-image:none!important}
.fg-loupe-lens[data-flat]{clip-path:circle(calc(var(--fg-loupe-r) - 24px) at var(--fg-loupe-r) var(--fg-loupe-r))}
.fg-loupe canvas{position:absolute;top:0;left:0;width:calc(var(--fg-loupe-r)*2);height:calc(var(--fg-loupe-r)*2)}
.fg-loupe button{appearance:none;position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;border-radius:4px;background:none;cursor:zoom-in;-webkit-tap-highlight-color:transparent}
/* Until the glass is down a finger scrolls the page as usual. */
.fg-loupe button[aria-pressed=true]{cursor:zoom-out;touch-action:none}
.fg-loupe button:focus-visible{outline:2px solid currentColor;outline-offset:4px}
@media (hover:hover){.fg-loupe button:hover{cursor:none}}
`;
