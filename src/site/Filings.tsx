import { useEffect, useRef } from "react";
import { calm, clamp, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

// The word is a set of magnets under the page. The dot of the i is a steel ball that also pulls, and it follows the pointer.
const FACE = `"Special Gothic Variable"`;
type Field = {
  n: number;
  /** x, y and the doubled angle (cos 2a, sin 2a) of every filing: where it belongs, and where it is. */
  home: Float32Array;
  live: Float32Array;
  /** Half length, half width and darkness. */
  look: Float32Array;
  rate: Float32Array;
  delay: Float32Array;
};

function build(w: number, h: number) {
  const q = 3; // the magnets are worked out on a coarse grid
  const [gw, gh] = [Math.ceil(w / q), Math.ceil(h / q)];
  const c = document.createElement("canvas");
  [c.width, c.height] = [gw, gh];
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = `650 100px ${FACE}`;
  const unit = g.measureText("Fidget");
  const wide = unit.actualBoundingBoxLeft + unit.actualBoundingBoxRight;
  const tall = unit.actualBoundingBoxAscent + unit.actualBoundingBoxDescent;
  const k = Math.min((w * (w < 700 ? 0.9 : 0.86)) / wide, (h * 0.84) / tall);
  const size = 100 * k;
  g.scale(1 / q, 1 / q);
  g.font = `650 ${size}px ${FACE}`;
  const x0 = (w - wide * k) / 2 + unit.actualBoundingBoxLeft * k;
  const y0 = (h - tall * k) / 2 + unit.actualBoundingBoxAscent * k;
  g.fillText("Fidget", x0, y0);

  // Find the dot of the i, take it out, and leave its place to the ball.
  const from = g.measureText("F").width;
  const cx = x0 + from + g.measureText("i").width / 2;
  const px = g.getImageData(0, 0, gw, gh).data;
  const on = (y: number) => px[(y * gw + Math.round(cx / q)) * 4 + 3] > 128;
  let top = 0;
  while (top < gh - 1 && !on(top)) top++;
  let end = top;
  while (end < gh - 1 && on(end)) end++;
  const r = ((end - top) * q) / 2;
  const mask = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const dot = y <= end + 1 && Math.abs(x * q - cx) < r * 1.5;
      mask[y * gw + x] = dot ? 0 : px[(y * gw + x) * 4 + 3] / 255;
    }

  const soft = (src: Float32Array, rad: number) => {
    let a = src;
    for (let pass = 0; pass < 3; pass++) for (const [step, line, lines, hop] of [[1, gw, gh, gw], [gw, gh, gw, 1]]) {
      const b = new Float32Array(a.length);
      for (let j = 0; j < lines; j++) {
        let sum = 0;
        for (let i = -rad; i < line; i++) {
          if (i + rad < line) sum += a[j * hop + (i + rad) * step];
          if (i - rad - 1 >= 0) sum -= a[j * hop + (i - rad - 1) * step];
          if (i >= 0) b[j * hop + i * step] = sum / (rad * 2 + 1);
        }
      }
      a = b;
    }
    return a;
  };
  const near = soft(mask, Math.max(1, Math.round(size / q / 95)));
  const far = soft(mask, Math.max(2, Math.round(size / q / 17)));

  const n = Math.round(clamp((w * h) / (w < 700 ? 13 : 24), 6000, 34000));
  const f: Field = { n, home: new Float32Array(n * 4), live: new Float32Array(n * 4), look: new Float32Array(n * 4), rate: new Float32Array(n), delay: new Float32Array(n) };
  const scale = clamp(size / 430, 0.4, 1.15);
  const bell = () => Math.random() + Math.random() + Math.random() - 1.5;
  for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
    const [x, y] = [Math.random() * w, Math.random() * h];
    const at = clamp(Math.floor(y / q), 1, gh - 2) * gw + clamp(Math.floor(x / q), 1, gw - 2);
    const inside = mask[at] > 0.5;
    const pull = far[at];
    const rim = near[at];
    if (Math.random() > (inside ? 0.9 : 0.01 + rim * 0.7 + pull * pull * 0.2)) continue;
    // Outside, a filing stands along the field, square to the edge. Inside it lies more or less as it fell.
    const dx = far[at + 1] - far[at - 1] + (near[at + 1] - near[at - 1]) * 0.35;
    const dy = far[at + gw] - far[at - gw] + (near[at + gw] - near[at - gw]) * 0.35;
    const messy = inside ? 0.85 : 0.24 + (1 - Math.min(1, pull * 5)) * 1.3;
    const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * messy * 1.5;
    const b = Math.random() * Math.PI;
    f.home.set([x, y, Math.cos(2 * a), Math.sin(2 * a)], i * 4);
    f.live.set([x + bell() * w * 0.2, y + bell() * h * 0.42, Math.cos(2 * b), Math.sin(2 * b)], i * 4);
    const long = (inside ? 3.6 + Math.random() * 5.6 : 2.6 + Math.random() * (3.4 + pull * 11)) * scale * 0.5;
    f.look.set([long, (0.42 + Math.random() * 0.24) * clamp(scale, 0.75, 1.1), inside ? 0.8 + Math.random() * 0.2 : clamp(0.3 + pull * 1.3 + Math.random() * 0.15, 0, 1)], i * 4);
    f.rate[i] = 3.2 + Math.random() * 5.5;
    f.delay[i] = 0.3 + (Math.hypot(x - cx, y - (y0 - size * 0.4)) / w) * 1.5 + Math.random() * 0.25;
    i++;
  }
  return { f, ball: { x: cx, y: (top * q + end * q) / 2, r: r * 1.12 }, size, scale };
}

