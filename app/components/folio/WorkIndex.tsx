import * as React from "react"
import { Link } from "react-router"

import { Picture, hasImage } from "~/components/folio/Picture"
import { Shot } from "~/components/folio/Shot"
import { useCover3d } from "~/components/folio/useCover3d"
import { Badge } from "~/components/ui/badge"
import { projects, thumbKey, workIndex, type IndexDiscipline, type IndexEntry, type Permission, type WorkType } from "~/content/projects"
import { disciplines } from "~/content/site"
import { cn } from "~/lib/utils"

// Shared by the home Work section and /work (FOLIO Work + Hero.dc.html,
// sections A and B): the three case-study covers and the index rows.

const disciplineOf = Object.fromEntries(disciplines.map((d) => [d.id, d]))

/** Discipline chip per index row: swatch fill + ink text ("other" = neutral). */
export const chipOf: Record<IndexDiscipline, { label: string; variant: "lime" | "cyan" | "amber" | "neutral" }> = {
  "front-end": { label: "Front-end", variant: "lime" },
  wordpress: { label: "WordPress", variant: "cyan" },
  shopify: { label: "Shopify", variant: "amber" },
  other: { label: "Other", variant: "neutral" },
}

export const typeLabel: Record<WorkType, string> = {
  client: "Client",
  employer: "Employer",
  contract: "Contract",
  own: "Own tool",
  demo: "Demo",
}

function PermissionNote({ permission, className }: { permission: Permission; className?: string }) {
  if (permission === "granted") return null
  return (
    <span className={cn("font-mono text-micro text-caption uppercase", className)}>Permission pending</span>
  )
}

/** A row's globe skills for `data-skills` (T-074), "|"-separated. */
function skillsOf(row: IndexEntry | undefined): string {
  return row && "skills" in row && row.skills ? row.skills.join("|") : ""
}

/** The three case-study covers. Always shown on /work (not filtered).
 *  Each card is one paper sheet (cover + text, like the certificate cards)
 *  and one link: "Read case study" is stretched over the whole sheet, so the
 *  card is the tap target and lifts as a whole on hover / focus (D34). */
