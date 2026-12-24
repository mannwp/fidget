import { catalog } from "./catalog";
import { contact, hosting, licence, maker, reachable } from "./details";

export interface Page {
  slug: string;
  title: string;
  description: string;
  sections: { title?: string; text: string[]; links?: { label: string; href: string }[] }[];
}

const some = <T,>(when: unknown, it: T) => (when ? [it] : []);

/** The plain pages. Each is published as a page and as markdown. */
export const pages: Page[] = [
  {
    slug: "about",
    title: "About Fidget",
    description: "What Fidget is, how its animated React components are built and tested, and where the photographs and typeface come from.",
    sections: [
      {
        text: [
          `Fidget is a set of ${catalog.length} React components. Each one does an ordinary job, such as a toggle, a slider or a date range picker, and moves like a real material: mercury, ferrofluid, frost, wet ink.`,
          "They are meant to be the one or two memorable parts of a screen, not the whole form. Every component page says when to use it and when to leave it alone.",
        ],
      },
      {
        title: "How they are built",
        text: [
          "You copy the source into your project, so there is no package to keep up to date and nothing to remove if you change your mind. Each component is one file, plus one or two small files they share. They need React 19 and nothing else.",
          "Underneath, each one is a native control or follows the standard keyboard pattern for its role. With reduced motion turned on, changes land without the animation. Nothing runs while a component is idle or off screen.",
        ],
      },
      {
        title: "Credits",
        text: [
          "The photograph of the Tetons and the Snake River is by Ansel Adams for the US National Park Service, 1942. The pictures of Europe by day and by night are from NASA Earth Observatory. All three are in the public domain.",
          "The typeface is Special Gothic, under the SIL Open Font License.",
        ],
      },
      ...some(maker.name, { title: "Who makes it", text: [`Fidget is made by ${maker.name}.`], links: some(maker.url, { label: maker.name, href: maker.url }) }),
      ...some(licence.name, { title: "Licence", text: [`The components are available under the ${licence.name} licence.`], links: some(licence.url, { label: "Read the licence", href: licence.url }) }),
    ],
  },
  {
    slug: "privacy",
    title: "Privacy",
    description: "Fidget sets no cookies, runs no analytics and loads nothing from other companies. What the site and its components do with data.",
    sections: [
      { text: ["This site has no accounts and no forms that send anything. It sets no cookies, runs no analytics and loads nothing from other companies: the fonts, pictures and scripts all come from the same address as the page."] },
      {
        title: "What stays in your browser",
        text: [
          "Search and filters run on the page. What you type is kept in the page address, so that you can share or reload a view, and goes no further unless you do that.",
          "The copy buttons write to your clipboard when you press them. The site never reads your clipboard.",
        ],
      },
      { title: "What the host sees", text: ["Like any website, this one is served by a host that receives your IP address and the pages you ask for.", ...some(hosting, hosting)] },
      {
        title: "The components in your project",
        text: ["Once installed, the components are your own code. They send nothing anywhere. Darkroom Image and Lenticular Compare load the pictures you give them, from wherever you put them."],
      },
    ],
  },
  ...some(reachable, {
    slug: "contact",
    title: "Contact",
    description: "How to report a problem with a Fidget component, suggest a new one, or ask a question.",
    sections: [
      {
        text: ["Found something broken, or have an idea for a component? Please get in touch."],
        links: [...some(contact.issues, { label: "Report a problem", href: contact.issues }), ...some(contact.email, { label: contact.email, href: `mailto:${contact.email}` })],
      },
      {
        title: "When something is broken",
        text: [
          "Please say which component it is, which browser and device you saw it on, and what you did just before. A short screen recording helps more than anything else, because most problems here are about movement.",
          "If the component is in your own project, include the props you gave it. If you changed the copied file, say what you changed. It also helps to know whether reduced motion is turned on in your system settings.",
        ],
      },
      { title: "When you have an idea", text: ["Say which ordinary control it would replace and which material it should behave like. The best ones make the state of the control easier to see, not only nicer to look at."] },
    ],
  } satisfies Page),
];

export const pageMarkdown = (p: Page) =>
  `# ${p.title}\n\n> ${p.description}\n\n${p.sections.map((s) => [s.title && `## ${s.title}`, ...s.text, s.links?.map((l) => `- [${l.label}](${l.href})`).join("\n")].filter(Boolean).join("\n\n")).join("\n\n")}\n`;
