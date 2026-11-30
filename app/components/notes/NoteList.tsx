import * as React from "react"
import { Link } from "react-router"

import { Badge } from "~/components/ui/badge"
import { formatNoteDate, noteTopics, plainTitle, type NoteMeta, type NoteTopic } from "~/content/notesModel"
import { useRiseIn } from "~/lib/useRiseIn"
import { cn } from "~/lib/utils"

// Notes index rows (FOLIO Notes.dc.html; T-019): a ruled list, newest first.
// 1440: date + reading time | title + summary | topic chips. Phone: chips and
// "date · reading time" on one line, then title and summary. Each row is one
// link (the title's link is stretched over the row); hover / focus draws the
// title's underline. Rows below the fold rise in once (useRiseIn).

const topicOf = Object.fromEntries(noteTopics.map((t) => [t.id, t])) as Record<NoteTopic, (typeof noteTopics)[number]>

/** A note's topic chips: swatch fills for the three disciplines, outline for Back-End and Process. */
export function TopicChips({ topics, className }: { topics: readonly NoteTopic[]; className?: string }) {
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {topics.map((id) => (
        <Badge key={id} variant={topicOf[id].chip} size="sm">
          {topicOf[id].label}
        </Badge>
      ))}
    </span>
  )
}

/** "24 Oct 2026" (a <time>), or "Draft" while a note has no date. */
export function NoteDate({ note }: { note: NoteMeta }) {
  return note.date ? <time dateTime={note.date}>{formatNoteDate(note.date)}</time> : <span>Draft</span>
}

export function NoteList({ notes, headingLevel = 2, className }: { notes: readonly NoteMeta[]; headingLevel?: 2 | 3; className?: string }) {
  const H = headingLevel === 2 ? "h2" : "h3"
  const list = useRiseIn<HTMLOListElement>(notes.map((n) => n.slug).join("|"))
  return (
    <ol ref={list} className={cn("flex flex-col border-b border-ink", className)}>
      {notes.map((n) => (
        <li
          key={n.slug}
          data-rise
          className="rise-in relative flex flex-col gap-2 border-t border-rule py-5 first:border-t-0 lg:grid lg:grid-cols-note-row lg:items-baseline lg:gap-x-10 lg:py-8"
        >
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-label text-caption lg:flex-col lg:items-start lg:gap-1">
            <TopicChips topics={n.topics} className="lg:hidden" />
            <span className="flex gap-2 lg:flex-col lg:gap-1">
              <NoteDate note={n} />
              <span aria-hidden="true" className="lg:hidden">
                ·
              </span>
              <span>{n.readingMinutes} min read</span>
            </span>
          </p>
          <div className="flex min-w-0 flex-col gap-2 lg:gap-2.5">
            <H className="text-title text-pretty">
              <Link to={`/notes/${n.slug}/`} className="after:absolute after:inset-0 focus-visible:focus-ring">
                <span className="ld ld-bare">{plainTitle(n.title)}</span>
              </Link>
            </H>
            <p className="max-w-160 text-pretty">{n.summary}</p>
          </div>
          <TopicChips topics={n.topics} className="justify-end max-lg:hidden" />
        </li>
      ))}
    </ol>
  )
}
