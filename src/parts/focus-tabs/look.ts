import { wait, type Look } from "@/site/moves";

export default (async (t, live) => {
  const tabs = t.querySelectorAll<HTMLElement>("[role=tab]");
  tabs[2].click();
  await wait(1700);
  if (live()) tabs[1].click();
}) satisfies Look;
