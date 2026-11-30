import * as React from "react"
import type { ResultStat } from "~/content/caseStudies"

/** Screen-reader words for the value's symbols: "→" is "to", a leading "~" is "about". */
export function StatValue({ text }: { text: string }) {
  return (
    <>
      {text.split(" → ").map((part, i) => (
        <React.Fragment key={i}>
          {i > 0 && (
            <>
              <span aria-hidden="true"> → </span>
              <span className="sr-only"> to </span>
            </>
          )}
          {part.startsWith("~") ? (
            <>
              <span aria-hidden="true">~</span>
              <span className="sr-only">about </span>
              {part.slice(1)}
            </>
          ) : (
            part
          )}
        </React.Fragment>
      ))}
    </>
  )
}

/**
 * Result tiles above a case study's Results text (T-063): up to 4 sourced
 * numbers. Renders nothing without numbers or without the client's recorded
 * approval (`statsApproval` in caseStudies.ts), so a study without them shows
 * no empty box.
 */
export function ResultStats({ stats, approved }: { stats?: readonly ResultStat[]; approved: boolean }) {
  if (!approved || !stats?.length) return null
  return (
    <ul aria-label="Results in numbers" className="grid grid-cols-1 border-t border-l border-ink sm:grid-cols-2 lg:grid-cols-4">
      {stats.slice(0, 4).map((s) => (
        <li key={s.label} className="flex flex-col gap-1.5 border-r border-b border-ink bg-paper-raised p-3.5 lg:p-5">
          <span className="font-display text-title">
            <StatValue text={s.value} />
          </span>
          <span className="text-body-sm text-pretty">{s.label}</span>
          {s.note && <span className="font-mono text-label text-caption text-pretty">{s.note}</span>}
        </li>
      ))}
    </ul>
  )
}
