# Drawing and motion

Most of these rules come from a fault that got past the tests.

## The loop

- `useLoop(ref, step, draw)` stops when `step` returns false, and wakes by itself after a render, a resize and on becoming visible. Call `wake` only when a ref changes, such as a pointer position.
- Move things with `spring`, or by `1 - Math.exp(-dt * rate)`. Both give the same motion at 60 and 144 Hz and land at once under reduced motion or when `calm()`.
- `step` returns true only while something is still moving by an amount someone could see. A test for exact equality never sleeps.
- Pointer handlers write to refs, not state. State for each move renders the whole part at pointer speed.

## Turning elements

- Give an element that rotates no `box-shadow`, no `border-radius` with `overflow:hidden`, and no `clip-path` at rest. Firefox makes the mask and the blur again for every frame, and nine such strips fell to 3 frames a second on a sharp screen. Paint shadows and round corners as gradients. The tests run in Chrome and do not notice.
- Every blurred `text-shadow` is a blur of its own, in every frame it changes. Four words with fourteen each took 50ms. Use about six, each blurred as far as the gap to the one before. Shadows without blur cost next to nothing.
- Firefox works out a simple SVG filter again in every frame, even when only something near it moves. `letterpress-field` has a step in its filter that makes Firefox keep the picture.

## Canvas

- Size 2D canvases with `fit` and shader canvases with `shade`. They handle pixel ratio, zoom and hidden boxes.
- Setting a canvas size empties it. Draw in the same task, or one blank frame flashes.
- Place an element before you show it. Something positioned by the first `draw` sits in the corner for a frame.
- Thin strokes need soft ends as well as soft sides, or they blink while they creep.
- Keep a frame under about 1,500 strokes. Draw what is settled once into a second canvas and copy it. Whole-frame redraws have crashed graphics drivers.
- When a slow machine needs less detail, take it away over many frames.

## Shaders

- `shade` runs every part in one shared context, because browsers allow only a few. The result is copied out, with premultiplied alpha.
- The shared canvas is resized to each part before it draws. Browsers copy the whole canvas, however little of it is asked for, so one left large makes every small part slow.
- On a machine that falls behind, or has no graphics card, `shade` draws moving frames with fewer pixels and the resting one in full. Take `S` as the real scale of the drawing, not `devicePixelRatio`.
- Return early where the answer is known, such as outside the shape. Without a graphics card every pixel is paid for.
- Detail finer than about 4 pixels has to be averaged over the pixel. Turn or scale it inside the shader: a CSS transform on the finished canvas makes it shimmer.
- Square with `x*x`. `pow` with a negative base, and `smoothstep` with its edges reversed, are undefined and differ between drivers.

## Pointer and touch

- Handle `pointercancel` like letting go. Phones send it whenever a scroll takes over.
- Follow one `pointerId` at a time.
- Put hover effects inside `@media (hover:hover)`, and give draggable parts a `touch-action` that still lets the page scroll.
