import { finder, PAGE } from "./find";

// Search, type and view for the sheet of components. The state lives in the address, so any view can be shared.
const form = document.querySelector<HTMLFormElement>("#finder")!;
const search = form.elements.namedItem("q") as HTMLInputElement;
const tiles = [...document.querySelectorAll<HTMLElement>(".tile")];
const rows = [...document.querySelectorAll<HTMLElement>("#list tbody tr")];
const $ = (id: string) => document.getElementById(id)!;
let room: number = history.state?.room ?? PAGE;

const { find, meant } = finder(tiles.map((el) => ({ el, slug: el.dataset.slug!, type: el.dataset.type!, name: el.dataset.name!, also: el.dataset.also!, about: el.dataset.about! })));

function apply() {
  const data = new FormData(form);
  const [q, type, view] = ["q", "type", "view"].map((k) => String(data.get(k) ?? "").trim());
  const hits = find(q, type);
  const list = view === "list";
  const open = new Set(hits.slice(0, room).map((p) => p.el));
  const fresh = tiles.filter((t) => t.hidden && open.has(t));
  for (const t of tiles) {
    t.hidden = !open.has(t);
    // Exactly three share one row. Other counts fill their rows by themselves.
    t.style.setProperty("--span", hits.length === 3 ? "4" : t.dataset.span!);
  }
  const slugs = new Set(hits.map((p) => p.slug));
  for (const r of rows) r.hidden = !slugs.has(r.dataset.slug!);
  $("sheet").hidden = list || !hits.length;
  $("list").hidden = !list || !hits.length;
  $("none").hidden = !!hits.length;
  const left = hits.length - open.size;
  $("more").hidden = list || left <= 0;
  $("more").querySelector("b")!.textContent = `Show ${Math.min(PAGE, left)} more`;
  $("more").querySelector("span")!.textContent = `${open.size} of ${hits.length}`;
  const said = q || type ? `${hits.length} of ${tiles.length}` : "";
  if ($("count").textContent !== said) $("count").textContent = said;

  const to = new URLSearchParams(Object.entries({ q, type, view }).filter(([, v]) => v));
  $("wipe").hidden = !q;
  $("none").querySelector("q")!.textContent = q;
  if (!hits.length) {
    // The way out most likely to help: the same words in every type, or the word they meant to write.
    const others = type ? find(q).length : 0;
    const word = others ? "" : meant(q);
    const hint = $("hint");
    hint.hidden = !others && !word;
    hint.textContent = others ? `Show ${others} in other types` : `Search for “${word}”`;
    hint.dataset.q = word || q;
    $("all").classList.toggle("quiet", !hint.hidden);
  }
  form.dispatchEvent(new Event("moved"));
  // On a phone the types scroll sideways, so keep the chosen one in sight.
  const chip = form.querySelector<HTMLElement>("[name=type]:checked")!.parentElement!;
  chip.closest("fieldset")!.scrollLeft = chip.offsetLeft - (innerWidth - chip.offsetWidth) / 2;
  history.replaceState({ ...history.state, room }, "", `${location.pathname}${to.size ? `?${to}` : ""}${location.hash}`);
  return list ? [] : fresh;
}

// Typing and arrow keys should feel instant, so only a pointer gets the fade.
let pointer = false;
addEventListener("pointerdown", () => (pointer = true), true);
addEventListener("keydown", () => (pointer = false), true);
/** Tiles that were not there a moment ago fade in. */
function arrive(fresh: HTMLElement[]) {
  if (!pointer) return;
  for (const t of fresh)
    if (t.getBoundingClientRect().top < innerHeight) t.querySelectorAll(".stage,.tag").forEach((el) => el.animate({ opacity: [0, 1] }, { duration: 180, easing: "ease-out" }));
}

const start = new URLSearchParams(location.search);
for (const [k, v] of start) {
  const field = form.elements.namedItem(k);
  if (field instanceof HTMLInputElement || (field instanceof RadioNodeList && [...field].some((r) => (r as HTMLInputElement).value === v))) (field as HTMLInputElement).value = v;
}
const fresh = history.state?.room === undefined;
apply();
// The page has just changed height, so a link straight to a result has to be followed again.
if (fresh && location.hash === "#parts") {
  const land = () => $("parts").scrollIntoView();
  land();
  if (document.readyState !== "complete") addEventListener("load", land, { once: true });
}

form.addEventListener("input", () => {
  room = PAGE;
  arrive(apply());
  // Results start at the top of the sheet, wherever the reader had got to.
  if (form.getBoundingClientRect().top <= 0) $("parts").scrollIntoView();
});
form.addEventListener("submit", (e) => e.preventDefault());
$("wipe").addEventListener("click", () => {
  search.value = "";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  search.focus();
});
$("none").addEventListener("click", (e) => {
  const q = (e.target as Element).closest<HTMLElement>("[data-q]")?.dataset.q;
  if (!q) return;
  form.querySelector<HTMLInputElement>("[name=type][value='']")!.checked = true;
  search.value = q;
  search.dispatchEvent(new Event("input", { bubbles: true }));
});
form.addEventListener("reset", () => setTimeout(() => (apply(), search.focus())));
$("more").querySelector("button")!.addEventListener("click", () => {
  const next = tiles.filter((t) => !t.hidden).length;
  room += PAGE;
  arrive(apply());
  // Carry on from the first new one, for people on a keyboard.
  tiles.filter((t) => !t.hidden)[next]?.querySelector("a")?.focus({ preventScroll: true });
});
addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest("input,textarea,select,[contenteditable]")) return;
  e.preventDefault();
  search.focus();
  search.select();
});
