import * as React from "react"
import { data, Link } from "react-router"

import type { Route } from "./+types/work.$slug"
import { ResultStats } from "~/components/folio/ResultStats"
import { ScrollVideo, hasVideo } from "~/components/folio/ScrollVideo"
import { Shot } from "~/components/folio/Shot"
import { Testimonials } from "~/components/folio/Testimonials"
import { Badge } from "~/components/ui/badge"
import { caseStudies, type CaseStudy, type ProjectSlug } from "~/content/caseStudies"
import { getProject, industries, projects, workIndex, type Project } from "~/content/projects"
import { getShortNote, shortNotes, type ShortNote } from "~/content/shortNotes"
import { testimonialsFor } from "~/content/testimonials"
import type { VideoKey } from "~/content/videos"
import { disciplines, site } from "~/content/site"
import { seo } from "~/lib/seo"
import { cn } from "~/lib/utils"

// A full case study, or a short case note (T-064) on the same route.
function loadProject(slug: string) {
  const project = getProject(slug)
  if (project) return { kind: "case" as const, project }
  const note = getShortNote(slug)
  if (note) return { kind: "short" as const, note }
  throw data("Case study not found", { status: 404 })
}

// Runs at build time for every prerendered slug.
export function loader({ params }: Route.LoaderArgs) {
  return loadProject(params.slug)
}

