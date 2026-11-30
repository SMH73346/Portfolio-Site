/**
 * Testimonials (T-065). Plain data.
 *
 * Owner rule (2026-11-26): a quote is shown only if the person quoted gave
 * WRITTEN permission to publish it; record that permission and its date
 * here. A quote without it is never rendered (`publishable`), and
 * tools/checks/static.mjs fails if one reaches a page.
 *
 * Never invent or paraphrase a quote: the words are the person's own, as
 * sent. Empty until the owner supplies quotes with permission.
 */
import type { ProjectSlug } from "./caseStudies"
import type { ShortNoteSlug } from "./shortNotes"

export type Testimonial = {
  /** The person's own words, unedited. */
  quote: string
  name: string
  role: string
  company: string
  /** The case study or case note it belongs to; it's shown there. */
  project?: ProjectSlug | ShortNoteSlug
  /** Also shown on the home page, under Work (at most 2 are). */
  home?: boolean
  /** Written permission from the person quoted: how it was given (e.g. "email"), and when (YYYY-MM-DD). */
  permission: { written: boolean; via: string; date: string }
}

export const testimonials: readonly Testimonial[] = []

/** Only quotes with written, dated permission are ever shown. */
export function publishable(t: Testimonial): boolean {
  return t.permission.written === true && /^\d{4}-\d{2}-\d{2}$/.test(t.permission.date) && t.permission.via.trim() !== ""
}

export function testimonialsFor(project: string): Testimonial[] {
  return testimonials.filter((t) => t.project === project && publishable(t))
}

/** Home page, under Work: at most 2. */
export function homeTestimonials(): Testimonial[] {
  return testimonials.filter((t) => t.home && publishable(t)).slice(0, 2)
}
