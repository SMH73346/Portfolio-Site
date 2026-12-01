import type { Discipline } from "./projects"

/**
 * Site-wide copy and links. Plain data. Source:
 * docs/project-memory/private/career-journey.md ("Quick facts", narrative).
 * Unconfirmed facts are visible [VERIFY: …] markers.
 */

export type NavLink = { label: string; href: string }
export type ExternalLink = { label: string; href: string }

// Profile URLs, shared by `site.profiles` and the footer's short labels.
const linkedinHref = "https://www.linkedin.com/in/smh12/"
const githubHref = "https://github.com/SMH73346"

export const site = {
  name: "Syed Muhammad Hussain",
  // Positioning for search and share cards (owner, 2026-11-09; updates the
  // 2026-10-28 WordPress-first wording): front-end first, then WordPress, then Shopify.
  // Used in the share image, og:image:alt and the Person JSON-LD.
  role: "Front-end, WordPress and Shopify developer",
  // Browser tab title of the home page, and jobTitle in the JSON-LD.
  title: "Front-End, WordPress & Shopify Developer",
  // Never the owner's work email (D10). Personal Gmail until a personal domain exists (owner, 2026-10-23; O12).
  email: "smh73346@gmail.com",
  // Public CV download (owner, 2026-10-23): no phone number on it.
  cv: { label: "Download CV (PDF)", href: "/cv/syed-muhammad-hussain-cv.pdf" },
  // T-071: the owner's Cal.com booking page. Empty = nothing renders. When
  // it's set, also mention Cal.com on /privacy (privacyPage).
  booking: { lead: "Prefer to talk?", label: "Book a call", href: "https://cal.com/smh01/30min" },
  // Canonical / share URLs (T-016): the Cloudflare Pages address is the
  // public address until a personal domain exists (D37, O12); no trailing slash.
  origin: "https://syedmuhammadhussain.pages.dev",
  // The nav (D47, owner-approved design 2026-11-25): Work · About · Notes ·
  // Contact. About is its own page (T-057); navigation.ts adds Notes once live.
  nav: [
    { label: "Work", href: "/#work" },
    { label: "About", href: "/about/" },
    { label: "Contact", href: "/#contact" },
  ] satisfies NavLink[],
  profiles: [
    { label: "linkedin.com/in/smh12", href: linkedinHref },
    { label: "github.com/SMH73346", href: githubHref },
  ] satisfies ExternalLink[],
  /** "Present" in dated content (the career chart). Update when content is revised. */
  asOf: { year: 2026, month: 10 },
} as const

/** Footer colophon (owner-approved copy, 2026-11-22; docs/project-memory/FOOTER_SPEC.md).
 * End-matter, not a call to action. The links themselves come from `site`
 * and `navigation.ts`; only the short profile labels live here. */
export const footer = {
  role: "Front-end, WordPress & Shopify developer. I build fast, well-made websites and web apps.",
  availability: "Open to remote roles & freelance",
  location: "Lahore, Pakistan · PKT (UTC+5)",
  groups: { navigate: "Navigate", elsewhere: "Elsewhere", hello: "Say hello" },
  // Same order and hrefs as `site.profiles`, with short labels.
  profiles: [
    { label: "LinkedIn", href: linkedinHref },
    { label: "GitHub", href: githubHref },
  ] satisfies ExternalLink[],
  backToTop: "Back to top",
  // The public repo (T-067, D54): snapshots of this site's code.
  source: { label: "Site source", href: `${githubHref}/Portfolio-Site` } satisfies ExternalLink,
} as const

/** Discipline markers, in the design's order. Colour = swatch fill (ink text). */
export const disciplines = [
  { id: "wordpress", label: "WordPress", swatch: "cyan" },
  { id: "front-end", label: "Front-End", swatch: "lime" },
  { id: "shopify", label: "Shopify", swatch: "amber" },
] as const satisfies readonly { id: Discipline; label: string; swatch: "lime" | "cyan" | "amber" }[]

