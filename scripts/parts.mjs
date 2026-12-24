// The folders in src/parts, for scripts. The site finds the same ones in src/data/catalog.ts.
import { existsSync, readdirSync } from "node:fs";
import { inOrder } from "../src/data/part.ts";

const home = new URL("../src/parts/", import.meta.url);
// Switching branches can leave an empty folder behind.
const slugs = readdirSync(home).filter((slug) => existsSync(new URL(`${slug}/part.ts`, home)));
const load = (slug, file) => import(new URL(`${slug}/${file}`, home));

export const catalog = inOrder(await Promise.all(slugs.map(async (slug) => ({ slug, ...(await load(slug, "part.ts")).default }))));
/** What each part's drive.mjs exports: `check` for the tests, `pose` for the share image, `scene` for film.mjs. */
export const drives = Object.fromEntries(await Promise.all(slugs.map(async (slug) => [slug, await load(slug, "drive.mjs")])));
