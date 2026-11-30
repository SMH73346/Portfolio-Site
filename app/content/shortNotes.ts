/**
 * Short case notes (T-064): half a page each, on the case-study route as its
 * `short` variant (/work/<slug>/). Linked from their /work index rows.
 *
 * Wording approved by the owner (2026-11-26); permission for every project
 * confirmed 2026-10-25. Only the owner's answers are here: a line the owner
 * didn't answer is left out, never filled in (no [VERIFY] on these pages).
 * Rules: GDDLTD is "developed, not designed"; Toiyabe is general page and
 * admin-panel work only (no other pages named).
 *
 * Images (`npm run images`, tools/images/sources.mjs): `work/<slug>/cover`,
 * `work/<slug>/header` and `work/<slug>/fig-<n>` from
 * private/project-assets/<slug>/, like the case studies.
 */
import type { Discipline } from "./projects"

export type ShortNoteFigure = {
  caption: string
  alt: string
  src: string
  /** Px cut off the capture's top first (to show a part below the cover). */
  top?: number
  /** "phone": the top of a phone capture, 3:4; default a 16:10 desktop crop. */
  shape?: "phone"
}

export type ShortNote = {
  slug: string
  title: string
  disciplines: Discipline[]
  /** Discipline chip text. */
  chip: string
  /** Line beside the chip. */
  context: string
  /** h1, with `*italic*` words. */
  headline: string
  standfirst: string
  /** "What I did": a paragraph, then optional points. */
  did: { intro: string; points?: string[] }
  facts: {
    stack: string[]
    role: string
    timeline?: string
    links: { label: string; href: string }[]
  }
  cover: { alt: string; src: string }
  figures: ShortNoteFigure[]
  /** One sentence; left out when there is none. */
  result?: string
}

export const shortNotes = [
  {
    slug: "ghost-digital",
    title: "Ghost Digital",
    disciplines: ["wordpress"],
    chip: "WordPress",
    context: "Agency site · since 2025",
    headline: "Ghost *Digital*",
    standfirst: "The website of Ghost Digital and Data, the agency I work for, built in WordPress with Elementor and maintained since.",
    did: {
      intro: "I built Ghost Digital and Data's website in WordPress with Elementor, and I maintain it: updates and fixes.",
    },
    facts: {
      stack: ["WordPress", "Elementor"],
      role: "Web developer at Ghost Digital and Data",
      timeline: "At Ghost Digital and Data, since 2025, ongoing maintenance",
      links: [{ label: "Live site", href: "https://ghost-digital.com" }],
    },
    cover: { alt: "Ghost Digital and Data home page", src: "ghostdigital-desktop.png" },
    figures: [
      {
        caption: "Fig. 1 — Home page, below the banner",
        alt: "Ghost Digital and Data home page: a short introduction beside three product cards, each with a customer quote",
        src: "ghostdigital-desktop.png",
        top: 840,
      },
      { caption: "Fig. 2 — Home page on a phone", alt: "Ghost Digital and Data home page on a phone", src: "ghostdigital-mobile.png", shape: "phone" },
    ],
  },
  {
    slug: "gddltd",
    title: "GDDLTD",
    disciplines: ["front-end"],
    chip: "Front-End",
    context: "Company site · Ghost Digital and Data Ltd",
    headline: "GDD*LTD*",
    standfirst: "Ghost Digital and Data Ltd's own company site, developed in React and Tailwind CSS from a designer's designs: developed, not designed.",
    did: {
      intro: "I developed the site's front end in React with Tailwind CSS, from designs by a designer at Ghost Digital and Data. I built it; I didn't design it.",
    },
    facts: {
      stack: ["React", "Tailwind CSS"],
      role: "Front-end developer (designs by a Ghost Digital and Data designer)",
      links: [{ label: "Live site", href: "https://gddltd.com" }],
    },
    cover: { alt: "GD&D home page", src: "gddltd-desktop.png" },
    figures: [
      {
        caption: "Fig. 1 — Home page, below the banner",
        alt: "GD&D home page: two introductions side by side above a longer paragraph and the footer with the company's two offices",
        src: "gddltd-desktop.png",
        top: 755,
      },
      { caption: "Fig. 2 — Home page on a phone", alt: "GD&D home page on a phone", src: "gddltd-mobile.png", shape: "phone" },
    ],
  },
  {
    slug: "toiyabe",
    title: "Toiyabe",
    disciplines: ["front-end"],
    chip: "Front-End",
    context: "Freelance · Mar – Apr 2024",
    headline: "*Toiyabe*",
    standfirst: "Freelance front-end work on Toiyabe Indian Health Project's existing React site, built by others.",
    did: {
      intro: "The site was already built in React by others. Working freelance, I:",
      points: ["Redesigned and updated existing pages, including the home page", "Built new pages", "Fixed UI/UX issues in the admin panel"],
    },
    facts: {
      stack: ["React"],
      role: "Freelance front-end developer",
      timeline: "Mar – Apr 2024 · freelance",
      links: [{ label: "Live site", href: "https://toiyabe.us" }],
    },
    cover: { alt: "Toiyabe home page", src: "toiyabe-desktop.png" },
    figures: [
      {
        caption: "Fig. 1 — Home page, below the banner",
        alt: "Toiyabe home page: a staff photo beside an introduction to the health project's care and services",
        src: "toiyabe-desktop.png",
        top: 1100,
      },
      {
        caption: "Fig. 2 — Home page: clinics and news",
        alt: "Toiyabe home page: links to the Bishop, Bridgeport, Dialysis and Lone Pine clinics, above the news and Facebook sections",
        src: "toiyabe-desktop.png",
        top: 2250,
      },
    ],
  },
] as const satisfies readonly ShortNote[]

export type ShortNoteSlug = (typeof shortNotes)[number]["slug"]

export function getShortNote(slug: string | undefined): ShortNote | undefined {
  return shortNotes.find((n) => n.slug === slug)
}

export function getShortNoteSlugs(): string[] {
  return shortNotes.map((n) => n.slug)
}
