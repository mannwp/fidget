import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { missing } from "./src/data/details.ts";

// Set SITE_URL when building for production: it feeds canonicals, the sitemap, llms.txt and every
// `shadcn add` command. On Vercel the project's own address is used if it is not set.
const own = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL ?? (own ? `https://${own}` : "http://localhost:4321");
if (process.argv.includes("build")) {
  if (!process.env.SITE_URL && site.includes("localhost")) {
    const why = "SITE_URL is not set, so every link and install command in this build points at localhost.";
    if (process.env.CI) throw new Error(why);
    console.warn(`\n  ${why}`);
  }
  if (missing.length) console.warn(`\n  Not filled in yet in src/data/details.ts: ${missing.join(", ")}.\n`);
}

export default defineConfig({
  site,
  trailingSlash: "never",
  build: { format: "file" },
  devToolbar: { enabled: false },
  integrations: [react()],
});
