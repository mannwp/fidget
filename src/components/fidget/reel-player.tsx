"use client";
import { useEffect, useRef, useState } from "react";
import { calm, clamp, fit, useLoop } from "@/lib/fidget";

export interface ReelPlayerProps {
  /** Address of the sound file. */
  src: string;
  /** What is playing. Also names the controls. */
  title: string;
  /** A smaller line under the title, such as who made it. */
  detail?: string;
  /** Colour of the tape. Default a dark brown. */
  tape?: string;
  /** Called when it starts and when it stops. */
  onPlaying?: (playing: boolean) => void;
  /** Called when it reaches the end. */
  onEnded?: () => void;
  className?: string;
}

// The deck is drawn 400 wide and 190 high, then scaled to its box.
const [HUB, FULL, RIM, Y] = [25, 67, 74, 86];
const SPEED = 118; // pixels of tape a second
const across = (part: number) => Math.sqrt(HUB * HUB + (FULL * FULL - HUB * HUB) * clamp(part, 0, 1));

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const spoken = (s: number) => {
  const [m, r] = [Math.floor(s / 60), Math.floor(s % 60)];
  return `${m ? `${m} minute${m > 1 ? "s" : ""} ` : ""}${r} second${r === 1 ? "" : "s"}`;
};

/** An audio player with the tape on show. It winds from the left reel to the right one, so the reels are the progress bar. */
export function ReelPlayer({ src, title, detail, tape = "#4b342b", onPlaying, onEnded, className }: ReelPlayerProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const deck = useRef({ at: 0, left: 0.4, right: 0 });
  const turning = useRef(false);

  const wake = useLoop(
    root,
    (dt) => {
      const [d, el] = [deck.current, audio.current];
      if (!el) return false;
      if (calm()) {
        d.at = el.currentTime;
        return false;
      }
      const was = d.at;
      if (turning.current) d.at += dt * el.playbackRate;
      // The browser reports the time in steps, so lean towards it. After a jump this is what winds the tape.
      const off = el.currentTime - d.at;
      d.at += off * (1 - Math.exp(-dt * 6));
      const part = length ? d.at / length : 0;
      // A thin pack has to turn faster than a thick one to pass the same tape.
      const [a, b] = [((d.at - was) * SPEED) / across(1 - part), ((d.at - was) * SPEED) / across(part)];
      const slow = Math.min(1, (26 * dt) / Math.max(Math.abs(a), Math.abs(b), 1e-6));
      d.left -= a * slow;
      d.right -= b * slow;
      return turning.current || Math.abs(off) > 0.004;
    },
    () => {
      const f = fit(canvas.current);
      if (!f) return;
      const { g, w, h } = f;
      const d = deck.current;
      const part = length ? clamp(d.at / length, 0, 1) : 0;
      g.clearRect(0, 0, w, h);
      const ink = getComputedStyle(g.canvas).color;
      g.save();
      g.scale(w / 400, w / 400);
      const packs = [across(1 - part), across(part)];
      [104, 296].forEach((x, i) => wound(g, x, packs[i], tape));

      // The tape: off one pack at the side, round a guide, and up on to the other. It runs between the flanges.
      const [l, r] = [touch(104, packs[0], 26, -1), touch(296, packs[1], 374, 1)];
      g.strokeStyle = tape;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(l[0], l[1]);
      g.lineTo(26, 166);
      g.arcTo(27, 174, 36, 174, 8);
      g.lineTo(364, 174);
      g.arcTo(373, 174, 374, 166, 8);
      g.lineTo(r[0], r[1]);
      g.stroke();
      flange(g, 104, d.left, ink);
      flange(g, 296, d.right, ink);
      for (const x of [34, 366]) {
        g.fillStyle = ink;
        disc(g, x, 166, 7);
      }
      g.restore();
    },
  );

  // The file can load, or fail, before React is listening.
  const read = () => {
    const el = audio.current;
    if (!el) return;
    setFailed(!!el.error);
    setLength(Number.isFinite(el.duration) ? el.duration : 0);
    setNow(el.currentTime);
    wake();
  };
  useEffect(read, [src, wake]);
  const turn = (on: boolean) => () => {
    turning.current = on;
    wake();
  };
  const tell = (on: boolean) => {
    setPlaying(on);
    onPlaying?.(on);
  };
  const seek = (to: number) => {
    const t = clamp(to, 0, length);
    audio.current!.currentTime = t;
    setNow(t);
    wake();
  };

  return (
    <div ref={root} role="group" aria-label={title} className={`fg-reel ${className ?? ""}`}>
      <style href="fg-reel" precedence="fidget">{css}</style>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onLoadedMetadata={read}
        onDurationChange={read}
        onTimeUpdate={read}
        onError={read}
        onPlay={() => tell(true)}
        onPause={() => (turn(false)(), tell(false))}
        onPlaying={turn(true)}
        onWaiting={turn(false)}
        onSeeking={wake}
        // A new file stops the old one without a pause event.
        onEmptied={() => (turn(false)(), playing && tell(false))}
        onEnded={onEnded}
      />
      <canvas ref={canvas} aria-hidden="true" />
      <div className="fg-reel-row">
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          disabled={failed}
          // A file that cannot play reports its own error, and a quick pause is not one.
          onClick={() => (audio.current!.paused ? audio.current!.play().catch(() => {}) : audio.current!.pause())}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <path d={playing ? "M5 4h3.6v12H5zM11.4 4H15v12h-3.6z" : "M6 3.6v12.8L16.5 10z"} fill="currentColor" />
          </svg>
        </button>
        <div>
          <strong>{title}</strong>
          <span role={failed ? "status" : undefined}>{failed ? "This recording did not load" : detail}</span>
        </div>
        <time aria-hidden="true">{clock(now)}{length > 0 && ` / ${clock(length)}`}</time>
      </div>
      <input
        type="range"
        aria-label={`Position in ${title}`}
        min={0}
        max={length || 1}
        step="any"
        value={Math.min(now, length)}
        disabled={!length || failed}
        aria-valuetext={`${spoken(now)} of ${spoken(length)}`}
        style={{ "--fg-reel-at": `${length ? (now / length) * 100 : 0}%` } as React.CSSProperties}
        onChange={(e) => seek(+e.target.value)}
        onKeyDown={(e) => {
          const by = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
          if (!by) return;
          e.preventDefault();
          const back = e.key === "ArrowRight" || e.key === "ArrowLeft" ? getComputedStyle(e.currentTarget).direction === "rtl" : false;
          seek(audio.current!.currentTime + (back ? -by : by));
        }}
      />
    </div>
  );
}

