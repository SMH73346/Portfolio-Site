import * as React from "react"

import { site } from "~/content/site"

// Analytics (owner, 2026-11-09): Umami Cloud, cookie-free, no consent banner.
// Off unless VITE_UMAMI_WEBSITE_ID is set at build time (Cloudflare Pages →
// Settings → Variables), so local builds, `npm run check` and forks send nothing.
// The tracker only counts on the production hostname (data-domains), never on
// previews or localhost. Script and API hosts are allowed in the CSP
// (tools/deploy/headers.mjs). Page views are automatic, including in-app
// navigations; the events below are the ones that matter for a portfolio.

export const umamiWebsiteId: string | undefined = import.meta.env.VITE_UMAMI_WEBSITE_ID || undefined
export const umamiScript = "https://cloud.umami.is/script.js"
/** Hostname the tracker counts on: the public address (site.origin), so it follows a domain change. */
export const trackedHost = new URL(site.origin).hostname

type EventName = "email-click" | "cv-download" | "profile-click" | "project-click" | "contact-submit" | "booking-click"

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string>) => void }
  }
}

/** Send a custom event. Does nothing when the tracker isn't loaded (no ID, blocked, previews). */
export function track(name: EventName, data?: Record<string, string>) {
  try {
    window.umami?.track(name, data)
  } catch {
    // Analytics must never break the page.
  }
}

const profileHosts = new Map(site.profiles.map((p) => [new URL(p.href).hostname, p.label]))

/** Which event a click on this link is, if any. */
export function eventForLink(a: HTMLAnchorElement): [EventName, Record<string, string>?] | null {
  const href = a.getAttribute("href") ?? ""
  if (href.startsWith("mailto:")) return ["email-click"]
  let url: URL
  try {
    url = new URL(a.href, window.location.href)
  } catch {
    return null
  }
  if (url.origin === window.location.origin) {
    if (url.pathname === site.cv.href) return ["cv-download"]
    const work = url.pathname.match(/^\/work\/([^/]+)\/?$/)
    if (work?.[1]) return ["project-click", { slug: work[1] }]
    return null
  }
  // T-071: the booking page (any link under it, e.g. a specific event type).
  if (site.booking.href && url.href.startsWith(site.booking.href)) return ["booking-click"]
  const profile = profileHosts.get(url.hostname)
  return profile ? ["profile-click", { profile: url.hostname.replace(/^www\./, "") }] : null
}

/** One delegated listener for the whole site (links in every section, nav, menu and footer). */
export function useLinkTracking() {
  React.useEffect(() => {
    if (!umamiWebsiteId) return
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]")
      if (!(a instanceof HTMLAnchorElement)) return
      const event = eventForLink(a)
      if (event) track(...event)
    }
    document.addEventListener("click", onClick, { capture: true })
    return () => document.removeEventListener("click", onClick, { capture: true })
  }, [])
}
