import * as React from "react"
import { useSearchParams } from "react-router"

import type { Route } from "./+types/work"
import { PrintHeading, PrintRule } from "~/components/folio/PrintHeading"
import { FeaturedCases, WorkRows, chipOf, typeLabel } from "~/components/folio/WorkIndex"
import { Button } from "~/components/ui/button"
import { Toggle } from "~/components/ui/toggle"
import { industries, workIndex, type Discipline, type IndexEntry, type Industry, type WorkType } from "~/content/projects"
import { site, workPage } from "~/content/site"
import { seo } from "~/lib/seo"
import { useInView } from "~/lib/useInView"
import { cn } from "~/lib/utils"

// /work archive (FOLIO Work + Hero.dc.html, section A; D25): every project,
// the case studies always on top, then the index with Discipline (single
// select, All resets), Type and Industry (toggles, T-069) filters that
// combine. Filters live in the URL (?d=wordpress&t=client&i=legal) so
// back/forward and shared links work. `?skill=React` (T-074: the hero
// globe's "See n projects" link on touch) filters by a globe skill and shows
// as a removable Skill chip; only skills some project lists count.
// The prerendered page lists everything; filters apply after hydration
// (reading the URL earlier would mismatch the prerendered HTML). Without
// JS the full list shows and the filter bar is hidden.

const total = workIndex.length
const disciplineKeys = ["wordpress", "front-end", "shopify"] as const satisfies readonly Discipline[]
const typeKeys = ["client", "employer", "contract", "own", "demo"] as const satisfies readonly WorkType[]

const isDiscipline = (v: string | null): v is Discipline => disciplineKeys.includes(v as Discipline)
const isType = (v: string | null): v is WorkType => typeKeys.includes(v as WorkType)
// Only types that have rows get a filter chip (no demos listed for now, owner 2026-10-23).
const shownTypes = typeKeys.filter((k) => workIndex.some((r) => r.type === k))
// Industries (T-069): likewise only those with rows, in label order.
const industryKeys = (Object.keys(industries) as Industry[]).filter((k) => workIndex.some((r) => "industry" in r && r.industry === k))
const isIndustry = (v: string | null): v is Industry => industryKeys.includes(v as Industry)
const rowSkills = (r: IndexEntry): readonly string[] => ("skills" in r && r.skills ? r.skills : [])
const knownSkills = new Set(workIndex.flatMap((r) => rowSkills(r)))

export function meta({}: Route.MetaArgs) {
  return seo({
    title: `Selected work — ${site.name}`,
    description: `All ${total} projects by ${site.name}: client builds, employer sites, contracts and own tools across Front-end, WordPress and Shopify.`,
    path: "/work/",
  })
}

const swatchOf: Record<Discipline | "all", string> = {
  all: "bg-ink",
  "front-end": "swatch-lime",
  wordpress: "swatch-cyan",
  shopify: "swatch-amber",
}

const chip = "h-11 gap-1.5 px-3 text-micro lg:h-10 lg:gap-2 lg:px-3.5 lg:text-label"

/**
 * F (T-026): a filter change re-files the index. Rows that leave fade out
 * first (150 ms, wr-row[data-leave]); then the list swaps: rows that stay
 * slide from their old place to the new one (FLIP, 220 ms) and new rows rise
 * in 20 ms apart (data-arrive). The first update after hydration (a shared
 * URL) and every change with motion off swap at once.
 */