function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

/** Where a straight tape from a guide at `gx` meets the outside of a pack. */
function touch(x: number, r: number, gx: number, side: number) {
  const [dx, dy] = [gx - x, 166 - Y];
  const a = Math.atan2(dy, dx) - side * Math.acos(clamp(r / Math.hypot(dx, dy), -1, 1));
  return [x + r * Math.cos(a), Y + r * Math.sin(a)];
}

/** The tape wound on a reel so far. */
function wound(g: CanvasRenderingContext2D, x: number, pack: number, tape: string) {
  g.save();
  g.translate(x, Y);
  g.fillStyle = tape;
  disc(g, 0, 0, pack);
  // Light on wound tape is a bow tie that stays put while the reel turns.
  const sheen = g.createConicGradient(-0.9, 0, 0);
  for (let i = 0; i <= 4; i++) sheen.addColorStop(i / 4, i % 2 ? "#ffffff00" : "#ffffff38");
  g.fillStyle = sheen;
  disc(g, 0, 0, pack);
  g.strokeStyle = "#0003";
  g.lineWidth = 0.6;
  for (let r = HUB + 5; r < pack - 1; r += 4) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  }
  g.restore();
}

/** A clear reel, so nothing hides how much tape is on it. Its holes and the keys in the hub show it turning. */
function flange(g: CanvasRenderingContext2D, x: number, angle: number, ink: string) {
  g.save();
  g.translate(x, Y);
  g.rotate(angle);
  g.fillStyle = g.strokeStyle = ink;
  g.beginPath();
  g.arc(0, 0, RIM, 0, 7);
  g.globalAlpha = 0.05;
  g.fill();
  g.globalAlpha = 0.42;
  g.lineWidth = 1.3;
  g.stroke();
  for (let i = 0; i < 3; i++) {
    g.rotate((2 * Math.PI) / 3);
    const at = (HUB + RIM) / 2 + 3;
    g.globalAlpha = 0.3;
    g.beginPath();
    g.arc(at, 0, 13, 0, 7);
    g.stroke();
    g.globalAlpha = 0.16;
    g.strokeStyle = "#fff";
    g.stroke();
    g.strokeStyle = ink;
  }
  g.globalAlpha = 1;
  g.fillStyle = "#fff";
  disc(g, 0, 0, HUB);
  g.fillStyle = "#17181b";
  for (let i = 0; i < 3; i++) {
    g.rotate((2 * Math.PI) / 3);
    g.fillRect(3, -2, HUB - 7, 4);
  }
  disc(g, 0, 0, 4.5);
  g.restore();
}

const css = `
.fg-reel{box-sizing:border-box;width:380px;max-width:100%}
.fg-reel canvas{display:block;width:100%;aspect-ratio:400/184}
.fg-reel-row{display:flex;align-items:center;gap:12px;margin-top:10px}
.fg-reel button{appearance:none;display:grid;place-items:center;flex:none;width:46px;height:46px;padding:0;border:0;border-radius:50%;background:#17181b;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .16s cubic-bezier(.23,1,.32,1)}
.fg-reel button:active{transform:scale(.95)}
.fg-reel button:disabled{opacity:.4;cursor:not-allowed}
.fg-reel :is(button,input):focus-visible{outline:2px solid #17181b;outline-offset:3px}
.fg-reel-row div{flex:1;min-width:0;line-height:1.3}
.fg-reel-row strong{display:block;overflow:hidden;font-size:16px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
.fg-reel-row span{display:block;font-size:14px;opacity:.72}
.fg-reel time{flex:none;font-size:14px;font-variant-numeric:tabular-nums}
.fg-reel input{appearance:none;display:block;width:100%;height:28px;margin:4px 0 0;border-radius:6px;background:none;cursor:pointer;touch-action:pan-y}
.fg-reel input:disabled{cursor:default;opacity:.5}
.fg-reel input::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:linear-gradient(#17181b,#17181b) 0/var(--fg-reel-at) 100% no-repeat #17181b2e}
.fg-reel input::-webkit-slider-thumb{appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:50%;background:#17181b}
.fg-reel input::-moz-range-track{height:4px;border-radius:4px;background:#17181b2e}
.fg-reel input::-moz-range-progress{height:4px;border-radius:4px;background:#17181b}
.fg-reel input::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#17181b}
[dir=rtl] .fg-reel input::-webkit-slider-runnable-track{background-position:100%}
@media (prefers-reduced-motion:reduce){.fg-reel button{transition:none}}
`;
