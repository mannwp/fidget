"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { calm, clamp, useLoop } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface FoggedSecretProps {
  /** Accessible name, such as "Recovery codes". */
  label: string;
  /** The secret, one string per line or cell. */
  lines: string[];
  /** Default 2. */
  columns?: number;
  /** Seconds until a wiped patch has fogged over again. Default 7. */
  fogs?: number;
  className?: string;
}

const CELL = 3;
type Run = { x: number; y: number; r: number; v: number; hold: number };

/** Smooth random rates, so the mist creeps back in patches and not all at once. */
function patchy(w: number, h: number) {
  const n = 7;
  const gw = Math.ceil(w / n) + 2;
  const knots = Float32Array.from({ length: gw * (Math.ceil(h / n) + 2) }, Math.random);
  return Float32Array.from({ length: w * h }, (_, i) => {
    const [x, y] = [(i % w) / n, Math.floor(i / w) / n];
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - ix, y - iy];
    const at = (a: number, b: number) => knots[(iy + b) * gw + ix + a];
    return 0.6 + 0.9 * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
  });
}

/** Secrets behind a steamed up window. Wipe a patch to read it and it slowly mists over again. */
export function FoggedSecret({ label, lines, columns = 2, fogs = 7, className }: FoggedSecretProps) {
  const [shown, setShown] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const scene = useRef<Texture | null>(null);
  const clear = useRef({ w: 0, h: 0, tex: null as Texture | null });
  const runs = useRef<Run[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const sweep = useRef(9);
  const pace = useRef(new Float32Array());
  const hurry = useRef(false);

  const wipe = (x0: number, y0: number, x1: number, y1: number, radius: number) => {
    const { w, h, tex } = clear.current;
    if (!tex) return;
    const data = tex.data as Float32Array;
    const [ax, ay, bx, by, r] = [x0 / CELL, y0 / CELL, x1 / CELL, y1 / CELL, radius / CELL];
    const len = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)); y < Math.min(h, Math.max(ay, by) + r + 1); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)); x < Math.min(w, Math.max(ax, bx) + r + 1); x++) {
        const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len, 0, 1);
        const d = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
        const v = clamp((r - d) / 1.6 + 0.5, 0, 1);
        if (v > data[y * w + x]) data[y * w + x] = v;
      }
    tex.version++;
  };

  const wake = useLoop(
    root,
    (dt) => {
      const { w, h, tex } = clear.current;
      if (!tex) return false;
      const data = tex.data as Float32Array;
      let moving = false;
      if (sweep.current < 1) {
        // One hand, one S-shaped wipe.
        const from = sweep.current;
        sweep.current = calm() ? 1 : Math.min(1, from + dt / 0.75);
        const W = w * CELL;
        const H = h * CELL;
        const rows = Math.max(2, Math.ceil(H / 62));
        const spot = (t: number) => {
          const at = Math.min(rows - 0.0001, t * rows);
          const row = Math.floor(at);
          const u = at - row;
          const s = u * u * (3 - 2 * u);
          return [(row % 2 ? 1.04 - s * 1.08 : s * 1.08 - 0.04) * W, ((row + 0.5 + (u - 0.5) * 0.5) / rows) * H];
        };
        for (let k = 0; k < (calm() ? 40 : 3); k++) {
          const n = calm() ? 40 : 3;
          const [a, b] = [spot(from + ((sweep.current - from) * k) / n), spot(from + ((sweep.current - from) * (k + 1)) / n)];
          wipe(a[0], a[1], b[0], b[1], H / rows / 1.35);
        }
        moving = true;
      }
      if (!shown) {
        const loss = hurry.current && calm() ? Infinity : dt / (hurry.current ? 1.4 : fogs);
        for (let i = 0; i < data.length; i++)
          if (data[i] > 0) {
            data[i] = Math.max(0, data[i] - loss * pace.current[i]);
            moving = true;
          }
        if (moving) tex.version++;
        else hurry.current = false;
      }
      runs.current = runs.current.filter((d) => {
        d.hold -= dt;
        if (d.hold < 0) {
          d.v += (d.r * 26 - d.v) * clamp(dt * 3, 0, 1);
          const y = d.y + d.v * dt;
          wipe(d.x, d.y, d.x, y, d.r * 0.85);
          d.y = y;
          d.r -= dt * 0.35;
          if (Math.random() < dt * 1.6) [d.hold, d.v] = [0.15 + Math.random() * 0.5, 0];
        }
        moving = true;
        return d.r > 1.1 && d.y < h * CELL + 8;
      });
      return moving;
    },
    () => {
      if (!canvas.current || !scene.current || !clear.current.tex) return;
      const drops = new Float32Array(32);
      runs.current.slice(0, 8).forEach((d, i) => drops.set([d.x, d.y, d.r, 1], i * 4));
      const drawn = shade(canvas.current, FRAG, { drops }, { scene: scene.current, mask: clear.current.tex });
      root.current!.toggleAttribute("data-flat", !drawn);
    },
  );

  useEffect(() => {
    const paint = () => {
      const [c, ul] = [canvas.current, list.current];
      if (!c || !ul || !c.offsetWidth) return;
      const [w, h] = [c.offsetWidth, c.offsetHeight];
      const s = Math.min(devicePixelRatio || 1, 2);
      const page = document.createElement("canvas");
      [page.width, page.height] = [w * s, h * s];
      const g = page.getContext("2d")!;
      g.scale(s, s);
      const dusk = g.createLinearGradient(0, 0, 0, h);
      dusk.addColorStop(0, "#28333c");
      dusk.addColorStop(1, "#10161b");
      g.fillStyle = dusk;
      g.fillRect(0, 0, w, h);
      const lamp = g.createRadialGradient(w * 0.86, h * 1.02, 0, w * 0.86, h * 1.02, w * 0.5);
      lamp.addColorStop(0, "#e2a05a55");
      lamp.addColorStop(1, "#e2a05a00");
      g.fillStyle = lamp;
      g.fillRect(0, 0, w, h);
      const type = getComputedStyle(ul);
      g.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
      g.fillStyle = "#f6f8f9";
      g.textBaseline = "middle";
      // One fillText per line on screen, so long secrets wrap in the picture where they wrap in the list.
      const box = c.getBoundingClientRect();
      const z = c.currentCSSZoom ?? 1;
      const range = document.createRange();
      for (const li of ul.children) {
        const text = li.firstChild as Text | null;
        if (!text) continue;
        let line = { from: 0, x: 0, y: -1e9 };
        for (let i = 0; i <= text.length; i++) {
          range.setStart(text, Math.min(i, text.length - 1));
          range.setEnd(text, Math.min(i + 1, text.length));
          const r = range.getBoundingClientRect();
          const y = (r.top - box.top) / z;
          if (i < text.length && y < line.y + 2) continue;
          if (i) g.fillText(text.data.slice(line.from, i), line.x, line.y);
          line = { from: i, x: (r.left - box.left) / z, y: y + r.height / z / 2 + 1 };
        }
      }
      scene.current = { data: page, version: 0, mipmap: true };
      const [cw, ch] = [Math.ceil(w / CELL), Math.ceil(h / CELL)];
      if (clear.current.w !== cw || clear.current.h !== ch) {
        pace.current = patchy(cw, ch);
        clear.current = { w: cw, h: ch, tex: { data: new Float32Array(cw * ch).fill(root.current!.dataset.shown ? 1 : 0), width: cw, height: ch, version: 0 } };
      }
      wake();
    };
    paint();
    document.fonts?.ready.then(paint);
    const ro = new ResizeObserver(paint);
    ro.observe(root.current!);
    addEventListener("resize", paint); // zoom changes the pixel ratio, not the box
    return () => {
      ro.disconnect();
      removeEventListener("resize", paint);
    };
  }, [lines, columns, wake]);

  const at = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    const z = root.current!.currentCSSZoom ?? 1;
    return { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z };
  };
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={`fg-fog ${className ?? ""}`}
      data-shown={shown || undefined}
      onPointerMove={(e) => {
        if (!e.isPrimary) return;
        const p = at(e);
        const from = last.current ?? p;
        wipe(from.x, from.y, p.x, p.y, 17);
        if (!calm() && runs.current.length < 7 && Math.hypot(p.x - from.x, p.y - from.y) > 3 && Math.random() < 0.09)
          runs.current.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y + 16, r: 2.1 + Math.random() * 1.6, v: 0, hold: 0.25 + Math.random() * 0.8 });
        last.current = p;
        wake();
      }}
      onPointerLeave={() => (last.current = null)}
    >
      <style href="fg-fog" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <ul ref={list} aria-hidden={!shown} style={{ "--columns": columns } as CSSProperties}>
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
      <button
        type="button"
        aria-pressed={shown}
        aria-label={`Show ${label}`}
        onClick={() => {
          sweep.current = shown ? 1 : 0;
          hurry.current = shown;
          setShown(!shown);
        }}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M2 10s3-5.2 8-5.2S18 10 18 10s-3 5.2-8 5.2S2 10 2 10Z" />
          <circle cx="10" cy="10" r="2.3" />
          <path className="fg-fog-off" d="M4 16.5 16 3.5" />
        </svg>
      </button>
    </div>
  );
}

