// Notes RSS (D36): /notes/rss.xml, written by the build only once Notes is
// live. Title, date, standfirst and a link per published note, newest first,
// with absolute URLs on site.origin. Drafts never go in.
import { isPublished, plainTitle, sortNotes } from "../../app/content/notesModel.ts"

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
/** RFC 822 date at midnight UTC ("Sat, 24 Oct 2026 00:00:00 GMT"). */
const rfc822 = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`)
  return `${DAYS[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} 00:00:00 GMT`
}

export function notesRss(notes, { origin, title, description }) {
  const items = sortNotes(notes.filter(isPublished))
  const feed = `${origin}/notes/rss.xml`
  const home = `${origin}/notes/`
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(title)}</title>
    <link>${home}</link>
    <description>${esc(description)}</description>
    <language>en</language>
    <atom:link href="${feed}" rel="self" type="application/rss+xml" />
${items.length ? `    <lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>\n` : ""}${items
    .map((n) => {
      const url = `${origin}/notes/${n.slug}/`
      return `    <item>
      <title>${esc(plainTitle(n.title))}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(n.date)}</pubDate>
      <description>${esc(n.standfirst)}</description>
    </item>
`
    })
    .join("")}  </channel>
</rss>
`
}
