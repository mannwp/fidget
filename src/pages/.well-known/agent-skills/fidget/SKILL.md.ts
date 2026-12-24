import { skillText } from "@/data/guide";

export const GET = () => new Response(skillText, { headers: { "content-type": "text/markdown; charset=utf-8" } });
