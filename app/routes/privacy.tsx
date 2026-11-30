import type { Route } from "./+types/privacy"
import { privacyPage, site } from "~/content/site"
import { seo } from "~/lib/seo"

// /privacy/ (owner, 2026-11-09): plain-words privacy notice for the contact
// form, analytics and hosting. Prerendered, linked from the footer, noindex and
// out of the sitemap (it's not a page anyone searches for).

export function meta({}: Route.MetaArgs) {
  return seo({
    title: `Privacy — ${site.name}`,
    description: `What ${site.name}'s portfolio collects: the contact form, cookie-free analytics and hosting.`,
    path: "/privacy/",
    noindex: true,
  })
}

export default function Privacy() {
  return (
    <div className="flex flex-col px-gutter pt-10 pb-section lg:pt-14">
      <header className="flex flex-col gap-3.5 border-b border-ink pb-4 lg:gap-6 lg:pb-6">
        <h1 className="text-display">
          {privacyPage.heading.lead} <em>{privacyPage.heading.em}</em>
        </h1>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <p className="max-w-160 text-pretty lg:text-lede">{privacyPage.intro}</p>
          <p className="font-mono text-label text-caption uppercase">Updated {privacyPage.updated}</p>
        </div>
      </header>
      <div className="flex max-w-160 flex-col gap-10 pt-10 lg:pt-14">
        {privacyPage.sections.map((s, i) => (
          <section key={s.title} aria-labelledby={`privacy-${i}`} className="flex flex-col gap-3">
            <h2 id={`privacy-${i}`} className="font-display text-subtitle lg:text-title">
              {s.title}
            </h2>
            {s.body.map((p) => (
              <p key={p} className="text-pretty">
                {p}
              </p>
            ))}
          </section>
        ))}
        <section aria-labelledby="privacy-contact" className="flex flex-col gap-3">
          <h2 id="privacy-contact" className="font-display text-subtitle lg:text-title">
            Contact
          </h2>
          <p>
            <a href={`mailto:${site.email}`} className="inline-flex min-h-6 items-center">
              <span className="ld">{site.email}</span>
            </a>
          </p>
        </section>
      </div>
    </div>
  )
}
