export const types = ["Buttons", "Inputs", "Navigation", "Feedback", "Content"] as const;

export interface Part {
  slug: string;
  name: string;
  /** The ordinary UI role it fills. */
  role: string;
  /** Where people look for it. */
  type: (typeof types)[number];
  /** Other words people search for. Used by the search on the landing page. */
  also: string;
  /** What happens, in one line. */
  line: string;
  /** Search description, 120 to 162 characters. */
  seo: string;
  use: string;
  avoid: string;
  keys: string;
  bg: string;
  ink: string;
  /** Share of a landing page row, out of 12. Rows fill themselves, so it does not have to add up. */
  span: number;
}

const INK = "#14151a";
const PAPER = "#f3f3f2";
const NIGHT = "#0c0d0f";

/** Landing page order. */
export const catalog: Part[] = [
  {
    slug: "ferrofluid-button", name: "Ferrofluid Button", role: "Button", type: "Buttons", span: 5, bg: PAPER, ink: INK,
    also: "cta call to action submit",
    line: "Magnetic liquid. It grows spikes towards your pointer before you get there.",
    seo: "A React button made of ferrofluid. Black magnetic liquid raises spikes towards the pointer and ripples when pressed. Real button element, no dependencies.",
    use: "The one action a page is built around: request access, join, buy.",
    avoid: "Rows of buttons, or anything destructive.",
    keys: "Enter and Space press it, as with any button",
  },
  {
    slug: "lenticular-compare", name: "Lenticular Compare", role: "Before and after", type: "Content", span: 7, bg: PAPER, ink: INK,
    also: "image comparison slider photo",
    line: "Two pictures in one ribbed print. Drag to tilt it and the first turns into the second.",
    seo: "A before and after image comparison for React that works like a lenticular print. Drag to tilt the ribbed sheet and one picture flips into the other.",
    use: "Two pictures of the same thing in two states: day and night, old and new, raw and graded.",
    avoid: "Pixel level comparison. The ribs soften fine detail.",
    keys: "Arrow keys tilt it, Home and End go to either picture",
  },
  {
    slug: "harp-chart", name: "Harp Chart", role: "Area chart", type: "Content", span: 8, bg: PAPER, ink: INK,
    also: "graph line chart sparkline analytics data",
    line: "An area chart strung like a harp. Run across it and the values ring.",
    seo: "A React area chart drawn with strings. Move across it to pluck them, hear the values as notes and read each point. Keyboard and screen reader friendly.",
    use: "One series over time, up to about thirty points, where the shape matters more than exact reading.",
    avoid: "Comparing several series, or data that dips below zero often.",
    keys: "Arrow keys step through the points and pluck each one",
  },
  {
    slug: "mercury-switch", name: "Mercury Switch", role: "Toggle", type: "Inputs", span: 4, bg: PAPER, ink: INK,
    also: "on off checkbox",
    line: "A bead of liquid metal that stretches, necks and pours across.",
    seo: "An animated React toggle switch with a bead of mercury for a thumb. The liquid metal stretches, necks and pours to the other side. Accessible switch role.",
    use: "A single setting that deserves some attention, such as quiet hours or a private mode.",
    avoid: "Long settings lists with a switch on every row.",
    keys: "Space and Enter flip it",
  },
  {
    slug: "prism-slider", name: "Prism Slider", role: "Slider", type: "Inputs", span: 7, bg: NIGHT, ink: "#ffffff",
    also: "range knob volume",
    line: "White light goes in on the left. Everything past the thumb is a spectrum.",
    seo: "A React range slider with a glass prism as its thumb. A white beam enters on the left and leaves as a spectrum that widens as you drag. Native range input.",
    use: "Exposure, volume, opacity and other values people set by feel, on a dark screen.",
    avoid: "Light backgrounds. The beam needs the dark.",
    keys: "Arrow keys, Page Up, Page Down, Home and End, as in any range input",
  },
  {
    slug: "crystal-button", name: "Crystal Button", role: "Hold to confirm", type: "Buttons", span: 5, bg: PAPER, ink: INK,
    also: "long press destructive danger remove",
    line: "Liquid crystal that changes colour with the heat of your finger. Hold until it is hot all over.",
    seo: "A hold to confirm button for React made of thermochromic liquid crystal. Heat spreads from your finger in rings of colour until the action is confirmed.",
    use: "Actions that are hard to undo: delete a workspace, send to everyone, close an account.",
    avoid: "Everyday actions. Nobody wants to hold a save button.",
    keys: "Hold Space or Enter to heat it",
  },
  {
    slug: "highlighter-calendar", name: "Highlighter Calendar", role: "Date range picker", type: "Inputs", span: 5, bg: PAPER, ink: INK,
    also: "datepicker calendar booking schedule",
    line: "Pick a start and the marker follows you to the end, row by row.",
    seo: "A date range picker for React that marks days with highlighter ink. The stroke follows your pointer across the weeks and pools where the pen stops.",
    use: "Stays, leave and any other from and to.",
    avoid: "Dates years away, such as a birthday. A text field is quicker.",
    keys: "Arrow keys move by day and week, Enter picks",
  },
  {
    slug: "darkroom-image", name: "Darkroom Image", role: "Image loader", type: "Content", span: 7, bg: PAPER, ink: INK,
    also: "photo picture placeholder skeleton lazy loading",
    line: "The photo develops in a tray under a red safelight, shadows first. Then the lights come on.",
    seo: "A React image that loads like a darkroom print. It develops from blank paper under a red safelight, shadows first, then the lights come on.",
    use: "A lead photograph, a portfolio piece, the first image in a story.",
    avoid: "Grids of thumbnails, or images people need straight away.",
    keys: "Nothing to operate. Alt text is announced as usual",
  },
  {
    slug: "raking-nav", name: "Raking Nav", role: "Navigation", type: "Navigation", span: 6, bg: PAPER, ink: INK,
    also: "menu sidebar links header",
    line: "Raised letters under a low lamp. Point at a link and every shadow swings round.",
    seo: "A React navigation menu in raised letters lit from the side. The lamp slides to the link you point at, and every other word casts a shadow away from it.",
    use: "A short menu with room around it: a museum, a studio, a full screen menu.",
    avoid: "Dense sidebars, or more than eight links.",
    keys: "Tab moves the lamp from link to link",
  },
  {
    slug: "eclipse-toggle", name: "Eclipse Toggle", role: "Theme toggle", type: "Inputs", span: 6, bg: PAPER, ink: INK,
    also: "dark mode light switch",
    line: "Dark mode by total eclipse, with the last bead of light and then the corona.",
    seo: "A dark mode toggle for React that eclipses the sun. The moon slides over, the last bead of light flares, and the corona appears. Works at any size.",
    use: "Switching a site between light and dark.",
    avoid: "Settings that have nothing to do with light.",
    keys: "Space and Enter flip it",
  },
  {
    slug: "chladni-loader", name: "Chladni Loader", role: "Loader", type: "Feedback", span: 5, bg: NIGHT, ink: "#ffffff",
    also: "spinner loading wait",
    line: "Sand on a vibrating plate. Each new note shakes it into another figure.",
    seo: "A React loading indicator made of sand on a vibrating plate. Every few seconds a new note shakes thousands of grains into another Chladni figure.",
    use: "Waits of more than a few seconds on a screen with nothing else to look at.",
    avoid: "Inline spinners inside buttons and rows.",
    keys: "Nothing to operate. The label is announced once",
  },
  {
    slug: "fogged-secret", name: "Fogged Secret", role: "Secret reveal", type: "Content", span: 7, bg: PAPER, ink: INK,
    also: "password api key spoiler hidden",
    line: "Recovery codes behind misted glass. Wipe a patch to read it, and it fogs over again.",
    seo: "A React component that hides secrets behind fogged glass. Wipe with a finger to read recovery codes or API keys, then watch the mist close over again.",
    use: "Recovery codes, API keys, a balance, a spoiler.",
    avoid: "Real protection. The text is in the page and only covered up.",
    keys: "Enter on the eye button wipes the whole pane or lets it fog",
  },
  {
    slug: "focus-tabs", name: "Focus Tabs", role: "Tabs", type: "Navigation", span: 7, bg: PAPER, ink: INK,
    also: "tab bar panels",
    line: "One tab is in focus and the rest are not. Changing tab pulls focus, as a lens does.",
    seo: "Animated React tabs that behave like a camera lens. The active tab is sharp, the others blur with distance, and switching racks focus between them.",
    use: "Two to six short panels on a page with large type.",
    avoid: "Tabs people switch between all day.",
    keys: "Arrow keys, Home and End move between tabs",
  },
  {
    slug: "barrier-stepper", name: "Barrier Stepper", role: "Number stepper", type: "Inputs", span: 5, bg: PAPER, ink: INK,
    also: "quantity counter plus minus",
    line: "Three numbers sliced into one picture. A sliding line screen decides which you see.",
    seo: "A React number stepper animated with a barrier grid. Digits are sliced and interleaved, and a sliding screen of lines turns one number into the next.",
    use: "Small counts: guests, tickets, copies.",
    avoid: "Large ranges, where typing the number is faster.",
    keys: "Arrow keys step, Page Up and Page Down jump by ten, Home and End go to the limits",
  },
  {
    slug: "carbon-copy", name: "Carbon Copy", role: "Copy to clipboard", type: "Buttons", span: 5, bg: PAPER, ink: INK,
    also: "clipboard code snippet",
    line: "Press copy and the duplicate slides out from under the carbon paper, a bit smudged.",
    seo: "A copy to clipboard field for React with carbon paper underneath. Press copy and a smudged blue duplicate slides out to show it worked. No dependencies.",
    use: "Install commands, share links, coupon codes.",
    avoid: "Long blocks of code. It shows one line.",
    keys: "Enter on the button copies",
  },
  {
    slug: "chroma-stepper", name: "Chroma Stepper", role: "Progress steps", type: "Navigation", span: 7, bg: PAPER, ink: INK,
    also: "wizard checkout onboarding multi step",
    line: "Ink soaks through filter paper to the step you are on, and splits into its colours on the way.",
    seo: "A React progress stepper based on paper chromatography. Ink wicks along filter paper to the current step and separates into bands of colour as it goes.",
    use: "Checkouts, onboarding and other flows with three to six steps.",
    avoid: "Steps with long names, or flows that branch.",
    keys: "Tab to a step and press Enter",
  },
  {
    slug: "iron-filings", name: "Iron Filings", role: "Segmented control", type: "Inputs", span: 7, bg: PAPER, ink: INK,
    also: "radio group options pricing toggle",
    line: "The thumb is a magnet. Move it and thousands of filings line up again.",
    seo: "A React segmented control with a magnet for a thumb. Slide it to another option and iron filings swing round to follow its field. Real radio inputs.",
    use: "Two to four options with room around them, such as billing period or plan.",
    avoid: "Toolbars and tight layouts. The field needs space.",
    keys: "Arrow keys change the choice, as in any radio group",
  },
  {
    slug: "vellum-toasts", name: "Vellum Toasts", role: "Toast notifications", type: "Feedback", span: 5, bg: PAPER, ink: INK,
    also: "alert message snackbar notification",
    line: "Messages on tracing paper. They float down onto a pile you can half see through.",
    seo: "Toast notifications for React on sheets of tracing paper. Each one floats down on the pile, and older messages show through until you spread them out.",
    use: "Short confirmations and errors: sent, saved, declined.",
    avoid: "Anything people must act on. Use a dialog.",
    keys: "Tab spreads the pile, Enter on the cross dismisses",
  },
  {
    slug: "letterpress-field", name: "Letterpress Field", role: "Text input", type: "Inputs", span: 5, bg: "#e6e4df", ink: INK,
    also: "textfield form name",
    line: "Every letter you type is pressed into cotton paper. The light in the grooves follows your pointer.",
    seo: "A React text input that prints on cotton paper. Each letter you type is pressed into the sheet, and light and shadow in the grooves follow the pointer.",
    use: "A name, a title, a short dedication: one line that gets printed or sent.",
    avoid: "Passwords and long forms.",
    keys: "Typing, selection and shortcuts are native",
  },
  {
    slug: "frost-progress", name: "Frost Progress", role: "Progress bar", type: "Feedback", span: 7, bg: NIGHT, ink: "#ffffff",
    also: "upload download percent",
    line: "Ice branches along the glass as far as the work has got.",
    seo: "An animated React progress bar that freezes over. Ice crystals branch along dark glass as the value rises and thaw when it falls. Accessible progressbar.",
    use: "Uploads, exports and backups that take from seconds to minutes.",
    avoid: "Many bars at once, or bars under ten pixels tall.",
    keys: "Nothing to operate. The value is exposed to screen readers",
  },
];