/**
 * Draws straight into pixels. Tens of thousands of two pixel strokes are slow through canvas or
 * WebGL without a graphics card, and take a few milliseconds this way with or without one.
 */
function painter(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  const { width: W, height: H } = canvas;
  const cover = new Uint8Array(W * H);
  const image = g.createImageData(W, H);
  const out = new Uint32Array(image.data.buffer);
  const INK = 0x1a1615; // blue, green, red
  return (f: Field, ratio: number, scale: number, grow: number) => {
    cover.fill(0);
    const { live, look } = f;
    for (let j = 0, end = f.n * 4; j < end; j += 4) {
      // Half angle back from (cos 2a, sin 2a), without any trigonometry.
      const cos = Math.sqrt(Math.max(0, (1 + live[j + 2]) / 2));
      const sin = Math.sqrt(Math.max(0, (1 - live[j + 2]) / 2)) * (live[j + 3] < 0 ? -1 : 1);
      const half = look[j] * ratio * grow;
      const flat = cos > Math.abs(sin);
      const [x, y] = [live[j] * ratio, live[j + 1] * ratio];
      // Walk the longer axis and spread the width of the stroke over the other one.
      const [u, v] = flat ? [x, y] : [y, x];
      const lean = flat ? sin / cos : cos / (sin || 1e-6);
      const reach = half * (flat ? cos : Math.abs(sin)) + 0.5 * grow;
      const wide = (look[j + 1] * 2 * ratio) / (flat ? cos : Math.abs(sin)) / 2;
      const edge = Math.min(1, Math.min(live[j + 1], H / ratio - live[j + 1]) / 34, Math.min(live[j], W / ratio - live[j]) / 12);
      const dark = look[j + 2] * edge * 255;
      const [along, across, U, V] = flat ? [1, W, W, H] : [W, 1, H, W];
      if (dark <= 0) continue;
      for (let i = Math.max(0, Math.round(u - reach)), last = Math.min(U - 1, Math.round(u + reach)); i <= last; i++) {
        // The ends cover part of a pixel too. Whole pixels would blink on and off as a filing creeps along.
        const end = (Math.min(u + reach, i + 0.5) - Math.max(u - reach, i - 0.5)) * dark;
        if (end <= 0) continue;
        const c = v + (i - u) * lean;
        const [lo, hi] = [c - wide, c + wide];
        for (let k = Math.max(0, Math.floor(lo + 0.5)); k <= hi + 0.5 && k < V; k++) {
          const part = Math.min(hi, k + 0.5) - Math.max(lo, k - 0.5);
          if (part <= 0) continue;
          const at = i * along + k * across;
          const sum = cover[at] + part * end;
          cover[at] = sum > 255 ? 255 : sum;
        }
      }
    }
    // A faint shadow, down and to the right, is what lifts the filings off the paper.
    const off = Math.round(1.6 * ratio * scale) * W + Math.round(0.6 * ratio);
    for (let i = 0; i < out.length; i++) {
      const [a, shade] = [cover[i], i >= off ? cover[i - off] >> 3 : 0];
      out[i] = a | shade ? ((a > shade ? a : shade) << 24) | INK : 0;
    }
    g.putImageData(image, 0, 0);
  };
}

