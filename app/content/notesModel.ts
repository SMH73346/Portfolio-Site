/**
 * Notes (D36): the shape of a note and the rules that decide what's public.
 * Plain data and pure functions, shared by the app (app/content/notes.ts)
 * and the build (tools/notes/source.mjs → react-router.config.ts: prerender
 * list, sitemap, RSS), so both always agree.
 *
 * A note is app/content/notes/<slug>.mdx with YAML frontmatter:
 *   title       with the italic phrase in *…*  ("Building a paper *sheet*")
 *   standfirst  one or two sentences under the title
 *   summary     the line on the index and the home block
 *   date        ISO yyyy-mm-dd; may be missing while it's a draft
 *   topics      one or more of the ids below
 *   draft       true until the owner has rewritten it
 *   cover       optional share image, a 1200 × 630 PNG at /images/notes/<slug>/…
 *   coverAlt    its alt text (required with cover)
 * Reading time comes from countWords() on the source, at build time.
 */

export const noteTopics = [
  { id: "front-end", label: "Front-End", chip: "lime" },
  { id: "wordpress", label: "WordPress", chip: "cyan" },
  { id: "shopify", label: "Shopify", chip: "amber" },
  { id: "back-end", label: "Back-End", chip: "outline" },
  { id: "process", label: "Process", chip: "outline" },
] as const

export type NoteTopic = (typeof noteTopics)[number]["id"]

export type NoteFrontmatter = {
  title: string
  standfirst: string
  summary: string
  date?: string
  topics: NoteTopic[]
  draft: boolean
  /** Share image (og:image), 1200 × 630, under /images/notes/<slug>/. */
  cover?: { path: string; alt: string }
}

export type NoteMeta = NoteFrontmatter & { slug: string; words: number; readingMinutes: number; toc: { id: string; text: string }[] }

/** Notes go live (nav, footer, home block, sitemap, RSS, indexable) at this many published notes. */
export const NOTES_LIVE_AT = 2

/** The filter on /notes/ appears at this many notes. */
export const NOTES_FILTER_AT = 8

const topicIds = new Set<string>(noteTopics.map((t) => t.id))

/** Validate a note's frontmatter; throws a message naming the file and the field. */
export function parseFrontmatter(slug: string, raw: unknown): NoteFrontmatter {
  const where = `app/content/notes/${slug}.mdx`
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${where}: the file name must be a lowercase slug`)
  if (!raw || typeof raw !== "object") throw new Error(`${where}: missing frontmatter`)
  const fm = raw as Record<string, unknown>
  const text = (key: string) => {
    const v = fm[key]
    if (typeof v !== "string" || !v.trim()) throw new Error(`${where}: "${key}" must be a non-empty string`)
    return v.trim()
  }
  const draft = fm.draft === undefined ? false : fm.draft
  if (typeof draft !== "boolean") throw new Error(`${where}: "draft" must be true or false`)
  let date: string | undefined
  if (fm.date !== undefined && fm.date !== null) {
    // YAML turns an unquoted 2026-10-24 into a Date; accept both.
    const d = fm.date instanceof Date ? fm.date.toISOString().slice(0, 10) : String(fm.date)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) throw new Error(`${where}: "date" must be yyyy-mm-dd`)
    date = d
  }
  if (!draft && !date) throw new Error(`${where}: a published note (draft: false) needs a date`)
  const topics = fm.topics
  if (!Array.isArray(topics) || !topics.length || !topics.every((t) => typeof t === "string" && topicIds.has(t)))
    throw new Error(`${where}: "topics" must list one or more of ${[...topicIds].join(", ")}`)
  let cover: NoteFrontmatter["cover"]
  if (fm.cover !== undefined && fm.cover !== null) {
    const path = text("cover")
    if (!path.startsWith(`/images/notes/${slug}/`) || !path.endsWith(".png")) throw new Error(`${where}: "cover" must be a .png under /images/notes/${slug}/`)
    cover = { path, alt: text("coverAlt") }
  }
  return { title: text("title"), standfirst: text("standfirst"), summary: text("summary"), date, topics: topics as NoteTopic[], draft, ...(cover ? { cover } : {}) }
}

/** Words a reader reads: prose and code, without frontmatter, JSX tags, imports or link URLs. */
export function countWords(source: string): number {
  const body = source
    .replace(/^---\r?\n[\s\S]*?\r?\n---/, "")
    .replace(/^(?:import|export)\s.*$/gm, "")
    .replace(/<[^>\n]+>/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
  return (body.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length
}

/** Minutes at about 220 words a minute, never less than one. */
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 220))

export const isPublished = (n: Pick<NoteFrontmatter, "draft" | "date">) => !n.draft && !!n.date

/** The one switch (D36): live once there are NOTES_LIVE_AT published notes. */
export const isLive = (notes: readonly Pick<NoteFrontmatter, "draft" | "date">[]) => notes.filter(isPublished).length >= NOTES_LIVE_AT

/** Newest first; undated drafts after the dated notes, by title. */
export function sortNotes<T extends Pick<NoteFrontmatter, "date" | "title">>(notes: readonly T[]): T[] {
  return [...notes].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.title.localeCompare(b.title))
}

/** What's shown: only published notes once live; while hidden, drafts too (all noindex). */
export function visible<T extends Pick<NoteFrontmatter, "draft" | "date" | "title">>(notes: readonly T[]): T[] {
  return sortNotes(isLive(notes) ? notes.filter(isPublished) : notes)
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "24 Oct 2026" from "2026-10-24" (fixed names, so prerender and hydration agree). */
export function formatNoteDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`
}

/** Title without the italic markers ("Building a paper sheet"). */
export const plainTitle = (title: string) => title.replace(/\*/g, "")

/** A heading's plain text from its Markdown source ("Why a *paper* sheet" → "Why a paper sheet"). */
export const headingText = (md: string) =>
  md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .trim()

/** Stable, unique heading ids in document order ("why-a-paper-sheet", then "why-a-paper-sheet-2"). */
export function headingIds() {
  const seen = new Map<string, number>()
  return (text: string) => {
    const base =
      text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "") || "section"
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  }
}

export type TocEntry = { id: string; text: string }

/** "On this page": the h2s of a note's source, with the same ids the body gets (tools/notes/remarkHeadingIds.mjs). */
export function tocFromSource(source: string): TocEntry[] {
  const id = headingIds()
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---/, "").replace(/^```[\s\S]*?^```/gm, "")
  const toc: TocEntry[] = []
  for (const m of body.matchAll(/^(#{2,6})[ \t]+(.+?)[ \t]*#*$/gm)) {
    const text = headingText(m[2]!)
    const entry = { id: id(text), text }
    if (m[1] === "##") toc.push(entry)
  }
  return toc
}
