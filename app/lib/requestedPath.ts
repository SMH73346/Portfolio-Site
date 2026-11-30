/**
 * The 404 page's "Requested: <path>" row and its "Report a broken link"
 * mailto. Used by NotFound.tsx (client-side 404s); the static 404.html does
 * the same in public/404.js — keep the two in sync.
 */

/** Longer paths are shortened in the middle for display (the full one goes in a title). */
export const MAX_PATH_CHARS = 48

/** The path the visitor asked for, decoded; null for the 404 page's own address. */
export function requestedPath(pathname: string): string | null {
  let path = pathname
  try {
    path = decodeURIComponent(pathname)
  } catch {
    // malformed %-escape: show it as it came
  }
  return /^\/404(\.html|\/)?$/.test(path) ? null : path
}

/** `path` with its middle replaced by "…" when it's longer than `max` characters. */
export function shortPath(path: string, max = MAX_PATH_CHARS): string {
  const chars = Array.from(path)
  if (chars.length <= max) return path
  const head = Math.ceil((max - 1) / 2)
  const tail = max - 1 - head
  return `${chars.slice(0, head).join("")}…${chars.slice(-tail).join("")}`
}

/** mailto: for a broken-link report; the body names the path when there is one. */
export function reportHref(email: string, siteName: string, path: string | null): string {
  const subject = `subject=${encodeURIComponent(`Broken link on ${siteName}`)}`
  return `mailto:${email}?${subject}${path ? `&body=${encodeURIComponent(`Requested: ${path}`)}` : ""}`
}
