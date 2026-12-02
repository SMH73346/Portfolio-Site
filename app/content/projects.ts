/**
 * Work: the featured case studies and the selected-work index.
 *
 * `projects` is the single source for the /work/:slug routes AND the
 * prerender list in react-router.config.ts, so this file must stay plain
 * data (no React, no browser APIs).
 *
 * Source: docs/project-memory/private/career-journey.md (project register).
 * Never invent clients, metrics, dates or quotes: anything unconfirmed is a
 * visible [VERIFY: …] marker. Client work done through an employer needs
 * permission before it's published (D2): `permission: "pending"`. Granted
 * for every project on 2026-10-25 (owner, C-001).
 */

import type { HeroSkillLabel } from "./heroSkills"
import type { ShortNoteSlug } from "./shortNotes"

/** The three discipline markers (lime / cyan / amber fills). */
export type Discipline = "front-end" | "wordpress" | "shopify"

/** Shown until the owner (and employer / client, D2) confirms the project can be published. */
export type Permission = "pending" | "granted"

export type Project = {
  slug: string
  title: string
  client: string
  disciplines: Discipline[]
  /** Platform · relationship line above the title. */
  category: string
  year: string
  role: string
  summary: string
  permission: Permission
}

export const projects = [
  {
    slug: "zarrar-cooling-services",
    title: "Zarrar Cooling Services",
    client: "Zarrar Cooling Services (freelance client)",
    disciplines: ["front-end"],
    category: "React + Supabase · Full-stack · Freelance",
    year: "Jul 2025 – present",
    role: "Solo — planning, UI/UX, front-end and back-end",
    summary:
      "One portal for work orders arriving from manufacturers, showrooms and customers, with a public site plus admin and technician panels on React and Supabase. Built from the client's brief and reviewed with them on a test version, then grown from a single head office (v1) into a multi-region app (v2): a Super Admin over every region, Regional Admins limited to their own, enforced with a region ID on every table and row-level security. Ongoing maintenance.",
    permission: "granted",
  },
  {
    slug: "aerosoft-studio",
    title: "Aerosoft Studio",
    client: "Aerosoft Studio (contract)",
    disciplines: ["shopify"],
    category: "Shopify · Contract",
    year: "Jun – Aug 2025",
    role: "Kalles theme customisation, product upload, dropshipping order dashboard",
    summary:
      "Customised a Kalles-theme Shopify store selling shoes and sandals, uploaded products and built the React/Node.js dashboard behind its move into dropshipping: partner stores sell from product data shared through an API, and their orders sync into one dashboard for fulfilment from a central warehouse.",
    permission: "granted",
  },
  {
    slug: "sterlington-law",
    title: "Sterlington Law",
    client: "Sterlington Law (client of Ghost Digital and Data)",
    disciplines: ["wordpress"],
    category: "WordPress · Redesign",
    year: "2025 – present",
    role: "Redesign on a custom ACF theme and Elementor, image and loading performance",
    summary:
      "Redesigned on a custom WordPress theme built with ACF (some static pages in Elementor) so the firm's team can manage content without a developer, then maintained and optimised: WebP image optimisation, Cloudflare CDN and caching, lazy loading and Google Search Console for an image-heavy site.",
    permission: "granted",
  },
] as const satisfies readonly Project[]

/**
 * Who the work was for (the /work Type filter; FOLIO Work + Hero.dc.html):
 * - client: a site for a client, freelance or through an employer
 * - employer: the employer's own site or store
 * - contract: a fixed-term contract with the business itself (owner, 2026-10-28)
 * - own: the owner's own tool
 * - demo: a technical demo
 * `typeNote` names the employer for client work done through one (e.g. "via Ghost Digital").
 * (short, it sits in a narrow column; the question is in a comment and TASKS).
 */
export type WorkType = "client" | "employer" | "contract" | "own" | "demo"
/**
 * Sector of the business the work was for (T-069, D46: the sector path).
 * The owner confirmed each project's industry on 2026-11-27. A project
 * without one (CoDev: sector not known) shows only under "All".
 */
export const industries = {
  "agencies-it": "Agencies & IT services",
  "business-services": "Business services",
  construction: "Construction & trades",
  ecommerce: "E-commerce",
  "field-services": "Field services & repairs",
  government: "Government",
  healthcare: "Healthcare",
  legal: "Legal",
} as const
export type Industry = keyof typeof industries

/** Index disciplines: the three markers plus "other" (neutral chip). */
export type IndexDiscipline = Discipline | "other"