const FRAG = `
uniform sampler2D scene,mask;uniform vec4 drops[8];
// Fine condensation: one bead per cell at two scales, brighter below because each bead is a tiny inverted lens.
vec3 beads(vec2 p,float size,float amount){
  vec2 g=floor(p/size),f=fract(p/size)-.5;
  float r=hash(g+size);vec2 c=(vec2(hash(g+7.1),hash(g+3.7))-.5)*.55;
  float rad=mix(.10,.42,r*r)*step(1.-amount,hash(g+11.));
  vec2 d=(f-c)/max(rad,.001);float l=dot(d,d);
  return l<1.&&rad>0.?vec3(d*(1.-l*.3),1.-l):vec3(0.);
}
void main(){
  vec2 p=P,uv=p/R;
  float edge=(noise(p*.22)-.5)*.30+(noise(p*.7)-.5)*.12;
  float m=texture(mask,uv).r;
  float fog=1.-smoothstep(.28,.62,m+edge*step(.02,m)*step(m,.98));
  vec3 n=fog>0.?(beads(p,2.6,.75)*.55+beads(p+vec2(1.7,4.1),6.5,.34))*fog:vec3(0.);
  // A few beads survive along the wet edge of a wipe.
  float rim=smoothstep(.02,.30,m)*smoothstep(.98,.60,m);
  if(rim>0.)n+=beads(p+vec2(3.1,.7),4.6,.5)*rim;
  vec3 c=textureLod(scene,uv-n.xy*n.z*vec2(.030,.055),fog*4.6+.0).rgb;
  if(fog>0.)c=mix(c,textureLod(scene,uv,5.4).rgb*.62+vec3(.300,.335,.360)*(.86+.22*(.5*noise(p*.02)+.25*noise(p*.04+3.)+.125*noise(p*.08+7.)+.047))*(1.-uv.y*.28),fog*.80);
  c+=n.z*(n.y*.5+.18)*vec3(.62,.70,.76)*.42;
  if(n.z>0.)c+=pow(max(0.,dot(normalize(vec3(-n.xy,.8)),normalize(vec3(.5,.75,.6)))),24.)*n.z*.35;
  for(int i=0;i<8;i++){vec4 d=drops[i];if(d.w<.5)continue;
    vec2 q=(p-d.xy)/vec2(d.z,d.z*1.25);float l=dot(q,q);
    if(l<1.){vec3 r=textureLod(scene,uv-q*.09,1.5).rgb;c=mix(r*1.25+vec3(.05),vec3(.9,.95,1.),smoothstep(.25,.0,length(q-vec2(-.3,-.4)))*.8)+q.y*.12*vec3(.7,.8,.9);c*=1.-smoothstep(.6,1.,l)*.35;}}
  c+=(hash(p*S)-.5)*.012;
  o=vec4(c,1.);
}`;