export default function Filings() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steel = useRef<HTMLCanvasElement>(null);
  const paint = useRef<ReturnType<typeof painter>>(null);
  const world = useRef<(ReturnType<typeof build> & { ratio: number }) | null>(null);
  const bx = useRef<Spring>({ x: 0, v: 0 });
  const by = useRef<Spring>({ x: 0, v: 0 });
  const goal = useRef<{ x: number; y: number } | null>(null);
  const clock = useRef({ t: 0, drawn: 0, met: false, busy: true, cost: 0, keep: Infinity });

  const step = (dt: number) => {
    const w = world.current;
    if (!w) return false;
    const k = clock.current;
    k.t += dt;
    let to = goal.current ?? w.ball;
    // Nobody at the pointer yet: the ball takes one stroll through the word on its own.
    const stroll = (k.t - 3) / 5;
    if (!k.met && !calm() && stroll > 0 && stroll < 1) {
      const W = root.current!.offsetWidth;
      const u = stroll * Math.PI;
      to = { x: w.ball.x + Math.sin(u) * (W * 0.9 - w.ball.x), y: w.ball.y + Math.sin(u * 2) * w.size * 0.36 + Math.sin(u) * w.size * 0.34 };
    }
    const a = spring(bx.current, to.x, 120, 17, dt, 0.05);
    const b = spring(by.current, to.y, 120, 17, dt, 0.05);
    return a || b || k.busy || (!k.met && !calm() && k.t < 8.2);
  };
  const draw = () => {
    const w = world.current;
    if (!w || !root.current) return;
    const { f, ball, size } = w;
    const { home, live, rate, delay } = f;
    const k = clock.current;
    const dt = clamp(k.t - k.drawn, 0, 0.05);
    k.drawn = k.t;
    const still = calm();
    const began = performance.now();
    // They are in random order, so a slow machine can draw fewer of them. A few leave each frame, or it would show.
    if (f.n > k.keep) f.n = Math.max(k.keep, Math.floor(f.n * 0.985));
    const [mx, my] = [bx.current.x, by.current.x];
    const R = size * 0.34;
    let most = 0;
    for (let i = 0, j = 0; i < f.n; i++, j += 4) {
      if (!still && k.t < delay[i]) {
        most = 9;
        continue;
      }
      let [tx, ty, tc, ts] = [home[j], home[j + 1], home[j + 2], home[j + 3]];
      const [dx, dy] = [mx - tx, my - ty];
      const d = Math.sqrt(dx * dx + dy * dy) + 0.01;
      if (d < R * 2.4) {
        const near = Math.exp(-(d * d) / (R * R));
        const [ux, uy] = [dx / d, dy / d];
        // Drawn in, but never closer than the surface of the ball.
        const gap = Math.max(ball.r * (1.02 + 0.5 * (rate[i] % 1)), d * (1 - near * 0.5));
        tx = mx - ux * gap;
        ty = my - uy * gap;
        const lay = Math.min(1, near * 1.5);
        tc += (ux * ux - uy * uy - tc) * lay;
        ts += (2 * ux * uy - ts) * lay;
      }
      const e = still ? 1 : 1 - Math.exp(-dt * rate[i]);
      const [ex, ey] = [tx - live[j], ty - live[j + 1]];
      live[j] += ex * e;
      live[j + 1] += ey * e;
      // Kept at length one, so that a filing swings round to a new angle and never snaps across.
      const [c, s] = [live[j + 2] + (tc - live[j + 2]) * e, live[j + 3] + (ts - live[j + 3]) * e];
      const m = Math.sqrt(c * c + s * s) || 1;
      live[j + 2] = c / m;
      live[j + 3] = s / m;
      most = Math.max(most, Math.abs(ex), Math.abs(ey));
    }
    k.busy = most > 0.15;
    paint.current?.(f, w.ratio, w.scale, still ? 1 : clamp(k.t / 0.5, 0, 1));
    // Its own work only: a page that is busy with something else is no reason to thin the word out.
    k.cost += (performance.now() - began - k.cost) * 0.1;
    if (k.t > 1 && k.cost > 12 && f.n <= k.keep) k.keep = Math.max(5000, Math.round(f.n * 0.8));
    if (steel.current) steel.current.style.transform = `translate(${mx - ball.r * 1.6}px,${my - ball.r * 1.6}px)`;
  };
  const wake = useLoop(root, step, draw);

  useEffect(() => {
    let live = true;
    let width = 0;
    const fit = () => {
      const [el, c] = [root.current, canvas.current];
      if (!live || !el || !c || el.offsetWidth === width) return;
      const first = !width;
      width = el.offsetWidth;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      [c.width, c.height] = [Math.round(width * ratio), Math.round(el.offsetHeight * ratio)];
      // A slow machine may be halfway through thinning them out. It goes on from there, and not all at once.
      // Any other has no limit, so a word that gets wider fills up.
      const most = Math.max(world.current?.f.n ?? 0, clock.current.keep);
      const w = (world.current = { ...build(width, el.offsetHeight), ratio });
      bx.current = { x: w.ball.x, v: 0 };
      by.current = { x: first && !calm() ? -w.ball.r * 2 : w.ball.y, v: 0 };
      if (!first) {
        // The page only changed width, so the word is simply there again.
        w.f.delay.fill(0);
        w.f.live.set(w.f.home);
      }
      paint.current = painter(c);
      w.f.n = Math.min(w.f.n, most);
      clock.current.busy = true;
      if (steel.current) {
        steel.current.style.width = steel.current.style.height = `${w.ball.r * 3.2}px`;
        shade(steel.current, BALL);
      }
      // Now and not in the next frame, or this one shows an empty canvas and the ball in the corner.
      draw();
      wake();
    };
    const ro = new ResizeObserver(fit);
    document.fonts.load(`650 100px ${FACE}`, "Fidget").then(() => root.current && ro.observe(root.current));
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [wake]);

  const follow = (e: React.PointerEvent) => {
    if (calm()) return;
    const b = root.current!.getBoundingClientRect();
    goal.current = { x: e.clientX - b.left, y: e.clientY - b.top };
    clock.current.met = true;
    wake();
  };
  const home = () => {
    goal.current = null;
    wake();
  };
  return (
    <div ref={root} className="filings" aria-hidden="true" onPointerDown={follow} onPointerMove={follow} onPointerLeave={home} onPointerCancel={home}>
      <canvas ref={canvas} />
      <canvas ref={steel} className="steel" />
    </div>
  );
}

