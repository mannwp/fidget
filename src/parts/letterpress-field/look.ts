import { $, put, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  const box = $<HTMLInputElement>(t, "input");
  put(box, "");
  for (const c of "Ines & Theo") {
    if (!live()) return;
    put(box, box.value + c);
    await wait(120);
  }
}) satisfies Look;