function useRefile(rows: readonly IndexEntry[], hydrated: boolean) {
  const key = rows.map((r) => r.name).join("|")
  const [shown, setShown] = React.useState(rows)
  const [leaving, setLeaving] = React.useState<ReadonlySet<string>>(new Set())
  const [arriving, setArriving] = React.useState<ReadonlyMap<string, number>>(new Map())
  const [phase, setPhase] = React.useState<"pre" | "in">("in")
  const shownNow = React.useRef(shown)
  shownNow.current = shown
  const els = React.useRef(new Map<string, HTMLLIElement>())
  const tops = React.useRef<Map<string, number> | null>(null)
  const settled = React.useRef(false)
  const timer = React.useRef(0)
  const rowRef = React.useCallback((name: string, el: HTMLLIElement | null) => {
    if (el) els.current.set(name, el)
    else els.current.delete(name)
  }, [])

  React.useEffect(() => {
    window.clearTimeout(timer.current)
    if (!settled.current || document.documentElement.dataset.motion !== "full") {
      settled.current = hydrated
      setLeaving(new Set())
      setArriving(new Map())
      setShown(rows)
      return
    }
    const next = new Set(rows.map((r) => r.name))
    const swap = () => {
      const had = new Set(shownNow.current.map((r) => r.name))
      const before = new Map<string, number>()
      for (const name of had) {
        const el = els.current.get(name)
        if (el && next.has(name)) before.set(name, el.getBoundingClientRect().top)
      }
      tops.current = before
      const arr = new Map<string, number>()
      for (const r of rows) if (!had.has(r.name)) arr.set(r.name, arr.size)
      setLeaving(new Set())
      setArriving(arr)
      setPhase("pre")
      setShown(rows)
    }
    const gone = shownNow.current.filter((r) => !next.has(r.name)).map((r) => r.name)
    if (gone.length) {
      setLeaving(new Set(gone))
      timer.current = window.setTimeout(swap, 150)
    } else swap()
    return () => window.clearTimeout(timer.current)
    // `key` stands for `rows` (a new array every render).
  }, [key, hydrated])

  // Before paint: put the rows that stayed back where they were, then let them slide.
  React.useLayoutEffect(() => {
    const before = tops.current
    tops.current = null
    if (!before) return
    const moved: HTMLLIElement[] = []
    for (const [name, top] of before) {
      const el = els.current.get(name)
      const dy = el ? top - el.getBoundingClientRect().top : 0
      if (!el || !dy) continue
      el.style.transition = "none"
      el.style.transform = `translateY(${dy}px)`
      moved.push(el)
    }
    document.body.getBoundingClientRect()
    requestAnimationFrame(() => {
      for (const el of moved) {
        el.style.transition = "transform 220ms var(--ease-print)"
        el.style.transform = ""
        el.addEventListener("transitionend", () => el.style.removeProperty("transition"), { once: true })
      }
      requestAnimationFrame(() => setPhase("in"))
    })
  }, [shown])

  return { shown, leaving, arriving, phase, rowRef }
}

