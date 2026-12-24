// TODO before launch: fill these in. Whatever is empty stays off the site, and the build lists what is missing.

/** TODO: the licence people may use the code under, and a link to its text. Shown in the footer, on every component page and in the files for agents. */
export const licence = { name: "", url: "" };

/** TODO: where people can reach you. Either one is enough. Turns on the Contact page and its links. */
export const contact = { email: "", issues: "" };

/** TODO: who makes Fidget. Set type to "Person" if that is you and not a company. Shown on the About page. */
export const maker = { type: "Organization", name: "", url: "" };

/** TODO: the company that hosts the site and how long it keeps its logs, as one sentence. Shown on the Privacy page. */
export const hosting = "";

export const reachable = !!(contact.email || contact.issues);
export const missing = [!licence.name && "licence", !reachable && "contact", !maker.name && "maker", !hosting && "hosting"].filter(Boolean);
