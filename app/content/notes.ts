import { isLive, isPublished, parseFrontmatter, readingMinutes, visible, type NoteMeta } from "./notesModel"

/**
 * The Notes index (D36): every note's frontmatter, read at build time from
 * app/content/notes/*.mdx. Only the frontmatter is imported here (`?meta`), so the
 * index, the home block and the nav never ship note bodies (the post route
 * loads those). The rules live in ./notesModel.ts, shared with the build.
 */

// `?meta` (tools/notes/vite.mjs): each note's frontmatter + word count only.
const modules = import.meta.glob<Record<string, unknown>>("./notes/*.mdx", { eager: true, query: "?meta", import: "frontmatter" })

export const notes: NoteMeta[] = Object.entries(modules).map(([file, fm]) => {
  const slug = file.replace(/^\.\/notes\//, "").replace(/\.mdx$/, "")
  const words = typeof fm.words === "number" ? fm.words : 0
  const toc = Array.isArray(fm.toc) ? (fm.toc as NoteMeta["toc"]) : []
  return { slug, ...parseFrontmatter(slug, fm), words, readingMinutes: readingMinutes(words), toc }
})

/** Live (nav, footer, home block, sitemap, RSS, indexable) at NOTES_LIVE_AT (2) published notes. */
export const notesLive = isLive(notes)

export const publishedNotes = notes.filter(isPublished)

/** What /notes/ lists and routes serve: published notes once live, drafts too while hidden. */
export const visibleNotes = visible(notes)

export function getNote(slug: string | undefined): NoteMeta | undefined {
  return visibleNotes.find((n) => n.slug === slug)
}

/** Previous (newer) and next (older) in the list order. */
export function neighbours(slug: string): { prev?: NoteMeta; next?: NoteMeta } {
  const at = visibleNotes.findIndex((n) => n.slug === slug)
  return { prev: at > 0 ? visibleNotes[at - 1] : undefined, next: at >= 0 ? visibleNotes[at + 1] : undefined }
}
