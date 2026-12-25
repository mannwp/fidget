import { $, wait, type Look } from "@/site/moves";

const more = " If nobody answers, try the flower shop next door. Ines is there until six.";
export default (async (t, live) => {
  const area = $<HTMLTextAreaElement>(t, "textarea");
  const was = area.value;
  const write = (text: string) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area, text);
    area.dispatchEvent(new Event("input", { bubbles: true }));
  };
  for (let i = 3; i <= more.length + 2 && live(); i += 3) {
    write(was + more.slice(0, i));
    await wait(60);
  }
  await wait(1900);
  if (live()) write(was);
}) satisfies Look;