// Hero copy from FOLIO Work + Hero.dc.html (D27: no discipline badges, no availability line).
export const hero = {
  // The headline is written in HeroV2 (spec §3, D27 wording). Its first word
  // rotates (D27, restored in the v2 hero: D53); `label` is the words as
  // text, so the h1 reads "Front-end, WordPress and Shopify development,
  // done properly." Swatches match the globe legend.
  headline: {
    label: "Front-end, WordPress and Shopify",
    words: [
      { label: "Front-end", swatch: "lime" },
      { label: "WordPress", swatch: "cyan" },
      { label: "Shopify", swatch: "amber" },
    ],
  },
  open: "Open to remote roles and freelance projects.",
  // T-068 (D46): what I do, for every kind of lead; then one proof line (the
  // project count is the /work index's length, so it can't drift). Owner,
  // 2026-11-27: keep the years and count here even with the strip (T-073).
  subline: "I build fast WordPress and Shopify sites and React apps for businesses, agencies and teams, from first brief to ongoing care.",
  proof: { lead: "3.5+ years · Web Developer at Ghost Digital and Data ·", projects: "projects", href: "/work/" },
  // Clients: to the contact form with the project prompt (ContactForm);
  // recruiters: to the CV page (T-072).
  ctaPrimary: { label: "Start a project", href: "#start-project" },
  ctaSecondary: { label: "Hiring? View CV", href: "/cv/" },
  // T-073: the numbers at a glance, each linking to its evidence. Projects
  // and disciplines are counted in HeroV2 (the /work index, `disciplines`).
  // `result` is Sterlington's first result tile, copied here so the home
  // bundle doesn't carry caseStudies.ts; static.mjs fails if they differ.
  strip: {
    label: "At a glance",
    years: { value: "3.5+", label: "years in web development", href: "/cv/#cv-experience" },
    projects: { label: "projects", href: "/work/" },
    disciplines: { label: "disciplines", href: "/about/#spread-skills" },
    result: { value: "71% → 91%", label: "GTmetrix, Sterlington Law", href: "/work/sterlington-law/#case-results", source: { slug: "sterlington-law", stat: "GTmetrix Performance, homepage" } },
  },
} as const

/** Story → About (short version of the career narrative). */
export const about = {
  headline: { lead: "From brief to launch — and", em: "after", tail: "." },
  // Home's short About (T-059): the owner's text, 2026-11-25. The full text is on /about.
  short:
    "I'm Syed Muhammad Hussain, a Front-end, WordPress and Shopify developer based in Lahore, with 3.5+ years of professional web development. I build custom WordPress themes, Shopify stores and React apps, including a full-stack React + Supabase platform I plan, build and maintain on my own. Since August 2025 I've been a Web Developer at Ghost Digital and Data, and I take on remote and freelance work.",
  more: { label: "More about me", href: "/about/" },
  // Image pipeline key for the headshot (T-066). Until tools/images/sources.mjs
  // lists it, hasImage() is false and the short About shows no photo and no box.
  headshot: "about/headshot",
  paragraphs: [
    "I'm Syed Muhammad Hussain, a Front-end, WordPress and Shopify developer: React front-ends, custom WordPress themes and Shopify stores. 3.5+ years of professional web development, and building for the web since 2021.",
    "I started freelancing in 2020 — graphic design, video editing and SEO on Fiverr and Upwork — and taught myself WordPress, HTML, CSS and JavaScript from mid-2021. In March 2023 I moved into web development full-time at Axie Consulting.",
    "Since then I've built custom WordPress themes, Shopify stores and React applications, including a full-stack React + Supabase platform I plan, design, build and maintain on my own. Since August 2025 I've been a Web Developer at Ghost Digital and Data.",
  ],
  // Rendered after the paragraphs, with the university as a link (owner, 2026-10-23).
  // The headless demo is mentioned here and in Skills only, not in /work (owner, 2026-10-23).
  study: {
    lead: "Alongside client work I'm building a headless WordPress + React demo (local for now) and studying for an MS in Information Technology at ",
    link: { label: "University of the People", href: "https://www.uopeople.edu/programs/online-masters/information-technology/" },
    tail: " (expected 2027).",
  },
  meta: "Lahore, Pakistan (PKT, UTC+5) · Remote & freelance",
} as const

/** Contact (FOLIO.dc.html back cover). */
export const contact = {
  headline: { lead: "Let's build something", em: "properly", tail: "." },
  intro: "Recruiters and clients alike — tell me about the role or the project. I'll get back to you soon.",
  // Phone (375 frame in FOLIO Contact Motion.dc.html).
  introShort: "Tell me about the role or the project. I'll get back to you soon.",
  // Delivery: Formspree (O14), endpoint in VITE_CONTACT_ENDPOINT at build
  // time. Without it the form renders but can't be sent.
  notConnected: "The form isn't connected yet. Please use the links instead.",
  // ContactForm.dc.html states.
  success: "Thanks — I'll get back to you soon.",
  failed: "Couldn't send — your message is still here.",
  failedHelp: "Try again, or reach me directly:",
  sending: "Sending your message…",
  subject: "Portfolio enquiry",
  // "Start a project" (hero, T-068) lands on the form at #start-project: the
  // message box asks for the project, and the enquiry is marked as one.
  project: { hash: "#start-project", placeholder: "Tell me about the project: what it is, the platform, and when you'd like it live.", subject: "Project enquiry" },
  errors: {
    name: "Enter your name.",
    email: "Enter a full email address, like name@domain.com.",
    message: "Add a line or two about the role or project.",
  },
} as const

