# Fidget

Animated React components that behave like real materials: mercury, ferrofluid, frost, wet ink.

![The word Fidget drawn in iron filings, pulled around by a steel ball](public/og/index.png)

Underneath, each one is an ordinary control: a toggle, a slider, a date range picker, a progress bar. They work by keyboard and with screen readers, follow the reduced motion setting, and stop drawing when nothing moves. They need React 19 and nothing else.

## Use one

<!-- TODO: once the site is live, put its address here and show the install command: npx shadcn@latest add https://<domain>/r/mercury-switch.json -->

Run the site (below), open a component and copy its install command. It works with the shadcn CLI and needs no Tailwind. Or copy the files by hand:

1. `src/components/fidget/<name>.tsx` to `components/fidget/` in your project
2. `src/lib/fidget.ts` to `lib/`, and `src/lib/fidget-gl.ts` too if the component imports it

```tsx
import { MercurySwitch } from "@/components/fidget/mercury-switch";

<MercurySwitch label="Quiet hours" defaultChecked onChange={(on) => save(on)} />;
```

The code is yours after that. Change what you like.

## Run the site

You need Node 22.18 or newer, pnpm, and Google Chrome for the tests.

```bash
pnpm install
pnpm dev             # http://localhost:4321
pnpm check           # types
pnpm test            # production build, then every behaviour check
pnpm og [name...]    # redraw share images and thumbnails (dev server running)
```

## Where things are

- `src/components/fidget/` the components, one file each
- `src/lib/` springs, the drawing loop, canvas sizing, sound, and the shared WebGL context
- `src/parts/<name>/` everything else about a component: its catalogue entry, demo and check
- `src/data/` what the pages, `llms.txt`, the registry and the sitemap are made from
- `src/site/` the landing page's own code

## Publish it

```bash
SITE_URL=https://your-domain.example pnpm build   # static site in dist/
```

`SITE_URL` goes into every link and install command. On Vercel the production address is used if you leave it out. Elsewhere a build with `CI` set stops without it.

`dist/` runs anywhere that serves `/about` from `about.html` and unknown addresses from `404.html`. Two files are set up for Vercel: `vercel.json` (headers) and `middleware.ts`, which gives agents a page as markdown when they ask for `Accept: text/markdown`. Without it they can still add `.md` to any address.

Before the first launch, fill in the TODOs in `src/data/details.ts`. The build lists what is missing, and empty ones stay off the site. If you add analytics or anything else from another company, change the Privacy page in `src/data/pages.ts` to match.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Agents start at [AGENTS.md](AGENTS.md).

## Licence and credits

[MIT](LICENSE). The typeface is Special Gothic, under the SIL Open Font License. `public/demo/tetons.webp` is by Ansel Adams for the US National Park Service, 1942. `earth-day.webp` and `earth-night.webp` are from NASA Earth Observatory. All three are in the public domain.
