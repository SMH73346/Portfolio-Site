import type { Route } from "./+types/about"
import { aboutPage, site } from "~/content/site"
import { aboutJsonLd, seo } from "~/lib/seo"
import { Certificates } from "~/sections/Certificates"
import { AboutCard, HowIWork, SkillsCard } from "~/sections/Story"

// /about (T-057, D47; design reference/design/phase-2/about.html, approved
// 2026-11-25): the page header as on /work, then the full About text (full
// width, no label or heading), Skills and How I work, reusing Story's parts
// with their headings one level up, then Certificates (D48, T-060).

const title = `${aboutPage.heading.lead} ${aboutPage.heading.em} — ${site.name}`

export function meta({}: Route.MetaArgs) {
  return [...seo({ title, description: aboutPage.description, path: "/about/" }), aboutJsonLd(title)]
}

export default function About() {
  return (
    <div className="flex flex-col gap-14 px-gutter pt-10 pb-section lg:gap-16 lg:pt-14">
      <header className="flex flex-col gap-3 border-b border-ink pb-5 lg:gap-5 lg:pb-7">
        <h1 className="text-display">
          {aboutPage.heading.lead} <em>{aboutPage.heading.em}</em>
        </h1>
      </header>
      <AboutCard variant="page" />
      <SkillsCard />
      <HowIWork />
      <Certificates />
    </div>
  )
}
