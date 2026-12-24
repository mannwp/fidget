# Contributing

Bug fixes, new components and better words are all welcome.

You need Node 22.18 or newer, pnpm and Google Chrome.

```bash
pnpm install
pnpm dev      # http://localhost:4321
pnpm check    # types
pnpm test     # production build, then every behaviour check in Chrome
```

## Fixing something

Add a check that fails without your fix. Checks for one component go in `src/parts/<slug>/drive.mjs`, checks for the site in `scripts/test.mjs`.

## Adding a component

Follow [docs/new-component.md](docs/new-component.md). Everything goes into new files, so your branch will not clash with someone else's new component.

Before you spend a weekend on it, open an issue with one sentence: which ordinary control it replaces, and which material it behaves like. A component fits when the material makes the state of the control easier to see, and when nothing in `src/parts/` already does that job well.

## Sending it

Keep a pull request to one thing, and include a short screen recording if anything moves. By contributing you agree that your work is published under the [MIT licence](LICENSE). Only send code, pictures and fonts you have the right to share.

If you work with an AI agent, it will find its instructions in [AGENTS.md](AGENTS.md).