/** Certificates section (FOLIO Certificates.dc.html, 1a; D32). PCAP has no
 * Verify link yet (C-008), so the intro speaks of the links, not every card. */
export const certificatesSection = {
  intro: "Course certificates from Google, Cisco and the Coursera Project Network. Each Verify link opens the issuer's own record.",
} as const

/** Notes (D36; FOLIO Notes.dc.html, heading option A). */
export const notesPage = {
  heading: { lead: "Notes from the", em: "build" },
  intro: "Practical write-ups from WordPress, Front-end and Shopify work: what I tried, what broke, and what I'd do again.",
} as const

/** 404 (FOLIO 404 Concepts, 1 "The Missing Page"; D24: no page numbers).
 * The headline ("This page has been torn out.") is in NotFound.tsx: its
 * proof marks hang off particular words. Contents hrefs come from `site.nav`. */
export const notFoundPage = {
  label: "404 — missing",
  lede: "The link you followed is probably old, or the address picked up a typo. Either way, this page isn't in the binding.",
  marginNote: "insert page here?",
  back: "Back to the front page",
  report: "Report a broken link",
  contents: {
    about: "Who I am and how I work",
    work: "Case studies — WordPress, front‑end, Shopify",
    notes: "Practical build notes from the blog",
    contact: "Start a project or a conversation",
  },
} as const

/** /work archive (FOLIO Work + Hero.dc.html, section A). */
/** /about (T-057, D47, D48): the full About, Skills, How I work and Certificates. */
export const aboutPage = {
  heading: { lead: "About", em: "me" },
  description:
    "About Syed Muhammad Hussain, a Front-end, WordPress and Shopify developer in Lahore with 3.5+ years of professional web development: background, skills, how I work and certificates.",
} as const

export const workPage = {
  intro: "Client builds, employer projects and my own tools — across WordPress, Front-end and Shopify.",
  casesNote: "Always shown · not affected by filters",
} as const

/** /privacy/ (owner, 2026-11-09): what the site collects, in plain words.
 * Facts only: Formspree (O14) for the form, Umami Cloud for cookie-free
 * analytics, Cloudflare Pages for hosting, localStorage for the Motion choice.
 * Update `updated` whenever any of these change. */
export const privacyPage = {
  heading: { lead: "Privacy", em: "notes" },
  updated: "27 November 2026",
  intro: "This site is a personal portfolio. It sets no cookies and collects as little as it can. Here is everything it does with information about you.",
  sections: [
    {
      title: "The contact form",
      body: [
        "If you send a message, the form passes your name, email address and message to Formspree (formspree.io), which delivers it to my inbox. I use it only to reply to you.",
        "I keep messages in my email until you ask me to delete them. To do that, or to ask what I hold about you, email me at the address below.",
      ],
    },
    {
      // T-071 (2026-11-27): the booking link goes to Cal.com.
      title: "Booking a call",
      body: [
        "If you book a call, you do it on Cal.com (cal.com), not on this site. Its booking page asks for what it needs, such as your name, email address and the time you choose, and sends the booking to me; Cal.com's own privacy policy covers what it does with those details. I use them only to hold the call.",
      ],
    },
    {
      title: "Analytics",
      body: [
        "I use Umami Cloud to see which pages are read and which links are used (for example the CV download, the email link, the booking link, my LinkedIn and GitHub links and the case studies). It uses no cookies and doesn't identify you: it records the page, the referring site, and your browser, device type and country in aggregate.",
        "If your browser sends a Do Not Track signal, nothing is recorded.",
      ],
    },
    {
      title: "Hosting",
      body: [
        "The site is hosted on Cloudflare Pages. Like any web host, Cloudflare processes your IP address and request details to deliver the pages and protect the site from abuse.",
      ],
    },
    {
      title: "Your browser",
      body: [
        "If you switch Motion off or on, the site remembers that choice in your browser's local storage. It never leaves your device.",
      ],
    },
  ],
} as const
