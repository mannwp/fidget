"use client";
import { useEffect, useRef, useState } from "react";
import { calm, clamp, useLoop } from "@/lib/fidget";
import { shade, type Texture } from "@/lib/fidget-gl";

export interface CrystalButtonProps {
  /** What holding it does, such as "Hold to delete". */
  children: string;
  /** Shown once it has been confirmed. Default "Done". */
  done?: string;
  /** Called when the button has been held long enough. */
  onConfirm?: () => void;
  /** Seconds of holding needed. Default 1.5. */
  seconds?: number;
  /** Milliseconds until it can be used again. 0 keeps it confirmed. Default 2600. */
  reset?: number;
  disabled?: boolean;
  className?: string;
}

const [W, H] = [72, 20];

/** Hold to confirm, printed in the liquid crystal of a mood ring. It takes your warmth, spreads it, and slowly cools. */
export function CrystalButton({ children, done = "Done", onConfirm, seconds = 1.5, reset = 2600, disabled, className }: CrystalButtonProps) {
  const root = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heat = useRef({ now: new Float32Array(W * H), next: new Float32Array(W * H) });
  const tex = useRef<Texture>({ data: heat.current.now, width: W, height: H, version: 0 });
  const finger = useRef({ x: W / 2, y: H / 2, near: false, held: false });
  const time = useRef(0);
  const progress = useRef(0);
  const [sent, setSent] = useState(false);
  const live = useRef({ sent, onConfirm });
  useEffect(() => {
    live.current = { sent, onConfirm };
  });

  const wake = useLoop(
    root,
    (dt) => {
      const { now, next } = heat.current;
      const f = finger.current;
      time.current += dt;
      const holding = f.held && !live.current.sent;
      // Confirmed for good, its colours come to rest. Otherwise they would drift for ever.
      const still = calm() || !reset;
      progress.current = clamp(progress.current + (holding ? dt / seconds : -dt * 1.6), 0, 1);
      if (progress.current >= 1 && !live.current.sent) {
        live.current.sent = true;
        f.held = false;
        setSent(true);
        queueMicrotask(() => live.current.onConfirm?.());
      }
      const reach = holding ? 5 + progress.current * 62 : 4.5;
      const power = holding ? 0.62 + progress.current * 0.5 : f.near && !live.current.sent ? 0.4 : 0;
      let warm = 0;
      const spread = Math.min(0.24, dt * 26);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const c = now[i];
          const around = now[y ? i - W : i] + now[y < H - 1 ? i + W : i] + now[x ? i - 1 : i] + now[x < W - 1 ? i + 1 : i] - 4 * c;
          const d2 = ((x - f.x) * (x - f.x)) / (reach * reach) + ((y - f.y) * (y - f.y)) / Math.max(20, reach * reach * 0.25);
          const target = live.current.sent ? 0.6 + 0.13 * Math.sin(x * 0.07 - (still ? 0 : time.current) * 1.1 + y * 0.05) : power * Math.exp(-d2);
          let v = c + around * spread;
          if (target > v) v += (target - v) * clamp(dt * (holding || live.current.sent ? 5.5 : 7), 0, 1);
          else v -= v * dt * 0.95;
          next[i] = v;
          warm += v;
        }
      heat.current = { now: next, next: now };
      tex.current.data = next;
      tex.current.version++;
      if (live.current.sent && still) return progress.current > 0;
      return warm / (W * H) > 0.004 || f.near || holding;
    },
    () => {
      if (canvas.current) shade(canvas.current, FRAG, { time: time.current }, { heat: tex.current });
    },
  );
  useEffect(() => {
    if (!sent || !reset) return;
    const t = setTimeout(() => {
      progress.current = 0;
      setSent(false);
    }, reset);
    return () => clearTimeout(t);
  }, [sent, reset]);

  useEffect(() => {
    if (disabled) finger.current.held = finger.current.near = false;
  }, [disabled]);

  const hold = (held: boolean) => {
    finger.current.held = held && !disabled;
    wake();
  };
  const track = (e: React.PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    finger.current.x = ((e.clientX - b.left) / b.width) * W;
    finger.current.y = ((e.clientY - b.top) / b.height) * H;
    finger.current.near = !calm();
    // Dragging well away means a change of mind.
    if (finger.current.held && (e.clientX < b.left - 24 || e.clientX > b.right + 24 || e.clientY < b.top - 24 || e.clientY > b.bottom + 24)) finger.current.held = finger.current.near = false;
    wake();
  };
  return (
    <button
      ref={root}
      type="button"
      disabled={disabled}
      className={`fg-crys ${className ?? ""}`}
      onPointerMove={track}
      onPointerDown={(e) => {
        if (e.button) return;
        track(e);
        e.currentTarget.setPointerCapture(e.pointerId);
        hold(true);
      }}
      onPointerUp={() => hold(false)}
      onPointerCancel={() => hold(false)}
      onPointerLeave={() => {
        finger.current.near = false;
      }}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (e.repeat) return;
        Object.assign(finger.current, { x: W / 2, y: H / 2 });
        hold(true);
      }}
      onKeyUp={(e) => {
        // Firefox would send a click on top.
        if (e.key === " ") e.preventDefault();
        hold(false);
      }}
      onClick={(e) => {
        // Voice control and other helpers click without holding. The hold then runs by itself, and another click stops it.
        // A click while it says it is done must not start the next one.
        if (e.detail) return;
        Object.assign(finger.current, { x: W / 2, y: H / 2 });
        hold(!finger.current.held && !live.current.sent);
      }}
      onBlur={() => hold(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <style href="fg-crys" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <span data-sent={sent || undefined} data-done={done}>
        <b>{children}</b>
        <b role="status">{sent ? done : ""}</b>
      </span>
    </button>
  );
}

