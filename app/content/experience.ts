import type { Discipline } from "./projects"

/**
 * Story → Experience: the timeline and the career chart (O1b:
 * "one column = one month, height = presence only"). Plain data.
 * Source: docs/project-memory/private/career-journey.md ("Timeline").
 * Dates are months (1–12). `end: null` = present (site.asOf).
 */

export type Track = "employment" | "contract" | "freelance"
export type YearMonth = { year: number; month: number }

export type Role = {
  org: string
  role: string
  track: Track
  start: YearMonth
  end: YearMonth | null
  /** As shown in the timeline row. */
  dates: string
  disciplines: Discipline[]
  /** Visible note for unconfirmed details. */
  verify?: string
}

/** Newest first, as in the design. */
export const roles = [
  {
    org: "Ghost Digital and Data",
    role: "Web Developer",
    track: "employment",
    start: { year: 2025, month: 8 },
    end: null,
    dates: "Aug 2025 – present",
    disciplines: ["wordpress", "front-end", "shopify"],
  },
  {
    org: "Zarrar Cooling Services",
    role: "Freelance — full-stack, solo",
    track: "freelance",
    start: { year: 2025, month: 7 },
    end: null,
    dates: "Jul 2025 – present",
    disciplines: ["front-end"],
  },
  {
    org: "Aerosoft Studio",
    role: "Shopify Developer (contract)",
    track: "contract",
    start: { year: 2025, month: 6 },
    end: { year: 2025, month: 8 },
    dates: "Jun – Aug 2025",
    disciplines: ["shopify"],
  },
  {
    org: "Toiyabe",
    role: "Freelance — React",
    track: "freelance",
    start: { year: 2024, month: 3 },
    end: { year: 2024, month: 4 },
    dates: "Mar – Apr 2024",
    disciplines: ["front-end"],
  },
  {
    org: "Axie Consulting",
    role: "Junior Front-End → Front-End & WordPress Developer",
    track: "employment",
    start: { year: 2023, month: 3 },
    end: { year: 2025, month: 4 },
    dates: "Mar 2023 – Apr 2025",
    disciplines: ["front-end", "wordpress"],
  },
] as const satisfies readonly Role[]

/** Before the professional roles: shown as a dotted lead-in on the chart, not as a role. */
export const selfDirected = {
  label: "Self-taught: WordPress, HTML, CSS, JavaScript",
  // "mid-2021" in the source; June is the chart's approximation.
  start: { year: 2021, month: 6 },
  end: { year: 2023, month: 2 },
} as const

export const experience = {
  tagline: "Building for the web since 2021.",
  chartStart: { year: 2021, month: 1 },
  trackLabels: { employment: "Employment", contract: "Contract", freelance: "Freelance" },
} as const
