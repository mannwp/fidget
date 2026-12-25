import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

let less: MediaQueryList | undefined;
/** True when the person has asked their OS for less motion. */
export const calm = () =>
  // Every spring asks at every step, so the query is made once. It keeps itself up to date.
  typeof matchMedia !== "undefined" && (less ??= matchMedia("(prefers-reduced-motion: reduce)")).matches;

export type Spring = { x: number; v: number };

/**
 * Advance a damped spring towards `to`. Returns true while it is still moving.
 * Under reduced motion it lands immediately, so every part built on it does too.
 */
export function spring(s: Spring, to: number, stiffness: number, damping: number, dt: number, eps = 0.002) {
  // Not a number never settles, and would stay one for good.
  if (calm() || Number.isNaN(s.x) || (Math.abs(to - s.x) < eps && Math.abs(s.v) < eps * 10)) {
    s.x = to;
    s.v = 0;
    return false;
  }
  s.v += ((to - s.x) * stiffness - s.v * damping) * dt;
  s.x += s.v * dt;
  return true;
}

/**
 * Matches a canvas to its box and hands back a context that draws in CSS pixels. `fresh` is true when that
 * emptied the canvas. Returns null while there is nothing to draw on. Sharp up to twice the CSS size.
 */
export function fit(canvas: HTMLCanvasElement | null) {
  // Drawn off the graphics card: thousands of thin strokes a frame can stall or crash a weak driver.
  const g = canvas?.getContext("2d", { willReadFrequently: true });
  if (!canvas || !g || !canvas.offsetWidth || !canvas.offsetHeight) return null;
  const [w, h, s] = [canvas.offsetWidth, canvas.offsetHeight, Math.min(devicePixelRatio || 1, 2)];
  const [pw, ph] = [Math.round(w * s), Math.round(h * s)];
  const fresh = canvas.width !== pw || canvas.height !== ph;
  if (fresh) [canvas.width, canvas.height] = [pw, ph];
  g.setTransform(s, 0, 0, s, 0, 0);
  return { g, w, h, fresh };
}

/**
 * A physics loop that sleeps. `step` runs at a fixed small dt and returns true while anything is moving;
 * `draw` runs once per frame. The loop stops as soon as `step` returns false, or when `ref` leaves the
 * viewport. It starts again by itself after a render or a resize. Call the returned `wake` for anything
 * else, such as a pointer that only changes a ref.
 */
export function useLoop(ref: RefObject<Element | null>, step: (dt: number) => boolean, draw: () => void) {
  const fns = useRef({ step, draw });
  const raf = useRef(0);
  const seen = useRef(true);

  const wake = useCallback(() => {
    if (raf.current || !seen.current) return;
    let last = performance.now();
    const frame = (now: number) => {
      let left = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      let moving = left === 0;
      while (left > 1e-6) {
        const dt = Math.min(left, 1 / 120);
        moving = fns.current.step(dt);
        if (!moving) break;
        left -= dt;
      }
      fns.current.draw();
      raf.current = moving && seen.current ? requestAnimationFrame(frame) : 0;
    };
    raf.current = requestAnimationFrame(frame);
  }, []);

  useEffect(() => {
    fns.current = { step, draw };
    wake();
  });

  useEffect(() => {
    const io = new IntersectionObserver((seenAt) => {
      // A busy page delivers several at once, oldest first.
      seen.current = seenAt.at(-1)!.isIntersecting;
      if (seen.current) wake();
    });
    const root = ref.current;
    const ro = new ResizeObserver(wake);
    if (root) {
      io.observe(root);
      ro.observe(root);
    }
    // Zooming can change the pixel ratio and leave the box as it was.
    addEventListener("resize", wake);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", wake);
    // The browser wipes canvases when its graphics process restarts, so draw them again.
    root?.addEventListener("contextrestored", wake, true);
    return () => {
      io.disconnect();
      ro.disconnect();
      removeEventListener("resize", wake);
      motion.removeEventListener("change", wake);
      root?.removeEventListener("contextrestored", wake, true);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [ref, wake]);

  return wake;
}

/**
 * Controlled or uncontrolled value, the way native inputs do it. The setter also takes a function of the
 * value on screen, so timers and listeners can keep an old setter and still be right.
 */
export function useValue<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [own, setOwn] = useState(initial);
  const now = value === undefined ? own : value;
  const live = useRef({ now, onChange });
  useLayoutEffect(() => {
    live.current = { now, onChange };
  });
  const set = (to: T | ((was: T) => T)) => {
    const v = to instanceof Function ? to(live.current.now) : to;
    if (value === undefined) setOwn(() => v);
    if (v !== live.current.now) live.current.onChange?.(v);
  };
  return [now, set] as const;
}

/** Runs `reset` when the form around `ref` is reset, which React does not pass on to state. */
export function useReset(ref: RefObject<Element | null>, reset: () => void) {
  useEffect(() => {
    const form = ref.current?.closest("form");
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  });
}

let audio: AudioContext | undefined;
/** One short synthesised note. Silent unless the person has just interacted with the page. */
export function tone(freq: number, seconds = 0.12, type: OscillatorType = "sine", gain = 0.06, delay = 0) {
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  audio ??= new AudioContext();
  const at = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0, at);
  amp.gain.linearRampToValueAtTime(gain, at + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(at);
  osc.stop(at + seconds);
}
