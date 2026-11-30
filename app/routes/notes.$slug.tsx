import * as React from "react"
import { data, Link } from "react-router"
import type { ComponentType } from "react"

import type { Route } from "./+types/notes.$slug"
import { noteComponents } from "~/components/notes/NoteBody"
import { NoteDate, TopicChips } from "~/components/notes/NoteList"
import { OnThisPage } from "~/components/notes/OnThisPage"
import { getNote, neighbours, notesLive } from "~/content/notes"
import { isPublished, noteTopics, plainTitle, type NoteMeta } from "~/content/notesModel"
import { site } from "~/content/site"
import { noteJsonLd, seo, type NoteFaq } from "~/lib/seo"
import { cn } from "~/lib/utils"

// /notes/:slug/ (D36; reference/design/FOLIO Notes.dc.html, post). Built
// now, hidden: noindex until notesLive. Under the site masthead: "← All
// notes" (+ RSS once live); header with topic chips, date, reading time, h1
// (italic phrase) and standfirst; then "On this page" (sticky column at lg,
// <details> on phones) beside the body column (680px); footer with previous
// / next labelled by topic and "Work with me →" to Contact. No drop cap, no
// hero image, no section numbers (D24); the body never animates; no 3D on
// Notes routes. Bodies are loaded here only (not in the index or home).

type MDXBody = ComponentType<{ components?: Record<string, unknown> }>
const bodies = import.meta.glob<MDXBody>("../content/notes/*.mdx", { eager: true, import: "default" })
const bodyOf = (slug: string) => bodies[`../content/notes/${slug}.mdx`]
// A note may export `faq` (its visible FAQ as plain text) for the FAQPage JSON-LD.
const noteModules = import.meta.glob<{ faq?: NoteFaq }>("../content/notes/*.mdx", { eager: true })
const faqOf = (slug: string) => noteModules[`../content/notes/${slug}.mdx`]?.faq

function loadNote(slug: string) {
  const note = getNote(slug)
  if (!note) throw data("Note not found", { status: 404 })
  return { note }
}

export function loader({ params }: Route.LoaderArgs) {
  return loadNote(params.slug)
}

// Client navigations read the bundled index, as the case studies do.
export function clientLoader({ params }: Route.ClientLoaderArgs) {
  return loadNote(params.slug)
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Not found — ${site.name}` }, { name: "robots", content: "noindex" }]
  const { note } = loaderData
  return [
    ...seo({
      title: `${plainTitle(note.title)} — ${site.name}`,
      description: note.standfirst,
      path: `/notes/${note.slug}/`,
      type: "article",
      noindex: !notesLive,
      ...(note.cover ? { image: note.cover } : {}),
    }),
    ...(isPublished(note) ? noteJsonLd(note, faqOf(note.slug)) : []),
  ]
}

/** Title with its `*italic*` phrase. */
function Em({ text }: { text: string }) {
  return (
    <>
      {text.split("*").map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <React.Fragment key={i}>{part}</React.Fragment>))}
    </>
  )
}

const topicLabel = (n: NoteMeta) => noteTopics.find((t) => t.id === n.topics[0])?.label ?? "Note"

export default function NotePost({ loaderData }: Route.ComponentProps) {
  const { note } = loaderData
  const Body = bodyOf(note.slug)
  const { prev, next } = neighbours(note.slug)

  return (
    <article aria-labelledby="note-title" className="px-gutter pb-section">
      <div className="flex items-center justify-between gap-4 border-b border-rule py-1 lg:py-2">
        <Link to="/notes/" className="inline-flex min-h-11 items-center font-medium">
          <span aria-hidden="true">←</span>&nbsp;<span className="ld ld-bare">All notes</span>
        </Link>
        {notesLive && (
          <a href="/notes/rss.xml" className="inline-flex min-h-11 items-center font-mono text-label">
            <span className="ld">RSS feed</span>&nbsp;<span aria-hidden="true">↗</span>
          </a>
        )}
      </div>

      <header className="flex flex-col gap-4 py-8 lg:grid lg:grid-cols-note lg:gap-x-16 lg:py-16">
        <div className="flex flex-col gap-4 lg:col-start-2 lg:col-end-4 lg:gap-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-label text-caption">
            <TopicChips topics={note.topics} />
            <NoteDate note={note} />
            <span aria-hidden="true">·</span>
            <span>{note.readingMinutes} min read</span>
          </p>
          <h1 id="note-title" className="max-w-250 text-headline text-pretty">
            <Em text={note.title} />
          </h1>
          <p className="max-w-205 font-display text-subtitle text-pretty">{note.standfirst}</p>
        </div>
      </header>

      <div className="flex flex-col gap-8 border-t border-ink pt-6 lg:grid lg:grid-cols-note lg:gap-x-16 lg:pt-12">
        <OnThisPage toc={note.toc} topic={note.topics[0]!} className="lg:col-start-1" />
        <div className="flex min-w-0 flex-col gap-5 text-read lg:col-start-2 lg:gap-6">{Body && <Body components={noteComponents} />}</div>
      </div>

      <footer className="mt-16 flex flex-col lg:mt-24">
        {(prev || next) && (
          <nav aria-label="More notes" className="grid border-t-2 border-ink sm:grid-cols-2">
            {[
              { n: prev, dir: "Previous", cls: "max-sm:border-b max-sm:border-rule sm:border-r sm:border-ink sm:pr-6" },
              { n: next, dir: "Next", cls: "sm:col-start-2 sm:items-end sm:pl-6 sm:text-right" },
            ].map(({ n, dir, cls }) =>
              n ? (
                <Link key={dir} to={`/notes/${n.slug}/`} className={cn("flex flex-col gap-1.5 py-4 lg:py-7", cls)}>
                  <span className="font-mono text-label text-caption uppercase">
                    {dir === "Previous" && <span aria-hidden="true">← </span>}
                    {dir} · {topicLabel(n)}
                    {dir === "Next" && <span aria-hidden="true"> →</span>}
                  </span>
                  <span className="font-display text-title text-pretty">
                    <span className="ld ld-bare">{plainTitle(n.title)}</span>
                  </span>
                </Link>
              ) : null,
            )}
          </nav>
        )}
        <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-ink pt-4">
          <span>Hiring, or have a project in mind?</span>
          <Link to="/#contact" className="inline-flex min-h-11 items-center font-medium">
            <span className="ld">Work with me</span>&nbsp;<span aria-hidden="true" className="wr-arr">→</span>
          </Link>
        </p>
      </footer>
    </article>
  )
}