export type IndexEntry = {
  name: string
  disciplines: IndexDiscipline[]
  /** Label on the "other" chip when it names the platform (e.g. "ASP.NET"). */
  otherLabel?: string
  type: WorkType
  typeNote?: string
  /** The client's sector (T-069); left out when it isn't known. */
  industry?: Industry
  /**
   * Globe skills this project used (T-074, D50), by their exact names on the
   * hero globe (typed, and checked by static.mjs). Owner-confirmed 2026-11-27,
   * only skills the stack or notes state; HTML / CSS / JavaScript aren't
   * listed for any project (no stack names them).
   */
  skills?: readonly HeroSkillLabel[]
  /** Role / scope line. */
  role: string
  /** Platform / stack (register detail; not a column in the index). */
  platform: string
  /** Slug of the case study this row links to. */
  caseStudy?: (typeof projects)[number]["slug"]
  /** Slug of the short case note this row links to (T-064). */
  shortNote?: ShortNoteSlug
  /** Live URL; omitted when there is no public link. */
  url?: string
  /** Link text instead of "Live site" (e.g. a repo). */
  linkLabel?: string
  /** Shown instead of "No public link" when there's a reason (e.g. a team build). */
  linkNote?: string
  permission: Permission
  /**
   * Capture for the row's /work thumbnail (T-035), a path under
   * private/project-assets/ (built by `npm run images` as `thumbKey(row)`).
   * A full-page capture: the frame's window shows its top ~1,400 px, and a
   * shorter hero capture would leave the window's ink showing below it.
   * Case-study and case-note rows use their cover instead; a row with neither
   * shows an empty striped frame.
   */
  thumb?: string
}

/** The /work thumbnail's image key (T-035): `work/thumb/<the name, kebab-case>`. */
export function thumbKey(row: { name: string }) {
  return `work/thumb/${row.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`
}

/**
 * The work index: every project, newest first in the design's order (the
 * home page shows the first 6). Case studies are rows too, linking to their
 * case study. Source: private/career-journey.md → Project register.
 */
