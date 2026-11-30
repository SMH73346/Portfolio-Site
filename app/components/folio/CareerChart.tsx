import * as React from "react"

import { experience, roles, selfDirected, type Role, type YearMonth } from "~/content/experience"
import { site } from "~/content/site"
import { useScrollPrint } from "~/lib/useScrollPrint"

// Career chart (O1b, borrowed from TERRAIN): one column = one month, and a
// mark only says "working in this role that month" (height = presence, not
// workload). Print style: ink marks on the sheet, freelance work as a thinner
// parallel row, the self-taught years as a dotted lead-in. Decorative SVG;
// the timeline list next to it carries the same facts as text.
// C (T-026): the month columns print left → right as the chart scrolls
// through the viewport (useScrollPrint sets --p; `cc-month` in app.css).

const COL = 10 // viewBox units per month
const BAR = 8 // mark width (2 units of paper between months)

const monthIndex = (d: YearMonth) => (d.year - experience.chartStart.year) * 12 + (d.month - 1)

function months(start: YearMonth, end: YearMonth | null): number[] {
  const last = monthIndex(end ?? site.asOf)
  return Array.from({ length: last - monthIndex(start) + 1 }, (_, i) => monthIndex(start) + i)
}

function Marks({ role, y, h }: { role: Role; y: number; h: number }) {
  return months(role.start, role.end).map((m) => (
    <rect key={`${role.org}-${m}`} x={m * COL + 1} y={y} width={BAR} height={h} className="cc-month" style={{ "--i": m } as React.CSSProperties} />
  ))
}

export function CareerChart() {
  const years = site.asOf.year - experience.chartStart.year + 1
  const width = years * 12 * COL
  const lead = months(selfDirected.start, selfDirected.end)
  const main = roles.filter((r) => r.track !== "freelance")
  const freelance = roles.filter((r) => r.track === "freelance")
  const print = useScrollPrint<HTMLElement>()

  return (
    <figure ref={print} className="flex flex-col gap-3" style={{ "--n": years * 12 } as React.CSSProperties}>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 font-mono text-micro text-caption">
        <span>{selfDirected.label} (dotted)</span>
        <span className="flex gap-4">
          <span>▬ employment / contract</span>
          <span>— freelance (parallel)</span>
        </span>
      </div>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width} 64`}
        preserveAspectRatio="none"
        className="h-16 w-full border-b border-ink"
      >
        {/* Dotted lead-in: one dash per month, so it prints with the columns. */}
        <g className="fill-caption">
          {lead.map((m) => (
            <rect key={`lead-${m}`} x={m * COL + 3} y={7} width={4} height={2} className="cc-month" style={{ "--i": m } as React.CSSProperties} />
          ))}
        </g>
        <g className="fill-ink">
          {main.map((r) => (
            <Marks key={r.org} role={r} y={20} h={24} />
          ))}
        </g>
        <g className="fill-caption">
          {freelance.map((r) => (
            <Marks key={r.org} role={r} y={52} h={8} />
          ))}
        </g>
      </svg>
      {/* Year ticks: the chart spans whole years, so equal columns line up with the months. */}
      <ol aria-hidden="true" className="grid font-mono text-micro text-caption" style={{ gridTemplateColumns: `repeat(${years}, minmax(0, 1fr))` }}>
        {Array.from({ length: years }, (_, i) => (
          <li key={i} className="border-l border-ink pl-1">
            {experience.chartStart.year + i}
          </li>
        ))}
      </ol>
      <figcaption className="font-mono text-micro text-caption">
        One column = one month. A mark means I was in that role that month; its height shows presence only, not
        workload. To {site.asOf.month.toString().padStart(2, "0")}/{site.asOf.year}.
      </figcaption>
    </figure>
  )
}
