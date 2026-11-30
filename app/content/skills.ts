/**
 * Services (home, Story) and Skills (/about, D47). Plain data.
 * Only skills evidenced by the work (career-journey.md, the case-study
 * stacks) or tied to a role on the owner's LinkedIn, plus Bootstrap and MUI
 * (owner, 2026-10-28). Not listed yet (D13): GSAP, Three.js, R3F, Blender, GLSL.
 */

/** Tag colour: a discipline swatch, the neutral fill or the outline. */
export type Tag = "lime" | "cyan" | "amber" | "neutral" | "outline"

export type Service = { tag: Tag; tagLabel: string; title: string; text: string }

export const services = [
  {
    tag: "cyan",
    tagLabel: "WordPress",
    title: "Builds & redesigns",
    text: "Custom PHP themes with ACF, Elementor, WooCommerce stores and headless WordPress.",
  },
  {
    tag: "lime",
    tagLabel: "Front-End",
    title: "React & full-stack",
    text: "React and TypeScript interfaces, admin panels and dashboards on Supabase and Node.js back-ends.",
  },
  {
    tag: "amber",
    tagLabel: "Shopify",
    title: "Stores that ship",
    text: "Full store builds, custom-coded sections, filters and mega menus, product setup and fulfilment workflows.",
  },
  {
    tag: "outline",
    tagLabel: "All",
    title: "Care & maintenance",
    text: "Updates, image optimisation, SEO, Search Console, site restores.",
  },
] as const satisfies readonly Service[]

export type SkillGroup = { tag: Tag; label: string; items: string[] }

// /about → Skills (T-052, owner 2026-11-26): one row per platform, the hero
// globe's five categories and colours (CATEGORY_LABEL in HeroV2.tsx), most-used
// first. No Core / Comfortable / Familiar tiers: the stack depends on the
// project (Shopify work in Shopify, WordPress in WordPress, React or Next.js
// for apps).
export const skills = [
  {
    tag: "lime",
    label: "Front-end",
    items: ["React", "Next.js", "HTML", "CSS", "JavaScript", "TypeScript", "Sass", "Tailwind CSS", "Responsive design", "React Native", "Redux", "Bootstrap", "MUI", "shadcn/ui", "React Hook Form & Zod"],
  },
  {
    tag: "cyan",
    label: "WordPress",
    items: ["Custom themes", "Elementor", "PHP", "ACF", "WooCommerce", "Headless WordPress", "Plugins"],
  },
  {
    tag: "amber",
    label: "Shopify",
    items: ["Full store builds", "Liquid", "Theme customisation", "Custom sections & filters", "Mega menus", "Product setup", "Order fulfilment", "Payment gateways"],
  },
  {
    tag: "neutral",
    label: "Back-end",
    items: ["Supabase", "PostgreSQL & row-level security", "Data migrations", "Node.js", "Express.js", "REST APIs", "MySQL", "ASP.NET Core (one site rebuild)"],
  },
  {
    tag: "outline",
    label: "Tools & care",
    items: [
      "Image optimisation",
      "Technical SEO",
      "Google Search Console",
      "Performance / LCP",
      "UI/UX design",
      "Photoshop",
      "Illustrator",
      "Git (daily use)",
      "Webpack",
      "Python (scripting & automation)",
      "AI-assisted development: Claude Code, Cursor, Antigravity",
    ],
  },
] as const satisfies readonly SkillGroup[]

/**
 * "How to work with me" (T-070, D46), home Story after Services. The owner's
 * answers (2026-11-27): engagement types, the monthly care plan, live-call
 * hours. No price anywhere until O22 is decided.
 */
export const workWithMe = {
  heading: "How to work with me",
  paths: [
    {
      title: "Small businesses",
      text: "A fixed-price project, then an optional monthly care plan: WordPress or Shopify updates, backups, speed checks and security fixes.",
      link: { label: "My WordPress maintenance checklist", href: "/notes/wordpress-maintenance-checklist/" },
    },
    {
      title: "Agencies",
      text: "White-label builds: I build, and your agency owns the client.",
    },
  ],
  ways: { title: "Ways to work", items: ["Fixed-price projects", "Monthly retainer", "Hourly", "Agency white-label"] },
  // "Roughly": daylight saving moves the overlap by an hour (owner).
  hours: "Flexible schedule. Live calls roughly 2–10 pm Pakistan time (PKT, UTC+5): the UK and EU working day, and US East Coast mornings.",
} as const