export const workIndex = [
  {
    name: "Zarrar Cooling Services",
    disciplines: ["front-end"],
    type: "client",
    industry: "field-services",
    role: "Solo full-stack build — public site plus admin and technician panels, multi-region in v2",
    skills: ["React", "Supabase", "PostgreSQL", "Data migrations", "UI/UX design"],
    platform: "React + Supabase",
    caseStudy: "zarrar-cooling-services",
    permission: "granted",
  },
  {
    name: "Ghost Digital",
    disciplines: ["wordpress"],
    type: "employer",
    industry: "agencies-it",
    role: "Agency site",
    skills: ["WordPress", "Elementor"],
    platform: "WordPress",
    url: "https://ghost-digital.com",
    shortNote: "ghost-digital",
    permission: "granted",
  },
  {
    name: "GDDLTD",
    disciplines: ["front-end"],
    type: "employer",
    industry: "business-services",
    role: "Built the front end in React from supplied designs",
    skills: ["React"],
    platform: "React",
    url: "https://gddltd.com",
    shortNote: "gddltd",
    permission: "granted",
  },
  {
    name: "Aerosoft Studio",
    disciplines: ["shopify"],
    type: "contract",
    industry: "ecommerce",
    role: "Kalles theme customisation, product setup, dropshipping order dashboard",
    skills: ["Shopify", "React", "Node.js"],
    platform: "Shopify · Contract",
    caseStudy: "aerosoft-studio",
    permission: "granted",
  },
  {
    name: "Toiyabe",
    disciplines: ["front-end"],
    type: "client",
    industry: "healthcare",
    role: "Redesigned existing pages, added new ones and fixed admin-panel UI issues",
    skills: ["React", "UI/UX design"],
    platform: "React",
    url: "https://toiyabe.us",
    shortNote: "toiyabe",
    permission: "granted",
  },
  {
    name: "Sterlington Law",
    disciplines: ["wordpress"],
    type: "client",
    typeNote: "via Ghost Digital",
    industry: "legal",
    role: "Redesign on a custom ACF theme; image and loading performance",
    skills: ["WordPress", "ACF", "Elementor", "PHP", "Image optimisation", "Technical SEO", "Google Search Console"],
    platform: "WordPress · ACF · Elementor",
    caseStudy: "sterlington-law",
    permission: "granted",
  },
  {
    name: "HiFi Consultants",
    disciplines: ["shopify"],
    type: "client",
    typeNote: "via Ghost Digital",
    industry: "ecommerce",
    role: "Built the whole store end to end, including custom-coded filters, a mega menu and forms",
    skills: ["Shopify"],
    platform: "Shopify · custom code",
    url: "https://hificonsultants.co.uk",
    thumb: "hifi-consultants/hi-end-desktop.png",
    permission: "granted",
  },
  {
    name: "My Hair Shop",
    disciplines: ["wordpress"],
    type: "client",
    industry: "ecommerce",
    // Owner, 2026-10-28: a full WooCommerce site, built at Axie Consulting.
    typeNote: "via Axie",
    role: "Built the complete WooCommerce store",
    skills: ["WordPress"],
    platform: "WordPress · WooCommerce",
    url: "https://myhairshop.nl",
    thumb: "my-hair-shop/myhairshop-desktop.png",
    permission: "granted",
  },
  {
    name: "EE Glazing",
    disciplines: ["wordpress"],
    type: "client",
    typeNote: "via Ghost Digital",
    industry: "construction",
    role: "Designed and built the site on Elementor",
    skills: ["WordPress", "Elementor", "UI/UX design"],
    platform: "WordPress · Elementor",
    url: "https://eeglazing.co.uk",
    thumb: "ee-glazing/eeglazing-desktop.png",
    permission: "granted",
  },
  {
    name: "CoDev",
    disciplines: ["wordpress"],
    type: "client",
    typeNote: "via Axie",
    role: "Rebuilt the existing site as a custom WordPress theme",
    skills: ["WordPress", "PHP"],
    platform: "WordPress · custom theme",
    url: "https://codev.com",
    thumb: "codev/codev-desktop.png",
    permission: "granted",
  },
  {
    name: "InCloud Data",
    disciplines: ["other"],
    otherLabel: "ASP.NET Core",
    type: "client",
    typeNote: "via Ghost Digital",
    industry: "agencies-it",
    // Owner, 2026-10-24: recreated from screenshots and images of the old pages, not from a backup.
    role: "Recreated the client's downed site from screenshots and images of the old pages, in 2–3 days",
    platform: "ASP.NET Core",
    url: "https://incloud-data.com",
    thumb: "incloud-data/incloud-desktop.png",
    permission: "granted",
  },
  {
    name: "Axie Consulting",
    disciplines: ["wordpress"],
    type: "employer",
    industry: "agencies-it",
    role: "Built the company's WordPress site on a customised theme",
    skills: ["WordPress"],
    platform: "WordPress · theme customisation",
    url: "https://axieit.consulting",
    thumb: "axie-consulting/axie-desktop.png",
    permission: "granted",
  },
  // Two separate sites, both team builds at Axie for outside clients (owner, 2026-10-21 / 10-28).
  {
    name: "Senate of Pakistan",
    disciplines: ["front-end"],
    type: "client",
    typeNote: "via Axie",
    industry: "government",
    role: "Built UI pages and components within a larger team",
    skills: ["React"],
    platform: "React",
    url: "https://www.senate.gov.pk/",
    // Owner's full-page capture, 2026-12-02 (1087 px wide: enough for the thumbnail).
    thumb: "senate-of-pakistan-sco/senate-desktop.webp",
    permission: "granted",
  },
  {
    name: "SCO",
    disciplines: ["front-end"],
    type: "client",
    typeNote: "via Axie",
    industry: "government",
    role: "Built UI pages and components within a larger team",
    skills: ["React"],
    platform: "React",
    url: "https://sco.gov.pk/",
    thumb: "senate-of-pakistan-sco/SCO-desktop.png",
    permission: "granted",
  },
  {
    name: "Product Image Studio",
    disciplines: ["other"],
    otherLabel: "Python",
    type: "own",
    industry: "ecommerce",
    role: "Batch product-photo tool; planned and directed, code written with Claude",
    skills: ["Python"],
    platform: "Python · Gradio",
    url: "https://github.com/SMH73346/Image-Processing",
    // The Review tab (before / after). Shown with the owner's OK, 2026-12-02; the
    // project badge that names the client is blurred (sources.mjs, C-010).
    thumb: "product-image-studio/4.png",
    linkLabel: "GitHub repo",
    permission: "granted",
  },
] as const satisfies readonly IndexEntry[]

export function getProject(slug: string | undefined): Project | undefined {
  return projects.find((p) => p.slug === slug)
}

export function getProjectSlugs(): string[] {
  return projects.map((p) => p.slug)
}
