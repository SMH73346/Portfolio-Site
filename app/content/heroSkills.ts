/**
 * Home v2 skills globe (D43). Plain data — the 26 skills shown in the hero
 * sphere, each with its category, tier and a one-line description. No React and
 * no browser APIs; consumed by HeroV2 (step 5) and the pure helpers in
 * ~/lib/globe.ts. Content and tiers are the spec's (HERO_V2_SPEC.md §3).
 *
 * A separate dataset for the hero only; app/content/skills.ts drives the
 * /about Skills list, whose rows use these five categories (T-052).
 *
 * [VERIFY: owner to confirm every description line below before publishing.]
 * O21 (resolved 2026-11-25): the owner has used Next.js, Sass, Express.js and
 * Webpack; their lines are the drafts from the Phase 2 mockups, confirmed.
 */

/** Category id. The fill a tag gets is its category only (never importance);
 *  the category → fill/legend-label mapping lives with the component (step 5),
 *  not here. Text on every tag is ink. */
export type HeroSkillCategory = "fe" | "wp" | "sh" | "be" | "ot"

/** Visual tier: 1 largest (filled, hard shadow), 2 medium (filled), 3 smallest.
 *  Tablet and phone show tiers 1–2 only (12 of 26 tags). */
export type HeroSkillTier = 1 | 2 | 3

export type HeroSkill = {
  label: string
  category: HeroSkillCategory
  tier: HeroSkillTier
  /** One line shown in the caption on hover/focus. "" = no description (O21). */
  description: string
}

// Order matches the mocks' SK array so ported PTS coordinates (added with the
// component in step 5) line up by index.
export const heroSkills = [
  { label: "WordPress", category: "wp", tier: 1, description: "Custom themes and redesigns" },
  { label: "Shopify", category: "sh", tier: 1, description: "Full store builds and custom sections" },
  { label: "Next.js", category: "fe", tier: 1, description: "React with routing and server rendering" },
  { label: "React", category: "fe", tier: 1, description: "Admin panels and dashboards" },
  { label: "Elementor", category: "wp", tier: 1, description: "Static pages on Sterlington Law" },
  { label: "HTML", category: "fe", tier: 1, description: "Semantic, responsive pages" },
  { label: "CSS", category: "fe", tier: 2, description: "Responsive layouts" },
  { label: "Sass", category: "fe", tier: 2, description: "Structured, reusable stylesheets" },
  { label: "JavaScript", category: "fe", tier: 2, description: "Interactive front-ends and Shopify sections" },
  { label: "TypeScript", category: "fe", tier: 2, description: "Typed React interfaces" },
  { label: "PHP", category: "wp", tier: 2, description: "Custom WordPress themes" },
  { label: "ACF", category: "wp", tier: 2, description: "Content the client's team can edit" },
  { label: "Supabase", category: "be", tier: 3, description: "Back-end of the ZCS work-order portal" },
  { label: "PostgreSQL", category: "be", tier: 3, description: "Row-level security per region" },
  { label: "Data migrations", category: "be", tier: 3, description: "One head office to multi-region" },
  { label: "Node.js", category: "be", tier: 3, description: "Dropshipping order dashboard" },
  { label: "Express.js", category: "be", tier: 3, description: "REST APIs on Node.js" },
  { label: "Image optimisation", category: "ot", tier: 3, description: "WebP and lazy loading" },
  { label: "Technical SEO", category: "ot", tier: 3, description: "Search visibility for client sites" },
  { label: "Google Search Console", category: "ot", tier: 3, description: "Monitoring an image-heavy site" },
  { label: "UI/UX design", category: "ot", tier: 3, description: "Planned and designed the ZCS portal" },
  { label: "Photoshop", category: "ot", tier: 3, description: "Graphic design since 2020" },
  { label: "Illustrator", category: "ot", tier: 3, description: "Graphic design since 2020" },
  { label: "Git", category: "ot", tier: 3, description: "Daily use" },
  { label: "Webpack", category: "ot", tier: 3, description: "Bundling front-end builds" },
  { label: "Python", category: "ot", tier: 3, description: "Scripting and automation" },
] as const satisfies readonly HeroSkill[]

/** A skill's exact name on the globe (T-074: projects list theirs with these). */
export type HeroSkillLabel = (typeof heroSkills)[number]["label"]
