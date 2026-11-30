import type { Route } from "./+types/cv"
import { Button } from "~/components/ui/button"
import { cv, cvPage } from "~/content/cv"
import { site } from "~/content/site"
import { seo } from "~/lib/seo"

// /cv (T-072): the CV as a page, from the same source as the PDF
// (app/content/cv.ts). Page header as on /about, then one paper sheet:
// Summary, Experience, Skills, Education, Certificates. A calm reading page:
// no entrance motion. No phone number (D35). Indexed (owner's default).

const title = `CV — ${site.name}`

export function meta({}: Route.MetaArgs) {
  return seo({ title, description: cvPage.description, path: "/cv/" })
}

function Label({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="border-b border-rule pb-2 font-mono text-label font-medium text-caption uppercase">
      {children}
    </h2>
  )
}

function Dates({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-label whitespace-nowrap text-caption">{children}</p>
}

export default function Cv() {
  return (
    <div className="flex flex-col gap-10 px-gutter pt-10 pb-section lg:gap-14 lg:pt-14">
      <header className="flex flex-col gap-5 border-b border-ink pb-5 lg:flex-row lg:items-end lg:justify-between lg:pb-7">
        <div className="flex flex-col gap-3 lg:gap-4">
          <h1 className="text-display">
            {cvPage.heading.lead} <em>{cvPage.heading.em}</em>
          </h1>
          <p className="text-lede">
            {cv.name} · {cv.role.lead} <em className="font-display">{cv.role.em}</em>
          </p>
        </div>
        <div className="flex flex-col gap-2 lg:items-end">
          <Button asChild size="lg" className="self-start lg:self-end">
            <a href={cv.pdf.href} download>
              {cv.pdf.label} <span aria-hidden="true">↓</span>
            </a>
          </Button>
          <p className="font-mono text-label text-caption">{cv.availability}</p>
        </div>
      </header>

      <article aria-labelledby="cv-summary" className="flex flex-col gap-10 bg-paper-raised p-6 shadow-sheet lg:gap-12 lg:p-12">
        <section aria-labelledby="cv-summary" className="flex flex-col gap-3">
          <Label id="cv-summary">Summary</Label>
          <p className="max-w-3xl text-pretty lg:text-lede">{cv.summary}</p>
          <p className="flex flex-wrap gap-x-6 font-mono text-label">
            <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center lg:min-h-6">
              <span className="ld">{site.email}</span>
            </a>
            {site.profiles.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center lg:min-h-6">
                <span className="ld">{l.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </p>
        </section>

        <section aria-labelledby="cv-experience" className="flex flex-col gap-3">
          <Label id="cv-experience">Experience</Label>
          <div className="flex flex-col gap-7">
            {cv.experience.map((j) => (
              <div key={`${j.title}-${"org" in j ? j.org : ""}`} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <h3 className="font-display text-subtitle">
                    {j.title}
                    {"org" in j && <span className="font-sans text-body font-medium"> · {j.org}</span>}
                  </h3>
                  {"dates" in j && <Dates>{j.dates}</Dates>}
                </div>
                {"stack" in j && <p className="font-mono text-label text-caption">{j.stack}</p>}
                <ul className="flex max-w-3xl list-disc flex-col gap-1 pl-5 text-pretty">
                  {j.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="cv-skills" className="flex flex-col gap-3">
          <Label id="cv-skills">Skills</Label>
          <dl className="grid gap-x-5 gap-y-2 sm:grid-cols-skills">
            {cv.skills.map((s) => (
              <div key={s.label} className="contents">
                <dt className="font-mono text-label text-caption uppercase max-sm:mt-2">{s.label}</dt>
                <dd className="text-pretty">{s.items}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          {(
            [
              ["cv-education", "Education", cv.education],
              ["cv-certificates", "Certificates", cv.certificates],
            ] as const
          ).map(([id, label, entries]) => (
            <section key={id} aria-labelledby={id} className="flex flex-col gap-3">
              <Label id={id}>{label}</Label>
              <ul className="flex flex-col gap-3">
                {entries.map((e) => (
                  <li key={e.title} className="flex flex-col gap-0.5">
                    <p className="text-pretty">
                      <span className="font-medium">{e.title}</span> — {e.org}
                    </p>
                    <Dates>{e.dates}</Dates>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </div>
  )
}