const BALL = `
void main(){
  float r=R.x/3.2;vec2 q=(P-R*.5)/r;float px=1./S/r;float d=length(q);
  float z=sqrt(max(0.,1.-d*d));
  vec3 n=vec3(q.x,-q.y,z),v=reflect(vec3(0.,0.,-1.),n);
  // A bright room above, dark paper with iron on it below, and one tall window.
  vec3 sky=mix(vec3(.52,.55,.60),vec3(.98,.99,1.),smoothstep(-.05,.95,v.y));
  vec3 low=mix(vec3(.035,.038,.045),vec3(.66,.66,.665),smoothstep(.18,1.,-v.y));
  vec3 c=mix(low,sky,smoothstep(-.07,.09,v.y+v.x*.08+.06*noise(v.xy*vec2(9.,4.))));
  vec2 w=abs((v.xy-vec2(-.46,.60))*vec2(1.,.85));
  c+=smoothstep(.235,.20,max(w.x,w.y))*(.75-.55*step(w.x,.016)-.55*step(w.y,.016));
  c+=vec3(.7,.82,1.)*smoothstep(.16,.0,abs(v.x-.78))*smoothstep(-.5,.3,v.y)*.25;
  c*=mix(.55,1.,smoothstep(0.,.30,z));
  float a=smoothstep(1.+px*.7,1.-px*.7,d);
  float sh=exp(-pow(length((q-vec2(.10,.34))*vec2(1.,1.06)),4.)*.62)*.5;
  o=vec4(c*a,a+sh*(1.-a));
}`;
