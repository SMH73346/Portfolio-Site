import type { projects } from "./projects"

/**
 * The three case-study long-reads (/work/:slug; FOLIO.dc.html CASE STUDY,
 * O10). Plain data. Source: docs/project-memory/private/career-journey.md
 * (project register), and only the owner's own contribution. Anything the
 * register doesn't settle is a visible [VERIFY: …] marker; a figure stays a
 * "[ Screenshot to come ]" slot until its file exists (C-004; permission
 * granted for every project, owner 2026-10-25). `*word*` marks the italic words in headline and quote.
 *
 * Images (made by `npm run images` when the owner adds the files, listed in
 * tools/images/sources.mjs): the cover is `work/<slug>/cover` (4:3) and
 * `work/<slug>/header` (16:5, the case-study header from lg), figure n is
 * `work/<slug>/fig-<n>`.
 */

export type ProjectSlug = (typeof projects)[number]["slug"]

export type CaseStudy = {
  /** Discipline chip text (swatch from the project's first discipline). */
  chip: string
  /** Line beside the chip: relationship · dates. */
  context: string
  /** h1, with `*italic*` words. */
  headline: string
  standfirst: string
  overview: string
  challenge: string
  /** "My role" pull quote, with `*italic*` words. */
  quote: string
  solution: {
    /** Added to the "Solution" heading (e.g. "v1 → v2 multi-region"). */
    heading?: string
    intro: string
    /** true: a real sequence ("Step n →"); false: parts of the work, no order claimed. */
    ordered: boolean
    steps: { title: string; text: string }[]
  }
  facts: {
    stack: string[]
    role: string
    timeline: string
    links: { label: string; href?: string }[]
  }
  /** Cover alt text and source file (under private/project-assets/<slug>/). */
  cover: { alt: string; src: string }
  /** `video`: the figure is also a full-page scroll video (T-078); its still is the poster.
   *  "phone": a phone capture, its screen framed on paper in the same 16:10 slot. */
  visuals: { caption: string; alt: string; src: string; video?: boolean | "phone" }[]
  /** Cap on the scroll videos' length in seconds (default 12). */
  videoSeconds?: number
  results: string
  /** Result tiles (T-063) above the Results text: up to 4, each with its source.
   *  Shown only with `statsApproval` (the client's OK to publish, with its date);
   *  leave both out until the numbers are sourced and approved. */
  stats?: readonly ResultStat[]
  statsApproval?: { by: string; date: string }
}

export type ResultStat = {
  /** "2 → 0", "~3.7 s": "→" is read as "to", a leading "~" as "about". */
  value: string
  label: string
  /** A caveat shown under the label. */
  note?: string
  /** Where the number comes from (document and section). Not shown. */
  source: string
}

const STERLINGTON_REPORT = "Sterlington-Website-Speed-Navigation-Report.pdf (16 Aug 2026), § 5 Before & After"
const STERLINGTON_GTMETRIX =
  "gtmetrix-home-before.pdf (25 Sep 2026) → GTmetrix-report-www.sterlingtonlaw.com-20261126T060344-Gx5rHpTe.pdf (26 Nov 2026); Seattle, Chrome 154, Lighthouse 12.6.1, single runs"