export function FeaturedCases({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3"
  const list = React.useRef<HTMLUListElement>(null)
  // D56 / T-080: the site's one 3D moment (the covers settle and lean, lazily).
  useCover3d(list)
  return (
    <ul ref={list} aria-label="Case studies" className="grid gap-12 lg:grid-cols-3 lg:gap-8">
      {projects.map((p) => {
        const d = disciplineOf[p.disciplines[0]]!
        return (
          // T-074: the globe's skill highlight reads `data-skills` (the index row's skills).
          <li key={p.slug} data-skills={skillsOf(workIndex.find((r) => "caseStudy" in r && r.caseStudy === p.slug))} className="flex">
            <article aria-labelledby={`feature-${p.slug}`} className="cv relative flex flex-1">
              {/* F: on hover / focus the whole sheet lifts off its paper-shade shadow. */}
              <span aria-hidden="true" className="cv-under" />
              <div className="cv-sheet cv-link-ring flex flex-1 flex-col bg-paper-raised">
                <div className="flex flex-col gap-2.5 p-3 lg:p-4.5">
                  <div className="flex justify-end">
                    <Badge variant={d.swatch} size="sm">
                      {d.label}
                    </Badge>
                  </div>
                  {/* The framed 4:3 cover (T-062; the slot has the image's ratio, so nothing is cropped), else the placeholder. */}
                  <div data-cover-slot>
                    <Shot image={`work/${p.slug}/cover`} sizes="(width >= 64rem) 28vw, calc(100vw - 3.75rem)" className="aspect-4/3" />
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 border-t border-rule px-4 pt-4 pb-2 lg:px-5 lg:pt-5">
                  <p className="font-mono text-label text-caption">{p.category}</p>
                  <H id={`feature-${p.slug}`} className="text-title">
                    {p.title}
                  </H>
                  <p className="font-medium">{p.role}</p>
                  <p className="text-pretty">{p.summary}</p>
                  <PermissionNote permission={p.permission} />
                  <Link
                    to={`/work/${p.slug}/`}
                    className="mt-auto inline-flex min-h-11 items-center self-start font-medium after:absolute after:inset-0 focus-visible:outline-none"
                  >
                    <span className="ld">Read case study</span>
                    <span className="sr-only">: {p.title}</span>&nbsp;<span className="wr-arr">→</span>
                  </Link>
                </div>
              </div>
            </article>
          </li>
        )
      })}
    </ul>
  )
}

// F (T-026): hovering, focusing or pressing a linked row runs an ink band
// across it. The band is transform-only: an inverted copy of the row
// (paper on ink, aria-hidden, no links) sits in a clip that slides in from
// the left while the copy slides the other way (wr-band / wr-inv). The real
// link stays on top, stretched over the row; the row shows the focus ring.

function linkLabel(row: IndexEntry) {
  if (row.caseStudy) return { text: "Case study", arrow: "→", ne: false }
  if (row.shortNote) return { text: "Case note", arrow: "→", ne: false }
  if (row.url) return { text: row.linkLabel ?? "Live site", arrow: "↗", ne: true }
  return null
}

function RowLink({ row }: { row: IndexEntry }) {
  // Stretched over the whole row: the row is the tap target (375 frame).
  const stretch = "after:absolute after:inset-0"
  const text = "font-mono text-label underline underline-offset-4 hover:decoration-2"
  const l = linkLabel(row)
  const page = row.caseStudy ?? row.shortNote
  if (page && l)
    return (
      <Link to={`/work/${page}/`} className={cn(text, stretch)}>
        {l.text}
        <span className="sr-only">: {row.name}</span> <span className="wr-arr">→</span>
      </Link>
    )
  if (row.url && l)
    return (
      <a href={row.url} target="_blank" rel="noreferrer" className={cn(text, stretch)}>
        {l.text}
        <span className="sr-only">: {row.name}</span> <span className="wr-arr" data-dir="ne">↗</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    )
  return <span className="font-mono text-label text-caption">{row.linkNote ?? "No public link"}</span>
}

function TypeText({ row, className, inverted }: { row: IndexEntry; className?: string; inverted?: boolean }) {
  return (
    <span className={cn("font-mono text-micro uppercase", inverted ? "text-rule" : "text-caption", className)}>
      {!inverted && <span className="sr-only">Type: </span>}
      {typeLabel[row.type]}
      {row.typeNote && <span className="normal-case"> {row.typeNote}</span>}
    </span>
  )
}

/** The row's /work thumbnail (T-035): its framed cover, or an empty striped
 *  frame. Decorative (the name is beside it, so `alt=""`); positioned so it
 *  stays above the hover band, and under the row's stretched link. */
function Thumb({ row }: { row: IndexEntry }) {
  const key = thumbKey(row)
  return (
    <div aria-hidden="true" className="area-thumb relative self-start border border-rule lg:self-center">
      {hasImage(key) ? (
        <Picture image={key} alt="" sizes="(width >= 64rem) 6rem, 5.5rem" className="block aspect-4/3 w-full" />
      ) : (
        <div className="placeholder-stripes aspect-4/3" />
      )}
    </div>
  )
}

/** The row's five areas. `inverted`: the band's paper-on-ink copy (no links, no sr text). */
function RowCells({ row: r, inverted }: { row: IndexEntry; inverted?: boolean }) {
  const l = linkLabel(r)
  return (
    <>
      <p className="area-name font-display text-subtitle">{r.name}</p>
      <p className="area-meta flex flex-wrap items-center gap-1.5">
        {r.disciplines.map((d) => (
          <Badge key={d} variant={chipOf[d].variant} size="sm">
            {d === "other" && "otherLabel" in r ? r.otherLabel : chipOf[d].label}
          </Badge>
        ))}
        <TypeText row={r} inverted={inverted} className="ml-1 lg:hidden" />
      </p>
      <p className={cn("area-role text-body-sm text-pretty", inverted ? "text-rule" : "text-caption")}>{r.role}</p>
      <TypeText row={r} inverted={inverted} className="area-type max-lg:hidden" />
      <div className="area-link flex flex-col items-end gap-0.5 text-right">
        {inverted && l ? (
          <span className="font-mono text-label underline underline-offset-4">
            {l.text} <span className="wr-arr" data-dir={l.ne ? "ne" : undefined}>{l.arrow}</span>
          </span>
        ) : (
          <RowLink row={r} />
        )}
        <PermissionNote permission={r.permission} className={cn("max-lg:hidden", inverted && "text-rule")} />
      </div>
    </>
  )
}

const rowGrid = "grid min-h-11 grid-index-row items-baseline gap-x-3 gap-y-1.5 py-3.5 lg:min-h-16 lg:items-center lg:gap-x-5 lg:px-3 lg:py-2.5"

/** Index rows with the column header (lg). Linked rows run an ink band on hover / focus / press.
 *  `header` (lg column labels) and `topRule` (phone ink rule) are off on the
 *  home page, where the rows sit straight under the Index heading rule.
 *  /work passes the filter-change states: `leaving` rows fade out, `arriving`
 *  rows (name → stagger index) rise in, `rowRef` lets it FLIP the rest. */
export function WorkRows({
  rows,
  className,
  header = true,
  topRule = true,
  leaving,
  arriving,
  arrivePhase,
  rowRef,
  thumbs = false,
}: {
  rows: readonly IndexEntry[]
  className?: string
  header?: boolean
  topRule?: boolean
  leaving?: ReadonlySet<string>
  arriving?: ReadonlyMap<string, number>
  arrivePhase?: "pre" | "in"
  rowRef?: (name: string, el: HTMLLIElement | null) => void
  /** /work: a thumbnail starts each row (T-035); the home index stays text only. */
  thumbs?: boolean
}) {
  return (
    <div className={className} data-thumbs={thumbs || undefined}>
      {header && (
        <div
          aria-hidden="true"
          className="grid grid-index-row gap-x-5 border-b border-ink px-3 pb-2.5 font-mono text-micro text-caption uppercase max-lg:hidden"
        >
          {thumbs && <span className="area-thumb" />}
          <span className="area-name">Project</span>
          <span className="area-meta">Discipline</span>
          <span className="area-role">Role / scope</span>
          <span className="area-type">Type</span>
          <span className="area-link justify-self-end">Link</span>
        </div>
      )}
      <ul className={cn("flex flex-col", topRule && "max-lg:border-t max-lg:border-ink")}>
        {rows.map((r) => {
          const linked = !!(r.caseStudy || r.shortNote || r.url)
          const k = arriving?.get(r.name)
          return (
            <li
              key={r.name}
              data-skills={skillsOf(r)}
              ref={rowRef ? (el) => rowRef(r.name, el) : undefined}
              data-leave={leaving?.has(r.name) || undefined}
              data-arrive={k !== undefined ? arrivePhase : undefined}
              style={k !== undefined ? ({ "--k": Math.min(k, 8) } as React.CSSProperties) : undefined}
              className={cn("wr-row relative border-b border-rule", rowGrid)}
            >
              {linked && (
                <div aria-hidden="true" inert className="wr-band">
                  <div className={cn("wr-inv", rowGrid)}>
                    {thumbs && <span className="area-thumb" />}
                    <RowCells row={r} inverted />
                  </div>
                </div>
              )}
              {thumbs && <Thumb row={r} />}
              <RowCells row={r} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
