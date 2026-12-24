import { guide } from "@/data/guide";

export const GET = () => new Response(guide, { headers: { "content-type": "text/plain; charset=utf-8" } });
