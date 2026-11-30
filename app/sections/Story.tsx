import * as React from "react"
import { Link } from "react-router"

import { CareerChart } from "~/components/folio/CareerChart"
import { Picture, hasImage } from "~/components/folio/Picture"
import { PrintHeading, PrintRule } from "~/components/folio/PrintHeading"
import { Badge } from "~/components/ui/badge"
import { howIWork } from "~/content/process"
import { experience, roles } from "~/content/experience"
import { about, disciplines, site } from "~/content/site"
import { services, skills, workWithMe } from "~/content/skills"
import { useInView } from "~/lib/useInView"
import { cn } from "~/lib/utils"

// Story (FOLIO.dc.html, 1440 + 375; home order D47, design approved
// 2026-11-25): spreads printed on paper sheets, each laid down on entry
// (st-card). On home: About → Experience → Services (full width). Skills and
// How I work live on /about (T-057), where their headings are h2 under the
// page's h1; AboutCard is shared ("short" here, the full text on /about).

type Level = 2 | 3

const spreadBase = "flex flex-col gap-6 p-6 lg:p-12"
const labelText = "font-mono text-label text-caption uppercase"

function SpreadHeading({ id, level = 3, children }: { id: string; level?: Level; children: React.ReactNode }) {
  const H = level === 2 ? "h2" : "h3"
  return (
    <H id={id} className={labelText}>
      {children}
    </H>
  )
}

const disciplineOf = Object.fromEntries(disciplines.map((d) => [d.id, d]))

// D: when the How I work rule (--ease-rule, 700 ms) reaches each step.
const stepAt = [0, 105, 184, 266, 373]

