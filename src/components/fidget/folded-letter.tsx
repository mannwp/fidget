"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { calm, clamp, spring, useLoop, type Spring } from "@/lib/fidget";

export interface FoldedLetterProps {
  /** Whether it is on show. */
  open: boolean;
  /** Called when the person asks to close it: Escape, the cross, or a press outside. */
  onClose: () => void;
  /** The heading, which also names the dialog. */
  title: ReactNode;
  /** The letter and its buttons. Any height: a long one scrolls. */
  children: ReactNode;
  /** What the cross says to screen readers. Default "Close". */
  closeLabel?: string;
  className?: string;
}

/** A dialog on a sheet of paper folded in three. It opens along its creases and folds up again when you are done. */
export function FoldedLetter({ open, onClose, title, children, closeLabel = "Close", className }: FoldedLetterProps) {
  const id = useId();
  const [, again] = useState(0);
  const box = useRef<HTMLDialogElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const cast = useRef<HTMLDivElement>(null);
  const folds = useRef<HTMLDivElement>(null);
  const top = useRef<Spring>({ x: 0, v: 0 });
  const bottom = useRef<Spring>({ x: 0, v: 0 });
  const goal = useRef(0);
  const pressed = useRef(false);

  useLoop(
    box,
    (dt) => {
      const to = goal.current;
      // The flap on top opens first and is folded back last.
      const a = spring(bottom.current, to || top.current.x < 0.55 ? to : bottom.current.x, 180, 22, dt, 0.003);
      const b = spring(top.current, !to || bottom.current.x > 0.35 ? to : top.current.x, 180, 22, dt, 0.003);
      return a || b || top.current.x !== to || bottom.current.x !== to;
    },
    () => {
      if (!folds.current?.firstChild) return;
      if (top.current.x === goal.current && bottom.current.x === goal.current) settle();
      else paint();
    },
  );

  const paint = () => {
    const panels = [...folds.current!.children] as HTMLElement[];
    // Folded flat they would share one plane, so the outer flap stops a little short.
    const angle = [(1 - top.current.x) * 178, 0, (1 - bottom.current.x) * 175].map((d) => (d * Math.PI) / 180);
    panels.forEach((p, i) => {
      const [sin, cos] = [Math.sin(angle[i]), Math.cos(angle[i])];
      const way = i === 0 ? 1 : -1;
      if (i !== 1) p.style.transform = `rotateX(${-way * angle[i]}rad)`;
      // Light comes from above and in front, so a flap darkens as it turns down and brightens as it turns up.
      [1, -1].forEach((face, k) => {
        const lit = face * (0.87 * cos - way * 0.5 * sin);
        const dark = i === 1 ? 0.2 * Math.max(Math.sin(angle[0]), Math.sin(angle[2]) * 0.6) : (0.87 - lit) * 0.42;
        const shade = p.children[k].lastElementChild as HTMLElement;
        shade.style.background = dark > 0 ? "#2a2015" : "#fff";
        shade.style.opacity = clamp(Math.abs(dark), 0, 0.5).toFixed(3);
      });
    });
    const third = 33.33;
    cast.current!.style.inset = `${third * (1 - Math.max(0, Math.cos(angle[0])))}% 0 ${third * (1 - Math.max(0, Math.cos(angle[2])))}%`;
    stack.current!.style.opacity = clamp(bottom.current.x * 7, 0, 1).toFixed(3);
    stack.current!.style.translate = `0 ${((1 - bottom.current.x) * 12).toFixed(2)}px`;
  };

  /** The sheet cannot bend, so while it moves three copies of it stand in, each showing a third. */
  const cut = () => {
    const real = sheet.current!;
    const h = real.offsetHeight;
    const make = (name: string, into: HTMLElement) => {
      const el = document.createElement("div");
      el.className = `fg-letter-${name}`;
      into.append(el);
      return el;
    };
    folds.current!.replaceChildren();
    [0, 1, 2].forEach((i) => {
      const [y, end] = [Math.round((h * i) / 3), Math.round((h * (i + 1)) / 3)];
      const panel = make("panel", folds.current!);
      panel.style.cssText = `top:${y}px;height:${end - y}px;transform-origin:50% ${i ? 0 : 100}%`;
      const [front, back] = [make("face", panel), make("face", panel)];
      const copy = real.cloneNode(true) as HTMLElement;
      copy.style.cssText = `position:absolute;top:${-y}px;height:${h}px;width:100%`;
      const [was, now] = [real, copy].map((el) => [...el.querySelectorAll<HTMLElement>("*")]);
      now.forEach((el, k) => {
        // Names and ids have to stay with the originals: a copied radio button would switch its twin off.
        for (const a of ["id", "name", "autofocus"]) el.removeAttribute(a);
        const old = was[k];
        if (old instanceof HTMLInputElement && old.type !== "file") Object.assign(el, { value: old.value, checked: old.checked });
        else if (old instanceof HTMLTextAreaElement || old instanceof HTMLSelectElement) (el as HTMLTextAreaElement).value = old.value;
        else if (old instanceof HTMLCanvasElement && old.width && old.height) (el as HTMLCanvasElement).getContext("2d")?.drawImage(old, 0, 0);
      });
      front.append(copy);
      copy.scrollTop = real.scrollTop;
      make("shade", front);
      make("shade", back);
    });
    box.current!.dataset.moving = "";
  };
  /** Puts the real sheet back, or closes the dialog, which returns the focus to where it was. */
  const settle = () => {
    if (!goal.current) box.current!.close();
    delete box.current!.dataset.moving;
    folds.current!.replaceChildren();
    for (const el of [stack.current!, cast.current!]) el.removeAttribute("style");
  };

  useEffect(() => {
    const d = box.current!;
    if (d.open === open && goal.current === +open) return;
    goal.current = +open;
    if (open && !d.open) {
      d.showModal();
      top.current = { x: 0, v: 0 };
      bottom.current = { x: 0, v: 0 };
    }
    d.toggleAttribute("data-out", !open);
    if (calm()) settle();
    else if (d.open) {
      if (!folds.current!.firstChild) cut();
      paint();
    }
  });

  // Taken off the page while it is open, it still returns the focus.
  useLayoutEffect(() => {
    const d = box.current!;
    return () => d.close();
  }, []);

  return (
    <dialog
      ref={box}
      className={`fg-letter ${className ?? ""}`}
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        // While it folds up it has been asked already.
        if (open) onClose();
      }}
      onClose={(e) => {
        // The browser can close it on its own, such as on a second Escape. The page still decides. This also comes late, when it may be open again.
        if (e.target !== e.currentTarget || !open || e.currentTarget.open) return;
        goal.current = 0;
        onClose();
        again((n) => n + 1);
      }}
      onPointerDown={(e) => (pressed.current = e.target === e.currentTarget)}
      onClick={(e) => open && e.target === e.currentTarget && pressed.current && onClose()}
    >
      <style href="fg-letter" precedence="fidget">{css}</style>
      <div ref={stack} className="fg-letter-stack">
        <div ref={cast} className="fg-letter-cast" />
        {/* While it folds up, a second click must not run a button again. */}
        <div ref={sheet} className="fg-letter-sheet" inert={!open}>
          <h2 id={id} className="fg-letter-title">{title}</h2>
          {children}
          <button type="button" className="fg-letter-close" aria-label={closeLabel} onClick={onClose}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="m3.5 3.5 9 9m0-9-9 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div ref={folds} className="fg-letter-folds" aria-hidden="true" inert />
      </div>
    </dialog>
  );
}

