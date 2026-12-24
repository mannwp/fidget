import { site } from "@/data/source";

export const GET = () => new Response(`User-agent: *\nAllow: /\nDisallow: /stage/\n\nSitemap: ${site}/sitemap.xml\n`);