export default function WorkArchive() {
  const [params, setParams] = useSearchParams()
  const casesHead = useInView<HTMLDivElement>()
  const indexHead = useInView<HTMLDivElement>()
  const [hydrated, setHydrated] = React.useState(false)
  React.useEffect(() => setHydrated(true), [])

  const d = hydrated && isDiscipline(params.get("d")) ? (params.get("d") as Discipline) : null
  const t = hydrated && isType(params.get("t")) ? (params.get("t") as WorkType) : null
  const i = hydrated && isIndustry(params.get("i")) ? (params.get("i") as Industry) : null
  const sk = hydrated && knownSkills.has(params.get("skill") ?? "") ? params.get("skill") : null
  const filtered = !!(d || t || i || sk)
  const rows = workIndex.filter(
    (r) =>
      (!d || (r.disciplines as readonly string[]).includes(d)) &&
      (!t || r.type === t) &&
      (!i || ("industry" in r && r.industry === i)) &&
      (!sk || rowSkills(r).includes(sk)),
  )
  const { shown, leaving, arriving, phase, rowRef } = useRefile(rows, hydrated)

  function update(next: { d?: Discipline | null; t?: WorkType | null; i?: Industry | null; skill?: string | null }) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setParams(p, { preventScrollReset: true })
  }

  // Clearing removes the button that was pressed: keep focus on the filters.
  const allChip = React.useRef<HTMLButtonElement>(null)
  function clear() {
    update({ d: null, t: null, i: null, skill: null })
    requestAnimationFrame(() => allChip.current?.focus())
  }

  const emptyText = [d && chipOf[d].label, t && typeLabel[t], i && industries[i], sk].filter(Boolean).join(" · ")

  return (
    <div className="flex flex-col gap-14 px-gutter pt-10 pb-section lg:gap-16 lg:pt-14">
      <header className="flex flex-col gap-3 border-b border-ink pb-5 lg:gap-5 lg:pb-7">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h1 className="text-display">
            Selected <em>work</em>
          </h1>
          <p className="font-mono text-label lg:pb-3.5">{total} projects</p>
        </div>
        <p className="max-w-3xl text-pretty lg:text-lede">{workPage.intro}</p>
      </header>

      <section aria-labelledby="cases-title" className="flex flex-col gap-7">
        <div ref={casesHead} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-2.5">
          <PrintHeading id="cases-title" className="text-title" text="Case studies" />
          <PrintRule />
          <p className="ph-side font-mono text-label text-caption max-lg:hidden">{workPage.casesNote}</p>
        </div>
        <FeaturedCases headingLevel={3} />
      </section>

      <section aria-labelledby="index-title" className="flex flex-col gap-5">
        <div ref={indexHead} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-2.5">
          <PrintHeading id="index-title" className="text-title" text="Index" />
          <PrintRule />
          <p role="status" className="ph-side font-mono text-label text-caption">
            Showing {shown.length} of {total}
          </p>
        </div>

        <noscript>
          <style>{"[data-work-filters]{display:none}"}</style>
        </noscript>
        <div data-work-filters className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-9">
          <div role="group" aria-label="Filter by discipline" className="flex flex-wrap items-center gap-1.5 lg:gap-2">
            <span aria-hidden="true" className="mr-1.5 font-mono text-micro text-caption uppercase max-lg:hidden">
              Discipline
            </span>
            {(["all", ...disciplineKeys] as const).map((k) => {
              const on = k === "all" ? !d : d === k
              return (
                <Toggle
                  key={k}
                  ref={k === "all" ? allChip : undefined}
                  variant="chip"
                  pressed={on}
                  onPressedChange={() => update({ d: k === "all" ? null : k })}
                  className={chip}
                >
                  <span aria-hidden="true" className={cn("size-2.5 border border-ink group-data-[state=on]/toggle:border-paper", swatchOf[k])} />
                  {k === "all" ? "All" : chipOf[k].label}
                </Toggle>
              )
            })}
          </div>
          <div role="group" aria-label="Filter by type" className="flex flex-wrap items-center gap-1.5 lg:gap-2">
            <span aria-hidden="true" className="mr-1.5 font-mono text-micro text-caption uppercase max-lg:hidden">
              Type
            </span>
            {shownTypes.map((k) => (
              <Toggle
                key={k}
                variant="chip"
                pressed={t === k}
                onPressedChange={(p) => update({ t: p ? k : null })}
                className={chip}
              >
                {typeLabel[k]}
              </Toggle>
            ))}
          </div>
          {sk && (
            <div role="group" aria-label="Filter by skill" className="flex flex-wrap items-center gap-1.5 lg:gap-2">
              <span aria-hidden="true" className="mr-1.5 font-mono text-micro text-caption uppercase max-lg:hidden">
                Skill
              </span>
              <Toggle variant="chip" pressed onPressedChange={() => update({ skill: null })} aria-label={`Skill: ${sk}, remove`} className={chip}>
                {sk} <span aria-hidden="true">×</span>
              </Toggle>
            </div>
          )}
          <div role="group" aria-label="Filter by industry" className="flex flex-wrap items-center gap-1.5 lg:gap-2">
            <span aria-hidden="true" className="mr-1.5 font-mono text-micro text-caption uppercase max-lg:hidden">
              Industry
            </span>
            {industryKeys.map((k) => (
              <Toggle key={k} variant="chip" pressed={i === k} onPressedChange={(p) => update({ i: p ? k : null })} className={chip}>
                {industries[k]}
              </Toggle>
            ))}
          </div>
          {filtered && (
            <Button variant="link" className="h-11 self-start px-1 font-mono text-label lg:h-10 lg:self-auto" onClick={clear}>
              Clear filters ×
            </Button>
          )}
        </div>

        {shown.length > 0 ? (
          <WorkRows rows={shown} leaving={leaving} arriving={arriving} arrivePhase={phase} rowRef={rowRef} className="mt-2" thumbs />
        ) : (
          <div className="mt-2 flex flex-col items-start gap-3 border border-input bg-paper-raised px-5 py-7 lg:gap-4 lg:px-12 lg:py-14">
            <p className="font-mono text-label text-caption uppercase">No matches</p>
            <p className="font-display text-title text-pretty">
              Nothing filed under {emptyText} <em>yet</em>.
            </p>
            <p className="max-w-lg">Try another combination, or clear the filters to see all {total} projects.</p>
            <Button size="lg" className="max-lg:w-full" onClick={clear}>
              Clear filters
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
