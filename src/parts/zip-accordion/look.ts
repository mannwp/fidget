import { $, wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  const row = (n: number) => $(t, `.fg-zip-row:nth-of-type(${n}) button`);
  row(1).click();
  await wait(900);
  if (live()) row(2).click();
}) satisfies Look;
