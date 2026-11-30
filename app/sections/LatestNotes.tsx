import { Link } from "react-router"

import { PrintHeading, PrintRule } from "~/components/folio/PrintHeading"
import { NoteDate, TopicChips } from "~/components/notes/NoteList"
import { publishedNotes } from "~/content/notes"
import { plainTitle, sortNotes } from "~/content/notesModel"
import { useInView } from "~/lib/useInView"
import { useRiseIn } from "~/lib/useRiseIn"

// Home "Latest notes" (FOLIO Notes.dc.html, home entry point; D36), between
// Certificates and Contact, rendered only once Notes is live (home.tsx). The
// 3 newest published notes: 3 across at lg, stacked on phones; each item is
// one link. The heading prints in as the section scrolls into view (A); the
// items rise in once (useRiseIn). Summaries show at every size.

const latest = sortNotes(publishedNotes).slice(0, 3)

export function LatestNotes() {
  const head = useInView<HTMLDivElement>()
  const list = useRiseIn<HTMLOListElement>(latest.map((n) => n.slug).join("|"))
  return (
    <section id="notes" aria-labelledby="notes-latest-title" className="px-gutter py-section">
      <div ref={head} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-3 lg:pb-3.5">
        <PrintHeading id="notes-latest-title" className="text-headline" text="Latest *notes*" />
        <PrintRule />
        <Link to="/notes/" className="ph-side inline-flex min-h-11 items-center font-mono text-label lg:min-h-6">
          <span className="ld">All notes</span>&nbsp;<span aria-hidden="true" className="wr-arr">→</span>
        </Link>
      </div>
      <ol ref={list} className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-3 lg:gap-10">
        {latest.map((n) => (
          <li key={n.slug} data-rise className="rise-in relative flex flex-col gap-3 border-t border-ink pt-4">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-label text-caption">
              <TopicChips topics={n.topics} />
              <NoteDate note={n} />
              <span aria-hidden="true" className="lg:hidden">
                ·
              </span>
              <span className="lg:hidden">{n.readingMinutes} min read</span>
            </p>
            <h3 className="font-display text-subtitle text-pretty">
              <Link to={`/notes/${n.slug}/`} className="after:absolute after:inset-0 focus-visible:focus-ring">
                <span className="ld ld-bare">{plainTitle(n.title)}</span>
              </Link>
            </h3>
            <p className="text-body-sm text-pretty">{n.summary}</p>
            <p className="font-mono text-label text-caption max-lg:hidden">{n.readingMinutes} min read</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