const css = `
.fg-letter{width:440px;max-width:calc(100vw - 32px);max-height:none;margin:auto;padding:0;border:0;overflow:visible;background:none;color:#17181b}
.fg-letter::backdrop{background:#1214187a;transition:opacity .28s ease}
.fg-letter[data-out]::backdrop{opacity:0}
@starting-style{.fg-letter[open]::backdrop{opacity:0}}
.fg-letter-stack{position:relative}
.fg-letter-cast{position:absolute;inset:0;border-radius:2px;box-shadow:0 1px 2px #0000002e,0 26px 54px -14px #00000075}
/* The creases stay in the paper: each third has settled at a slightly different angle to the light. */
.fg-letter-sheet{position:relative;max-height:calc(100dvh - 48px);padding:34px 32px 30px;overflow:auto;overscroll-behavior:contain;border-radius:2px;background:linear-gradient(#fff0 29%,#17181b12 33.2%,#fff 33.4%,#fff0 38%),linear-gradient(#fff0 61%,#17181b14 66.5%,#fff 66.7%,#fff0 72%),linear-gradient(#fff,#f7f7f7 33.3%,#fff 33.4%,#fafafa 66.6%,#f6f6f6 66.7%,#fbfbfb);font-size:16px;line-height:1.55}
.fg-letter-title{margin:0 40px 12px 0;font-size:25px;font-weight:600;line-height:1.2;letter-spacing:-.02em;text-wrap:balance}
.fg-letter-close{appearance:none;position:absolute;top:18px;right:18px;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:inherit;opacity:.6;cursor:pointer;-webkit-tap-highlight-color:transparent}
@media (hover:hover){.fg-letter-close:hover{opacity:1;background:#17181b10}}
.fg-letter-close:focus-visible{opacity:1;outline:2px solid;outline-offset:-3px}
.fg-letter-folds{position:absolute;inset:0;perspective:1500px;transform-style:preserve-3d;pointer-events:none}
.fg-letter-folds:empty{display:none}
.fg-letter[data-moving] .fg-letter-stack>.fg-letter-sheet{opacity:0}
.fg-letter-panel{position:absolute;left:0;right:0;transform-style:preserve-3d}
.fg-letter-face{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden}
/* You see the blank side of a flap that is folded over. */
.fg-letter-face+.fg-letter-face{background:#f1f1f1;transform:rotateX(180deg)}
.fg-letter-face .fg-letter-sheet{max-height:none}
.fg-letter-shade{position:absolute;inset:0;opacity:0}
@media (prefers-reduced-motion:reduce){.fg-letter::backdrop{transition:none}}
@media (forced-colors:active){.fg-letter-sheet{border:1px solid}}
`;