const css = `
.fg-fog{position:relative;isolation:isolate;width:400px;max-width:100%;border-radius:18px;overflow:hidden;background:#1a2329;box-shadow:0 0 0 1px #0000001a,0 18px 40px -18px #0b141a80;touch-action:pan-y;cursor:default}
.fg-fog canvas{position:absolute;inset:0;z-index:-1;width:100%;height:100%}
.fg-fog ul{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:13px 20px;margin:0;padding:30px 64px 30px 30px;list-style:none;font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:16px;font-weight:500;line-height:1.5;color:#0000;user-select:none;-webkit-user-select:none}
.fg-fog[data-shown] ul{user-select:text;-webkit-user-select:text}
.fg-fog[data-flat][data-shown] ul{color:#f6f8f9}
.fg-fog li{overflow-wrap:anywhere}
.fg-fog li::selection{background:#ffffff40}
.fg-fog button{appearance:none;position:absolute;top:12px;right:12px;width:40px;height:40px;padding:10px;border:0;border-radius:12px;background:#0d141999;color:#f3f6f7;cursor:pointer;transition:background .2s,scale .16s}
.fg-fog button:active{scale:.94}
.fg-fog svg{display:block;width:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.fg-fog .fg-fog-off{stroke-dasharray:18;transition:stroke-dashoffset .3s cubic-bezier(.3,.7,.3,1)}
.fg-fog[data-shown] .fg-fog-off{stroke-dashoffset:18}
.fg-fog button:focus-visible{outline:2px solid #fff;outline-offset:-4px}
@media (hover:hover){.fg-fog button:hover{background:#0d1419d9}}
@media (max-width:420px){.fg-fog ul{padding:26px 56px 26px 20px;font-size:14px;gap:12px}}
`;
