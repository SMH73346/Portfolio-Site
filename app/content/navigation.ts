import { notesLive } from "./notes"
import { site, type NavLink } from "./site"

/**
 * The site's links (masthead, menu, footer). Notes joins between Work and
 * Contact only once it's live (D36: 2 published notes, owner 2026-11-09), so Contact stays last.
 */
export const notesLink: NavLink = { label: "Notes", href: "/notes/" }

export const navLinks: NavLink[] = notesLive
  ? [...site.nav.filter((l) => l.href !== "/#contact"), notesLink, ...site.nav.filter((l) => l.href === "/#contact")]
  : [...site.nav]

/** Which page a path is: Work, About and Notes link to their own pages and are marked current there. */
export function pageOf(pathname: string): "work" | "about" | "notes" | null {
  const p = pathname.replace(/\/$/, "")
  if (p === "/work") return "work"
  if (p === "/about") return "about"
  if (p === "/notes" || p.startsWith("/notes/")) return "notes"
  return null
}

/** Whether `link` is the current page, and where it should point from there. */
export function linkFor(link: NavLink, page: ReturnType<typeof pageOf>): { to: string; current: boolean } {
  if (page === "work" && link.href === "/#work") return { to: "/work/", current: true }
  if (page === "notes" && link.href === notesLink.href) return { to: link.href, current: true }
  if (page === "about" && link.href === "/about/") return { to: link.href, current: true }
  return { to: link.href, current: false }
}

export const notesFeed = { href: "/notes/rss.xml", label: "Notes RSS" } as const