export const caseStudies = {
  "zarrar-cooling-services": {
    chip: "Front-End · Full-stack",
    context: "Solo project · Jul 2025 – present",
    headline: "Zarrar Cooling *Services*",
    standfirst:
      "One portal for every work order: a React + Supabase platform built from the first brief, launched for a single head office (v1) and grown into a multi-region application (v2).",
    overview:
      "Zarrar Cooling Services repairs and services appliances for manufacturers such as Haier, Midea and Dawlance, for showrooms such as Japan Electronics, and for customers who book directly. I took the project from the client's first brief to a live platform, a public website with admin and technician panels on React and Supabase, and I planned, designed and built it alone. I still maintain it.",
    challenge:
      "Every manufacturer and showroom sends its work orders through its own portal or admin panel, so the team had to keep several sites open at once to know what was waiting. It was slow, and jobs were easy to lose track of. The client wanted one portal of their own: every work order, from partners and from customers, in one place; admins assigning each job to a technician; technicians notified and able to follow their jobs through to a completion report; and the business's records (bookings, jobs, invoices, stock and staff) kept alongside. A year later the business had spread into more regions, and one shared set of data no longer fitted.",
    quote: "Planning, UI/UX, front-end and back-end — *all of it, solo*.",
    solution: {
      heading: "brief → v1 → v2 multi-region",
      intro:
        "I built version 1 against the client's brief, reviewed with them on a test version until they approved it. In version 2 I turned the single-region app into a multi-region one, rehearsing the data migration on a test database before touching the live data.",
      ordered: true,
      steps: [
        { title: "Brief", text: "Mapped how work orders reached the business and what the admins and technicians each needed to do, then planned the screens and the data model." },
        { title: "Test version & review", text: "Built the app on a test version of the site, where the client reviewed and tested it. Their feedback went into each round of changes and retesting, until they signed it off." },
        { title: "v1 launch: public site & admin", text: "A public site with a booking form, and an admin panel bringing together the dashboard, work orders, complaints, customers, staff, inventory, invoices and an activity log." },
        { title: "v1 launch: technician panel", text: "Admins assign a work order to a technician, who is notified, tracks their assigned jobs and closes each one with a detailed completion form." },
        { title: "v2: rehearse the migration", text: "Copied production data into a separate test database to rehearse the move to multiple regions." },
        { title: "v2: region ID & backfill", text: "A migration per table added a region (tenant) ID column to every table, and every existing row was assigned to the first region, the original head office." },
        { title: "v2: row-level security", text: "Supabase row-level security policies keep each region's rows to that region, so a Regional Admin can read and manage only their own region's data." },
        { title: "v2: Super Admin", text: "The owner keeps full access across the application: creating, updating and deleting regions, and managing each region's data." },
      ],
    },
    facts: {
      stack: [
        "React",
        "Supabase — Postgres, row-level security",
        "Tailwind CSS, shadcn/ui (Radix UI)",
        "React Hook Form, Zod",
        "Recharts, Lucide icons, Sonner",
        "next-themes (light/dark mode)",
      ],
      role: "Sole developer & designer",
      timeline: "v1 from Jul 2025 · v2 from Aug 2026 · ongoing maintenance",
      links: [{ label: "Live site", href: "https://zarrarcoolingservices.com" }],
    },
    cover: { alt: "Zarrar Cooling Services admin dashboard, with names blurred", src: "ZCS-admin.png" },
    visuals: [
      { caption: "Fig. 1 — Public website, the full home page", alt: "Zarrar Cooling Services public website home page, with phone numbers and personal names blurred", src: "ZCS-desktop.png", video: true },
      { caption: "Fig. 2 — Technician panel, scoped to its region", alt: "Zarrar Cooling Services technician panel with the Islamabad region selected: total, active and completed task counts and an empty active-tasks list", src: "ZCS-technicain.png" },
    ],
    results:
      "The team now works from one portal instead of checking each manufacturer's and showroom's site: every work order sits in one place, goes to a technician from the admin panel and comes back with a completion report, next to the bookings, invoices, stock and staff records. When the business grew, the same app went from one head office to several regions without a rebuild. The head office's data became the first region, the owner adds new regions without a developer, and each Regional Admin works only with their own region's data, enforced in the database by row-level security, not just hidden in the interface.",
  },
  "aerosoft-studio": {
    chip: "Shopify",
    context: "Contract · Jun – Aug 2025",
    headline: "Aerosoft *Studio*",
    standfirst:
      "A Shopify store for shoes and sandals, extended into dropshipping: partner stores sell its products, and one dashboard brings their orders back to a central warehouse.",
    overview:
      "Aerosoft Studio sells shoes and sandals for men, women and children through its Shopify store, built on the Kalles theme. On a contract from June to August 2025 I customised the theme, uploaded products and built the dashboard behind the store's move into dropshipping.",
    challenge:
      "When I joined, the store was already established and trading. The client wanted to grow through dropshipping: other businesses and Shopify store owners would sell Aerosoft's products in their own stores, while every order was still fulfilled, packed and delivered from Aerosoft's central warehouse. That meant sharing product information (listings, pricing, images and descriptions) with partner stores, and bringing their orders back to one place.",
    quote: "Many partner stores, *one order dashboard*.",
    solution: {
      intro: "The work came in four parts.",
      ordered: false,
      steps: [
        { title: "Theme", text: "Customised the store's Kalles theme." },
        { title: "Products", text: "Uploaded the product catalogue." },
        { title: "Product API", text: "Listings, pricing, images and descriptions shared with partner stores through an API, so every store sells from the same product data." },
        { title: "Order dashboard", text: "A React and Node.js dashboard that syncs orders from the participating stores and shows them in one place, ready for fulfilment from the central warehouse." },
      ],
    },
    facts: {
      stack: ["Shopify", "Kalles theme", "React, Node.js (order-sync dashboard)", "Product-data API for partner stores"],
      role: "Shopify developer (contract)",
      timeline: "Jun – Aug 2025",
      links: [{ label: "Live site", href: "https://aerosoftstudio.com" }],
    },
    cover: { alt: "Aerosoft Studio storefront", src: "aerosoft-desktop.png" },
    visuals: [
      { caption: "Fig. 1 — Storefront on the customised theme, the full home page", alt: "Aerosoft Studio storefront on the customised theme: a new-arrivals banner with sandals above the store's collections", src: "aerosoft-desktop.png", video: true },
      { caption: "Fig. 2 — New-arrivals collection", alt: "Aerosoft Studio new-arrivals collection page: a grid of women's slippers with sale prices, SKUs, colour swatches and sizes", src: "aerosoft-new.png" },
    ],
    results:
      "The store can now sell through other businesses' storefronts without handing over stock. Partner stores list Aerosoft's products from shared, up-to-date product data, and their orders land in a single dashboard instead of being collected store by store. Fulfilment stays in one warehouse, so packing and delivery work the same way whichever store took the order.",
  },
  "sterlington-law": {
    chip: "WordPress",
    context: "Ghost Digital and Data · 2025 – present",
    headline: "Sterlington *Law*",
    standfirst:
      "A redesign on a custom WordPress theme the firm's own team can run, with faster image loading across an image-heavy site.",
    overview:
      "Sterlington Law is a client of Ghost Digital and Data, where I work as a web developer. I redesigned the site on a custom WordPress theme built with ACF, with some static pages in Elementor, and I have maintained and optimised it since.",
    challenge:
      "Before the redesign, the firm wanted a site its IT team and non-technical staff could manage themselves: updating content and making small changes without calling a developer each time. The old site also loaded images slowly, a real problem on a site built around photography and team portraits.",
    quote: "A site the team can run, *with images that load*.",
    solution: {
      intro: "The work came in four parts.",
      ordered: false,
      steps: [
        { title: "Editable theme", text: "A custom WordPress theme with ACF fields, so staff edit content in labelled fields instead of code; some static pages built in Elementor for visual editing." },
        { title: "Image optimisation", text: "Images resized, compressed and converted to WebP across the site, including the portrait-heavy Team page." },
        { title: "Cloudflare, CDN & caching", text: "Cloudflare in front of the site, serving images and static files from a CDN, with caching so repeat visits don't fetch everything again." },
        { title: "Lazy loading", text: "Images below the fold load only as they scroll into view, so the first screen appears sooner; slow loading (LCP) tracked down page by page, such as the Team page's loading issue." },
      ],
    },
    facts: {
      stack: ["WordPress", "ACF, custom theme", "Elementor", "Cloudflare (CDN, caching)", "WebP images", "Google Search Console"],
      role: "Web developer at Ghost Digital and Data",
      timeline: "2025 – present · ongoing maintenance",
      links: [{ label: "Live site", href: "https://sterlingtonlaw.com" }],
    },
    cover: { alt: "Sterlington Law home page", src: "sterlington-desktop.png" },
    visuals: [
      { caption: "Fig. 1 — Redesigned home page, in full", alt: "Sterlington Law redesigned home page: the legal and commercial excellence banner above Who We Are and the firm's rankings", src: "sterlington-desktop.png", video: true },
      { caption: "Fig. 2 — Team page", alt: "Sterlington Law Meet the Team page: an A–Z filter, a position filter and search above a grid of partner portraits with short biographies", src: "sterlington-team.png" },
      { caption: "Fig. 3 — Redesigned home page on a phone", alt: "Sterlington Law redesigned home page on a phone", src: "sterlington-mobile.jpg", video: "phone" },
    ],
    // Owner: Sterlington's videos run 5–6 s.
    videoSeconds: 6,
    results:
      "The firm's IT team and staff now update content and make small changes themselves, through ACF fields and Elementor, without waiting on a developer. Images, the heaviest part of the site, are converted to WebP, optimised, cached and served through Cloudflare's CDN, and lazy-loaded, so image-heavy pages such as the Team page no longer hold visitors up the way the old site did. From September to November 2026 I kept working on the home page's speed: I combined its many small stylesheets into a few files, made the banner image load first, removed unused plugins and scripts (requests fell from 98 to 77), tightened caching through Cloudflare and kept converting images to WebP.",
    // The owner's own work. Tiles 1–3: two GTmetrix home-page runs, before and
    // after the Sep–Nov 2026 work (page size not used: it went up). Tile 4: the
    // Aug 2026 fix, from the owner's report § 5 (the Team-page November GTmetrix
    // report has no "before", so it isn't used).
    stats: [
      { value: "71% → 91%", label: "GTmetrix Performance, homepage", note: "GTmetrix, Seattle, single run each", source: STERLINGTON_GTMETRIX },
      { value: "1.3 s → 0.85 s", label: "Largest Contentful Paint (LCP), homepage", note: "GTmetrix, Seattle, single run each", source: STERLINGTON_GTMETRIX },
      { value: "374 ms → 149 ms", label: "Total Blocking Time (TBT), homepage", note: "GTmetrix, Seattle, single run each", source: STERLINGTON_GTMETRIX },
      { value: "~3.7 s", label: "Display delay removed, Team page (Aug 2026 fix)", note: "For an affected visitor, single-location test", source: STERLINGTON_REPORT },
    ],
    statsApproval: { by: "Sterlington PLLC (client)", date: "2026-11-26" },
  },
} as const satisfies Record<ProjectSlug, CaseStudy>