const FRAG = `
uniform sampler2D heat;uniform float time;
// Selective reflection of a cholesteric film: black, then red, gold, green, blue, violet, and black again.
vec3 crystal(float t){
  vec3 c=vec3(0.);
  c+=vec3(.86,.13,.05)*exp(-pow((t-.200)/.052,2.));
  c+=vec3(.98,.60,.10)*exp(-pow((t-.285)/.046,2.));
  c+=vec3(.18,.78,.28)*exp(-pow((t-.385)/.060,2.));
  c+=vec3(.05,.74,.74)*exp(-pow((t-.480)/.058,2.));
  c+=vec3(.08,.32,.95)*exp(-pow((t-.610)/.085,2.));
  c+=vec3(.30,.14,.80)*exp(-pow((t-.770)/.100,2.));
  return c;
}
void main(){
  vec2 p=P;float px=1./S,r=R.y*.5;
  float d=length(vec2(max(abs(p.x-R.x*.5)-(R.x*.5-r),0.),p.y-r))-r;
  float a=smoothstep(px*.6,-px*.6,d);
  float grain=fbm(p*.055+3.)-.5;
  float t=texture(heat,p/R).r;
  t+=grain*.085*smoothstep(.03,.25,t)+(noise(p*1.4)-.5)*.018*smoothstep(.03,.2,t);
  vec3 c=vec3(.052,.054,.060)+crystal(t)*.88;
  // Brushed satin of the film, and a soft window along the top.
  c*=.93+.10*noise(vec2(p.x*.35,p.y*3.));
  c+=vec3(1.)*smoothstep(r*.95,0.,p.y)*smoothstep(-1.,-5.,d)*.085;
  c+=vec3(1.)*smoothstep(1.4,0.,abs(d+1.1))*smoothstep(.75,0.,p.y/R.y)*.20;
  c*=1.-smoothstep(-5.,0.,d)*.35*smoothstep(.4,1.,p.y/R.y);
  c+=(hash(p*S)-.5)*.012;
  o=vec4(c,1.)*a;
}`;

const css = `
.fg-crys{appearance:none;position:relative;isolation:isolate;display:inline-grid;place-items:center;min-height:56px;min-width:212px;padding:10px 34px;border:0;border-radius:99px;background:#0d0e10;color:#fff;font-family:inherit;font-size:16px;font-weight:550;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;box-shadow:0 1px 1px #0000001f,0 8px 20px -8px #00000059;transition:scale .25s cubic-bezier(.2,.8,.2,1)}
.fg-crys:active{scale:.98}
.fg-crys canvas{position:absolute;z-index:-1;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none}
.fg-crys span{display:grid;place-items:center;text-shadow:0 0 8px #0008,0 1px 2px #0007}
.fg-crys span::after{content:attr(data-done);grid-area:1/1;visibility:hidden}
.fg-crys b{grid-area:1/1;font-weight:inherit;transition:opacity .3s,filter .3s,translate .3s}
.fg-crys b:last-child,.fg-crys [data-sent] b:first-child{opacity:0;filter:blur(5px)}
.fg-crys [data-sent] b:last-child{opacity:1;filter:none}
.fg-crys:focus-visible{outline:2px solid #14151a;outline-offset:4px}
.fg-crys:disabled{opacity:.4;pointer-events:none}
`;
