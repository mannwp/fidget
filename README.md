# Fidget

Animated React components that behave like real materials (mercury, ferrofluid, frost, wet ink), plus the site that documents them.

- `src/components/fidget/` one file per component, no dependencies
- `src/lib/fidget.ts` the shared springs, loop, canvas sizing and sound
- `src/lib/fidget-gl.ts` one shared WebGL context for the parts drawn with shaders
- `src/site/Filings.tsx` the word on the landing page
- `src/demos/` the example shown on each page
- `src/data/details.ts` licence, contact, maker and host (still to fill in)
- `src/data/pages.ts` About, Privacy and Contact
- `src/data/catalog.ts` names, roles and copy. Pages, `llms.txt`, the registry and the sitemap are generated from it, and props are read from the component source

```bash
pnpm install
pnpm dev      # http://localhost:4321
pnpm test     # production build, then behaviour checks in Chrome
node scripts/test.mjs finder   # only the checks with that in their name
pnpm og       # redraw the share images and thumbnails (dev server must be running)
SITE_URL=https://your-domain.example pnpm build   # static site in dist/
```

`SITE_URL` goes into canonical links, the sitemap, `llms.txt` and every install command. Without it they point at localhost.

## Before launch

1. Fill in the TODOs in `src/data/details.ts`: licence, contact, maker and host. Anything left empty stays off the site, and the build lists what is missing. Filling in a contact turns on the Contact page.
2. Add a `LICENSE` file with the text of the licence you choose.
3. Build with `SITE_URL` set to the real domain. On Vercel the production address is used if you leave it out. Elsewhere a build with `CI` set stops without it.
4. If you add analytics or anything else from another company, change the Privacy page in `src/data/pages.ts`.

## Hosting

`dist/` is a static site and runs anywhere that serves `/about` from `about.html` and unknown addresses from `404.html`. Two extra files are set up for Vercel:

- `vercel.json` clean addresses, security and cache headers
- `middleware.ts` answers `Accept: text/markdown` with a page's markdown twin at the same address, and gives agents a markdown 404. It uses only web standards, so another host can call it from its own edge function. Without it, agents can still add `.md` to any address

## Adding a component

1. Write `src/components/fidget/<slug>.tsx`. Put a one-line `/** */` note on each prop.
2. Add `src/demos/<slug>.tsx` and an entry in `src/data/catalog.ts`. `type` puts it under a filter on the landing page and `also` holds extra search words. Rows arrange themselves, and tiles past the first 24 wait behind "Show more" (`PAGE` in `src/site/find.ts`).
3. Add a check to `scripts/test.mjs`. It fails if a component has no check, demo or catalogue entry.
4. Optional: a pose for the share image in `scripts/og.mjs`, a scene in `scripts/scenes.mjs`, and a first move on the landing page in `src/site/first-look.ts`.
5. Run `pnpm og` and `pnpm test`.

`useLoop` redraws after every render and resize, so a component only calls `wake` when a ref changes. Size 2D canvases with `fit` and shader canvases with `shade`, never by hand.

## Working on the look

`node scripts/film.mjs <slug>` plays a part through its scene in `scripts/scenes.mjs` and saves a contact sheet to `.shots/` (dev server must be running).

## Pictures

`public/demo/tetons.webp` is by Ansel Adams for the US National Park Service, 1942. `earth-day.webp` and `earth-night.webp` are from NASA Earth Observatory. All are in the public domain.
