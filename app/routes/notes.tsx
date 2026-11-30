import * as React from "react"
import { useSearchParams } from "react-router"

import type { Route } from "./+types/notes"
import { NoteList } from "~/components/notes/NoteList"
import { Toggle } from "~/components/ui/toggle"
import { notesLive, visibleNotes } from "~/content/notes"
import { NOTES_FILTER_AT, noteTopics, type NoteTopic } from "~/content/notesModel"
import { notesPage, site } from "~/content/site"
import { seo } from "~/lib/seo"
import { cn } from "~/lib/utils"

// /notes/ (D36; reference/design/FOLIO Notes.dc.html, index). Built now,
// hidden: noindex and unlinked until 2 notes are published (notesLive).
// Heading, intro, "n notes · newest first" and (once live) the RSS link,
// then the ruled list (components/notes/NoteList). The topic filter appears
// at 8+ notes with only the topics that have notes; it reuses the /work
// chips and lives in the URL (?topic=…), applied after hydration so the
// prerendered page lists everything; without JS it's hidden.
// Motion (owner, 2026-10-24): like /work, the h1 and the rows on screen at
// load are at rest; rows below the fold rise in as they scroll into view.

const swatchOf: Record<NoteTopic | "all", string> = {
  all: "bg-ink",
  "front-end": "swatch-lime",
  wordpress: "swatch-cyan",
  shopify: "swatch-amber",
  "back-end": "bg-paper",
  process: "bg-paper",
}

const chip = "h-11 gap-1.5 px-3 text-micro lg:h-10 lg:gap-2 lg:px-3.5 lg:text-label"
const shownTopics = noteTopics.filter((t) => visibleNotes.some((n) => n.topics.includes(t.id)))
const isTopic = (v: string | null): v is NoteTopic => shownTopics.some((t) => t.id === v)

export function meta({}: Route.MetaArgs) {
  return seo({
    title: `Notes — ${site.name}`,
    description: notesPage.intro,
    path: "/notes/",
    noindex: !notesLive,
  })
}

export default function NotesIndex() {
  const [params, setParams] = useSearchParams()
  const [hydrated, setHydrated] = React.useState(false)
  React.useEffect(() => setHydrated(true), [])
  const withFilter = visibleNotes.length >= NOTES_FILTER_AT
  const topic = withFilter && hydrated && isTopic(params.get("topic")) ? (params.get("topic") as NoteTopic) : null
  const rows = topic ? visibleNotes.filter((n) => n.topics.includes(topic)) : visibleNotes

  function pick(next: NoteTopic | null) {
    const p = new URLSearchParams(params)
    if (next) p.set("topic", next)
    else p.delete("topic")
    setParams(p, { preventScrollReset: true })
  }

  return (
    <div className="flex flex-col px-gutter pt-10 pb-section lg:pt-14">
      <header className="flex flex-col gap-3.5 border-b border-ink pb-4 lg:gap-6 lg:pb-6">
        <h1 className="text-display">
          {notesPage.heading.lead} <em>{notesPage.heading.em}</em>
        </h1>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <p className="max-w-160 text-pretty lg:text-lede">{notesPage.intro}</p>
          <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-mono text-label">
            <span role="status" className="text-caption uppercase">
              {topic ? `${rows.length} of ${visibleNotes.length} notes` : `${visibleNotes.length} ${visibleNotes.length === 1 ? "note" : "notes"}`} · newest first
            </span>
            {notesLive && (
              <a href="/notes/rss.xml" className="inline-flex min-h-11 items-center lg:min-h-6">
                <span className="ld">RSS feed</span>&nbsp;<span aria-hidden="true">↗</span>
              </a>
            )}
          </p>
        </div>
        {withFilter && (
          <>
            <noscript>
              <style>{"[data-notes-filter]{display:none}"}</style>
            </noscript>
            <div data-notes-filter role="group" aria-label="Filter by topic" className="flex flex-wrap items-center gap-1.5 lg:gap-2">
              {[{ id: "all" as const, label: "All" }, ...shownTopics].map((t) => (
                <Toggle
                  key={t.id}
                  variant="chip"
                  pressed={t.id === "all" ? !topic : topic === t.id}
                  onPressedChange={() => pick(t.id === "all" ? null : t.id)}
                  className={chip}
                >
                  <span aria-hidden="true" className={cn("size-2.5 border border-ink group-data-[state=on]/toggle:border-paper", swatchOf[t.id])} />
                  {t.label}
                </Toggle>
              ))}
            </div>
          </>
        )}
      </header>
      <NoteList notes={rows} />
    </div>
  )
}