// Client-side navigations resolve from the bundled content module, so no
// `.data` request is needed and unknown slugs still produce a 404.
export function clientLoader({ params }: Route.ClientLoaderArgs) {
  return loadProject(params.slug)
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Not found — ${site.name}` }, { name: "robots", content: "noindex" }]
  if (loaderData.kind === "short") {
    const { note } = loaderData
    return seo({ title: `${note.title} — case note — ${site.name}`, description: note.standfirst, path: `/work/${note.slug}/`, type: "article" })
  }
  const { project } = loaderData
  // The standfirst, not the summary: it carries no [VERIFY] markers.
  return seo({
    title: `${project.title} — case study — ${site.name}`,
    description: caseStudies[project.slug as ProjectSlug].standfirst,
    path: `/work/${project.slug}/`,
    type: "article",
  })
}

// Case-study long-read (FOLIO.dc.html CASE STUDY; T-015, O10). Under the
// site masthead (owner, 2026-10-23): "← All work", then chip + context,
// title, standfirst, the cover, Overview · Challenge · My role (pull quote) ·
// Solution, the facts (Stack / Role / Timeline / Links), the solution boxes,
// Visuals, Results, and previous / next. 1440: the design's grid (indent |
// text | facts); below lg one column with the facts as a 2-column block
// under the standfirst, as in the 375 frame — same content at every size
// (owner, 2026-10-23). Calm reading page: no entrance motion; links draw
// their line on hover / focus. No publication labels (D24): headings are
// plain, no section numbers or "Feature A".

const disciplineOf: Record<string, (typeof disciplines)[number]> = Object.fromEntries(disciplines.map((d) => [d.id, d]))
const swatchClass = { lime: "swatch-lime", cyan: "swatch-cyan", amber: "swatch-amber" } as const

/** Text with `*italic*` words. */
function Em({ text }: { text: string }) {
  return (
    <>
      {text.split("*").map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <React.Fragment key={i}>{part}</React.Fragment>))}
    </>
  )
}

function Label({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-mono text-label font-medium text-caption uppercase">
      {children}
    </h2>
  )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-6 items-center self-start">
      <span className="ld">{children}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

type FactsData = { stack: readonly string[]; role: string; timeline?: string; links: readonly { label: string; href?: string }[] }

/** The page's industry (T-069), from the /work index row that links to it. */
function industryOf(slug: string): string | undefined {
  const row = workIndex.find((r) => ("caseStudy" in r && r.caseStudy === slug) || ("shortNote" in r && r.shortNote === slug))
  return row && "industry" in row ? industries[row.industry] : undefined
}

/** Stack / Role / Timeline / Links: under the standfirst on phones (2 columns), the sidebar at lg. */
function Facts({ facts, title, industry }: { facts: FactsData; title: string; industry?: string }) {
  const rows = [
    ...(industry ? [{ label: "Industry", items: [<span key="industry">{industry}</span>] }] : []),
    { label: "Stack", items: facts.stack.map((s) => <span key={s}>{s}</span>) },
    { label: "Role", items: [<span key="role">{facts.role}</span>] },
    ...(facts.timeline ? [{ label: "Timeline", items: [<span key="timeline">{facts.timeline}</span>] }] : []),
    {
      label: "Links",
      items: facts.links.map((l) =>
        l.href ? (
          <ExternalLink key={l.label} href={l.href}>
            {l.label}
            <span className="sr-only">: {title}</span>
          </ExternalLink>
        ) : (
          <span key={l.label}>{l.label}</span>
        ),
      ),
    },
  ]
  return (
    <aside aria-label="Project facts" className="lg:col-start-4 lg:row-start-3 lg:self-start">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-ink py-3 text-body-sm sm:grid-cols-4 lg:flex lg:flex-col lg:gap-0 lg:border-b-0 lg:py-0 lg:pt-3.5 lg:text-body">
        {rows.map((f) => (
          <div key={f.label} className="flex min-w-0 flex-col gap-1 lg:gap-1.5 lg:border-t lg:border-rule lg:py-3.5 lg:first:border-t-0 lg:first:pt-0">
            <dt className="font-mono text-micro text-caption uppercase">{f.label}</dt>
            <dd className="flex flex-col gap-0.5 text-pretty">{f.items}</dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

/** The framed cover (T-062): 4:3 on phones and tablets, the 16:5 header from lg; each slot has its image's ratio. */
function Cover({ slug }: { slug: string }) {
  return (
    <div className="bg-paper-raised p-3 shadow-sheet lg:col-span-full lg:row-start-2 lg:p-5">
      <Shot
        image={`work/${slug}/cover`}
        sizes="calc(100vw - 3.75rem)"
        priority
        art={{ image: `work/${slug}/header`, media: "(width >= 64rem)", sizes: "calc(100vw - 7.5rem)" }}
        className="aspect-4/3 lg:aspect-16/5"
      />
    </div>
  )
}

function BackLink() {
  return (
    <p>
      <Link to="/work/" className="inline-flex min-h-11 items-center font-medium">
        <span aria-hidden="true">←</span>&nbsp;<span className="ld">All work</span>
      </Link>
    </p>
  )
}

export default function WorkPage({ loaderData }: Route.ComponentProps) {
  return loaderData.kind === "short" ? <ShortCase note={loaderData.note} /> : <CaseStudy project={loaderData.project} />
}

function CaseStudy({ project }: { project: Project }) {
  const slug = project.slug as ProjectSlug
  const c: CaseStudy = caseStudies[slug]
  const d = disciplineOf[project.disciplines[0]!]!
  const at = projects.findIndex((p) => p.slug === slug)
  const prev = projects[(at - 1 + projects.length) % projects.length]!
  const next = projects[(at + 1) % projects.length]!
  const Steps = c.solution.ordered ? "ol" : "ul"
  return (
    <article aria-labelledby="case-title" className="px-gutter pt-3 pb-section lg:pt-6">
      <BackLink />

      <div className="mt-4 grid gap-y-8 lg:mt-8 lg:grid-cols-case lg:gap-y-14">
        <header className="flex flex-col gap-4 lg:col-span-full lg:gap-5">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Badge variant={d.swatch} size="sm">
              {c.chip}
            </Badge>
            <span className="font-mono text-label text-caption">{c.context}</span>
            {project.permission === "pending" && <span className="font-mono text-micro text-caption uppercase">· Permission pending</span>}
          </p>
          <h1 id="case-title" className="text-display">
            <Em text={c.headline} />
          </h1>
          <p className="max-w-205 font-display text-subtitle text-pretty">{c.standfirst}</p>
        </header>

        <Facts facts={c.facts} title={project.title} industry={industryOf(slug)} />

        <Cover slug={slug} />

        <div className="flex flex-col gap-10 text-read lg:col-start-2 lg:row-start-3 lg:gap-11">
          <section aria-labelledby="case-overview" className="flex flex-col gap-3">
            <Label id="case-overview">Overview</Label>
            <p className="drop-cap text-pretty">{c.overview}</p>
          </section>
          <section aria-labelledby="case-challenge" className="flex flex-col gap-3">
            <Label id="case-challenge">Challenge</Label>
            <p className="text-pretty">{c.challenge}</p>
          </section>
          <section aria-labelledby="case-role" className="flex flex-col gap-3 border-y-2 border-ink py-4 lg:gap-4 lg:py-7">
            <Label id="case-role">My role</Label>
            <p className="font-display text-title text-pretty">
              “<Em text={c.quote} />”
            </p>
          </section>
          <section aria-labelledby="case-solution" className="flex flex-col gap-3 lg:gap-5">
            <Label id="case-solution">Solution{c.solution.heading ? ` — ${c.solution.heading}` : ""}</Label>
            <p className="text-pretty">{c.solution.intro}</p>
          </section>
        </div>

        <Steps
          aria-label={c.solution.ordered ? "Steps" : "Parts of the work"}
          className="grid border-t border-l border-ink md:grid-cols-2 lg:col-start-2 lg:col-end-5 lg:row-start-4 lg:grid-cols-4"
        >
          {c.solution.steps.map((s, i) => {
            const last = i === c.solution.steps.length - 1
            return (
              <li
                key={s.title}
                className={cn(
                  "flex flex-col gap-1 border-r border-b border-ink p-3.5 lg:gap-2.5 lg:p-5.5",
                  // The last step of a real sequence carries the discipline fill (design: lime).
                  c.solution.ordered && last ? swatchClass[d.swatch] : "bg-paper-raised",
                )}
              >
                {c.solution.ordered && (
                  <span className="font-mono text-label">
                    Step {i + 1}
                    {!last && (
                      <span aria-hidden="true">
                        {" "}
                        <span className="lg:hidden">↓</span>
                        <span className="max-lg:hidden">→</span>
                      </span>
                    )}
                  </span>
                )}
                <h3 className="font-display text-subtitle">{s.title}</h3>
                <p className="text-body-sm text-pretty">{s.text}</p>
              </li>
            )
          })}
        </Steps>

        <div className="flex flex-col gap-10 text-read lg:col-start-2 lg:col-end-5 lg:row-start-5 lg:gap-11">
          <section aria-labelledby="case-visuals" className="flex flex-col gap-3">
            <Label id="case-visuals">Visuals</Label>
            <div className="grid gap-5 sm:grid-cols-2">
              {c.visuals.map((v, i) => (
                <figure key={v.caption} className="flex flex-col gap-2">
                  {/* T-078: a figure marked `video` plays its full-page scroll (its still is the poster). */}
                  {v.video && hasVideo(`work/${slug}/fig-${i + 1}-video`) ? (
                    <ScrollVideo
                      still={`work/${slug}/fig-${i + 1}`}
                      video={`work/${slug}/fig-${i + 1}-video` as VideoKey}
                      sizes="(width >= 64rem) calc(45vw - 3rem), (width >= 40rem) calc(50vw - 2.5rem), calc(100vw - 2.5rem)"
                      label={`the full ${project.title} home page${v.video === "phone" ? " on a phone" : ""}`}
                      className="border border-rule"
                    />
                  ) : (
                    <Shot image={`work/${slug}/fig-${i + 1}`} sizes="(width >= 64rem) calc(45vw - 3rem), (width >= 40rem) calc(50vw - 2.5rem), calc(100vw - 2.5rem)" className="aspect-16/10 border border-rule" />
                  )}
                  <figcaption className="font-mono text-label text-caption">{v.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
          <section aria-labelledby="case-results" className="flex flex-col gap-3">
            <Label id="case-results">Results</Label>
            {/* Sourced, client-approved numbers (T-063); nothing when a study has none. */}
            <ResultStats stats={c.stats} approved={!!c.statsApproval} />
            <p className="max-w-175 text-pretty">{c.results}</p>
          </section>
          {/* T-065: this project's client quotes with written permission; nothing until then. */}
          <Testimonials list={testimonialsFor(slug)} id="case-quotes" heading={(id) => <Label id={id}>In their words</Label>} />
        </div>

        <nav aria-label="More case studies" className="grid border-t-2 border-ink sm:grid-cols-2 lg:col-span-full lg:row-start-6">
          {[
            { p: prev, dir: "Previous", cls: "max-sm:border-b max-sm:border-rule sm:border-r sm:border-ink sm:pr-6" },
            { p: next, dir: "Next", cls: "sm:items-end sm:pl-6 sm:text-right" },
          ].map(({ p, dir, cls }) => (
            <Link key={dir} to={`/work/${p.slug}/`} className={cn("flex flex-col gap-1 py-4 lg:py-7", cls)}>
              <span className="font-mono text-label text-caption uppercase">
                {dir === "Previous" && <span aria-hidden="true">← </span>}
                {dir} · {disciplineOf[p.disciplines[0]]!.label}
                {dir === "Next" && <span aria-hidden="true"> →</span>}
              </span>
              <span className="font-display text-title">
                <span className="ld ld-bare">{p.title}</span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </article>
  )
}

// Short case note (T-064): the case-study page at half length. Header, the
// framed cover, the facts, "What I did", two figures (a phone capture sits in
// a narrow column beside the desktop one) and the result when there is one;
// previous / next run through the short notes. Same grid as the long read.
function ShortCase({ note }: { note: ShortNote }) {
  const d = disciplineOf[note.disciplines[0]!]!
  const at = shortNotes.findIndex((n) => n.slug === note.slug)
  const prev = shortNotes[(at - 1 + shortNotes.length) % shortNotes.length]!
  const next = shortNotes[(at + 1) % shortNotes.length]!
  const phone = note.figures.some((f) => f.shape === "phone")
  return (
    <article aria-labelledby="case-title" className="px-gutter pt-3 pb-section lg:pt-6">
      <BackLink />

      <div className="mt-4 grid gap-y-8 lg:mt-8 lg:grid-cols-case lg:gap-y-14">
        <header className="flex flex-col gap-4 lg:col-span-full lg:gap-5">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Badge variant={d.swatch} size="sm">
              {note.chip}
            </Badge>
            <span className="font-mono text-label text-caption">{note.context}</span>
          </p>
          <h1 id="case-title" className="text-display">
            <Em text={note.headline} />
          </h1>
          <p className="max-w-205 font-display text-subtitle text-pretty">{note.standfirst}</p>
        </header>

        <Facts facts={note.facts} title={note.title} industry={industryOf(note.slug)} />

        <Cover slug={note.slug} />

        <div className="flex flex-col gap-10 text-read lg:col-start-2 lg:row-start-3 lg:gap-11">
          <section aria-labelledby="case-did" className="flex flex-col gap-3">
            <Label id="case-did">What I did</Label>
            <p className="text-pretty">{note.did.intro}</p>
            {note.did.points && (
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-pretty">
                {note.did.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="case-visuals" className="flex flex-col gap-3">
            <Label id="case-visuals">Visuals</Label>
            <div className={cn("grid gap-5", phone ? "sm:grid-cols-4" : "sm:grid-cols-2")}>
              {note.figures.map((f, i) => {
                const isPhone = f.shape === "phone"
                return (
                  <figure key={f.caption} className={cn("flex flex-col gap-2", phone && (isPhone ? "sm:col-span-1" : "sm:col-span-3"))}>
                    <Shot
                      image={`work/${note.slug}/fig-${i + 1}`}
                      sizes={
                        isPhone
                          ? "(width >= 80rem) 158px, (width >= 64rem) 12vw, (width >= 40rem) calc(25vw - 1.25rem), calc(50vw - 1.25rem)"
                          : phone
                            ? "(width >= 80rem) 518px, (width >= 64rem) 38vw, (width >= 40rem) calc(75vw - 3.5rem), calc(100vw - 2.5rem)"
                            : "(width >= 80rem) 338px, (width >= 64rem) 25vw, (width >= 40rem) calc(50vw - 2.5rem), calc(100vw - 2.5rem)"
                      }
                      className={cn("border border-rule", isPhone ? "aspect-3/4 max-sm:mx-auto max-sm:w-1/2" : "aspect-16/10")}
                    />
                    <figcaption className="font-mono text-label text-caption">{f.caption}</figcaption>
                  </figure>
                )
              })}
            </div>
          </section>
          {note.result && (
            <section aria-labelledby="case-results" className="flex flex-col gap-3">
              <Label id="case-results">Result</Label>
              <p className="max-w-175 text-pretty">{note.result}</p>
            </section>
          )}
          <Testimonials list={testimonialsFor(note.slug)} id="case-quotes" heading={(id) => <Label id={id}>In their words</Label>} />
        </div>

        <nav aria-label="More case notes" className="grid border-t-2 border-ink sm:grid-cols-2 lg:col-span-full lg:row-start-4">
          {[
            { n: prev, dir: "Previous", cls: "max-sm:border-b max-sm:border-rule sm:border-r sm:border-ink sm:pr-6" },
            { n: next, dir: "Next", cls: "sm:items-end sm:pl-6 sm:text-right" },
          ].map(({ n, dir, cls }) => (
            <Link key={dir} to={`/work/${n.slug}/`} className={cn("flex flex-col gap-1 py-4 lg:py-7", cls)}>
              <span className="font-mono text-label text-caption uppercase">
                {dir === "Previous" && <span aria-hidden="true">← </span>}
                {dir} · {disciplineOf[n.disciplines[0]!]!.label}
                {dir === "Next" && <span aria-hidden="true"> →</span>}
              </span>
              <span className="font-display text-title">
                <span className="ld ld-bare">{n.title}</span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </article>
  )
}
