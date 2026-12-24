import { catalog, markdownOf } from "@/data/source";

export const GET = () =>
  new Response(catalog.map(markdownOf).join("\n\n---\n\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
