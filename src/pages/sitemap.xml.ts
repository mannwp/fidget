import { pages } from "@/data/pages";
import { catalog, site } from "@/data/source";

const paths = ["/", ...catalog.map((p) => `/c/${p.slug}`), ...pages.map((p) => `/${p.slug}`)];
export const GET = () =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${site}${p}</loc></url>`).join("\n")}\n</urlset>\n`, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