export function Story() {
  const head = useInView<HTMLElement>()
  // B: each card is laid down on entry (About, Experience, Services, How to work with me).
  const expCard = useInView<HTMLElement>()
  const servicesCard = useInView<HTMLElement>()
  const workCard = useInView<HTMLElement>()
  return (
    <section id="story" aria-labelledby="story-title" className="px-gutter py-section">
      <header ref={head} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-3.5">
        <PrintHeading id="story-title" className="text-headline" text="The *story* so far" />
        <PrintRule />
      </header>

      <div className="mt-10 flex flex-col gap-10 lg:mt-14 lg:gap-14">
        <AboutCard variant="short" />

        {/* Experience (full width) */}
        <article
          ref={expCard}
          aria-labelledby="spread-experience"
          className={cn(spreadBase, "gap-8 bg-paper-raised shadow-sheet st-card")}
        >
          <div className="st-in flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <SpreadHeading id="spread-experience">Experience</SpreadHeading>
            <p className="font-mono text-label">{experience.tagline}</p>
          </div>

          <div style={{ "--j": 1 } as React.CSSProperties} className="st-in">
            <CareerChart />
          </div>

          <ol style={{ "--j": 2 } as React.CSSProperties} className="st-in flex flex-col">
            {roles.map((r) => (
              <li
                key={r.org}
                className={cn(
                  "grid gap-1 border-t border-rule py-4 lg:grid-cols-timeline lg:items-baseline lg:gap-6",
                  r.track === "freelance" && "max-lg:ml-4"
                )}
              >
                <p className="font-mono text-label">
                  {r.dates}
                  <span className="text-caption lg:hidden"> · {experience.trackLabels[r.track]}</span>
                </p>
                <p className="font-mono text-micro text-caption uppercase max-lg:hidden">
                  {experience.trackLabels[r.track]}
                </p>
                <div>
                  <p className="font-display text-subtitle">{r.role}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                  <p className="font-medium">{r.org}</p>
                  <ul aria-label="Disciplines" className="flex flex-wrap gap-1.5">
                    {r.disciplines.map((d) => (
                      <li key={d}>
                        <Badge variant={disciplineOf[d]!.swatch} size="sm">
                          {disciplineOf[d]!.label}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </article>

        {/* Services, full width now that Skills is on /about (D47). */}
        <article
          ref={servicesCard}
          aria-labelledby="spread-services"
          className={cn(spreadBase, "gap-7 bg-paper-raised shadow-sheet st-card")}
        >
          <div className="st-in">
            <SpreadHeading id="spread-services">Services</SpreadHeading>
          </div>
          <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s, i) => (
              <li key={s.title} style={{ "--j": i + 1 } as React.CSSProperties} className="st-in flex flex-col gap-2 border-t border-ink pt-3">
                <Badge variant={s.tag} size="sm">
                  {s.tagLabel}
                </Badge>
                <h4 className="font-display text-subtitle">{s.title}</h4>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
        </article>

        {/* How to work with me (T-070): the paths for small businesses and
            agencies, the ways to work, and the hours. No prices (O22). */}
        <article
          ref={workCard}
          aria-labelledby="spread-work-with-me"
          className={cn(spreadBase, "gap-7 bg-paper-raised shadow-sheet st-card")}
        >
          <div className="st-in">
            <SpreadHeading id="spread-work-with-me">{workWithMe.heading}</SpreadHeading>
          </div>
          <div className="grid gap-7 lg:grid-cols-3">
            {workWithMe.paths.map((p, i) => (
              <div key={p.title} style={{ "--j": i + 1 } as React.CSSProperties} className="st-in flex flex-col gap-2 border-t border-ink pt-3">
                <h4 className="font-display text-subtitle">{p.title}</h4>
                <p className="text-pretty">{p.text}</p>
                {"link" in p && (
                  <Link to={p.link.href} className="inline-flex min-h-11 items-center self-start font-mono text-label lg:min-h-6">
                    <span className="ld">{p.link.label}</span>&nbsp;<span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            ))}
            <div style={{ "--j": 3 } as React.CSSProperties} className="st-in flex flex-col gap-2 border-t border-ink pt-3">
              <h4 className="font-display text-subtitle">{workWithMe.ways.title}</h4>
              <ul className="flex flex-col gap-1">
                {workWithMe.ways.items.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
          <p style={{ "--j": 4 } as React.CSSProperties} className="st-in border-t border-rule pt-4 font-mono text-label text-caption text-pretty">
            {workWithMe.hours}
          </p>
        </article>
      </div>
    </section>
  )
}

/**
 * About, in two forms (D47, design approved 2026-11-25):
 * - "short" (home, T-059): the ABOUT label and the headline beside the
 *   owner's short text, "More about me →" (/about) and the CV link (D49:
 *   heading under the label, sticky from lg). The headshot shows once the
 *   image pipeline has it (T-066); until then nothing renders, no box.
 * - "page" (/about, T-057): the full text, full width under the page's
 *   h1, the paragraphs at a reading measure (max-w-3xl: ~65–75 characters a
 *   line at text-lede; max-w-prose's 65ch runs to ~80). The headshot (T-066)
 *   sits beside the text from lg (12rem) and above it on phones (8rem), once
 *   the image pipeline has it; until then nothing renders, no box.
 */
export function AboutCard({ variant }: { variant: "short" | "page" }) {
  const card = useInView<HTMLElement>()
  const short = variant === "short"
  return (
    <article
      ref={card}
      aria-labelledby={short ? "spread-about" : undefined}
      className={cn("grid bg-paper-raised shadow-sheet st-card", short && "lg:grid-cols-12")}
    >
      {short && (
        <div className={cn(spreadBase, "lg:col-span-5 lg:border-r lg:border-rule")}>
          <div className="flex flex-col gap-6 lg:sticky lg:top-8">
            <SpreadHeading id="spread-about">About</SpreadHeading>
            <p className="font-display text-spread text-balance">
              {about.headline.lead} <em>{about.headline.em}</em>
              {about.headline.tail}
            </p>
            {hasImage(about.headshot) && (
              <Picture image={about.headshot} sizes="8rem" className="aspect-square w-32 object-cover" />
            )}
          </div>
        </div>
      )}
      {short ? (
        <div className={cn(spreadBase, "gap-4 max-lg:pt-0 lg:col-span-7 lg:text-lede")}>
          <p className="max-w-prose text-pretty">{about.short}</p>
          <p className="flex flex-wrap gap-x-6 font-mono text-label">
            <Link to={about.more.href} className="inline-flex min-h-11 items-center lg:min-h-6">
              <span className="ld">{about.more.label}</span>&nbsp;<span aria-hidden="true">→</span>
            </Link>
            <a href={site.cv.href} download className="inline-flex min-h-11 items-center lg:min-h-6">
              <span className="ld">{site.cv.label}</span>&nbsp;<span aria-hidden="true">↓</span>
            </a>
          </p>
        </div>
      ) : (
        <div className={cn(spreadBase, "lg:flex-row lg:items-start lg:justify-between lg:gap-12 lg:text-lede")}>
          <div className="flex flex-col gap-4">
            {about.paragraphs.map((p) => (
              <p key={p} className="max-w-3xl text-pretty">
                {p}
              </p>
            ))}
            <p className="max-w-3xl text-pretty">
              {about.study.lead}
              <a href={about.study.link.href} target="_blank" rel="noreferrer">
                <span className="ld">{about.study.link.label}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              {about.study.tail}
            </p>
            <p className="font-mono text-label text-caption">{about.meta}</p>
          </div>
          {hasImage(about.headshot) && (
            <div className="shrink-0 max-lg:order-first">
              <Picture image={about.headshot} sizes="(width >= 64rem) 12rem, 8rem" className="aspect-square w-32 object-cover lg:w-48" />
            </div>
          )}
        </div>
      )}
    </article>
  )
}

/** Skills (/about): its own sheet, h2 under the page's h1. */
export function SkillsCard() {
  const card = useInView<HTMLElement>()
  return (
    <article ref={card} aria-labelledby="spread-skills" className={cn(spreadBase, "bg-paper-raised shadow-sheet st-card")}>
      <div className="st-in">
        <SpreadHeading id="spread-skills" level={2}>
          Skills
        </SpreadHeading>
      </div>
      <dl style={{ "--j": 1 } as React.CSSProperties} className="st-in grid gap-x-5 gap-y-3 sm:grid-cols-skills">
        {skills.map((g) => (
          <div key={g.label} className="contents">
            <dt className="max-sm:mt-2">
              <Badge variant={g.tag} size="sm">
                {g.label}
              </Badge>
            </dt>
            <dd>{g.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

/**
 * How I work (/about; FOLIO.dc.html, after the Experience spread). On the
 * page, not on a sheet, so caption colour is allowed (D16). No folio label
 * (D24). h2 under the page's h1, steps h3.
 */
export function HowIWork() {
  const howHead = useInView<HTMLDivElement>()
  const steps = useInView<HTMLDivElement>()
  return (
    <section aria-labelledby="how-title" className="flex flex-col gap-5">
      <div ref={howHead} className="relative pb-2.5">
        <PrintHeading as="h2" id="how-title" className="text-title" text={`${howIWork.heading.lead} *${howIWork.heading.em}*`} />
        {/* From lg the steps' own rule runs right under the heading: one rule, not two. */}
        <PrintRule className="lg:hidden" />
      </div>
      {/* D: the rule draws and each step appears as it arrives. */}
      <div ref={steps} className="relative flex flex-col gap-4 max-md:pl-5">
        <span aria-hidden="true" className="hw-rule-x max-lg:hidden" />
        <span aria-hidden="true" className="hw-rule-y md:hidden" />
        <ol className="grid max-md:divide-y max-md:divide-rule md:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-5">
          {howIWork.steps.map((s, i) => (
            <li
              key={s.name}
              style={{ "--t": `${stepAt[i] ?? 0}ms` } as React.CSSProperties}
              className="relative flex flex-col gap-1.5 max-md:py-4 max-md:first:pt-0"
            >
              <span aria-hidden="true" className="hw-tick h-2.5 w-0.5 max-lg:hidden" />
              <span aria-hidden="true" className="hw-tick absolute top-7 -left-5 h-0.5 w-2.5 md:hidden max-md:first:top-3" />
              {/* No step numerals (D24): the list is an <ol>, and the rule gives the order. */}
              <div className="hw-step flex flex-col gap-1.5">
                <h3 className="font-display text-subtitle">{s.name}</h3>
                <p className="text-body-sm">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
