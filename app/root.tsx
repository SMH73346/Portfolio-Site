import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router"

import type { Route } from "./+types/root"
import "@fontsource/instrument-serif/400.css"
import "@fontsource/instrument-serif/400-italic.css"
import "@fontsource-variable/inter/wght.css"
import "@fontsource-variable/jetbrains-mono/wght.css"
import "./app.css"

import { NotFound } from "~/components/layout/NotFound"
import { notesFeed } from "~/content/navigation"
import { notesLive } from "~/content/notes"
import { site } from "~/content/site"
import { SiteFooter } from "~/components/layout/SiteFooter"
import { SiteNav } from "~/components/layout/SiteNav"
import { SkipLink } from "~/components/layout/SkipLink"
import { trackedHost, umamiScript, umamiWebsiteId, useLinkTracking } from "~/lib/analytics"
import { MotionProvider } from "~/lib/motion"
import { notFoundMeta } from "~/lib/seo"

// Preload the headline face so the <h1> (the LCP element) paints in its
// final font without waiting for the CSS to discover it. Inter (latin) too:
// found only via the CSS, it arrived after first paint and the metric-matched
// fallback can still break a line differently (/work/ intro on phones: 2 → 3
// lines, CLS 0.018 in PageSpeed).
import serifRegular from "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?url"
import serifItalic from "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2?url"
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url"

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: serifRegular, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "preload", href: serifItalic, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "preload", href: interLatin, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  // Icons (O8; built by tools/brand/icons.mjs from public/favicon.svg).
  { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
  // Notes RSS (D36), only once Notes is live.
  ...(notesLive ? [{ rel: "alternate", type: "application/rss+xml", title: `Notes from the build — ${site.name}`, href: notesFeed.href }] : []),
]

// T-075 (D51): the phone header's SMH mark folds in once per session. Decided
// here, before first paint, so the first frame is already the fold's start
// (no blink after hydration): only below sm (where the mark shows), only with
// motion on (the Motion toggle's stored choice, else the OS setting, as in
// lib/motion.tsx), and only if this tab's session hasn't seen it. The CSP
// hashes it like React Router's own inline scripts (tools/deploy/headers.mjs).
const markFoldScript = `try{var s=sessionStorage,m=localStorage.getItem("folio:motion");if(!s.getItem("folio:mark-folded")&&matchMedia("(width < 40rem)").matches&&(m?m==="full":!matchMedia("(prefers-reduced-motion: reduce)").matches)){document.documentElement.setAttribute("data-mark-fold","");s.setItem("folio:mark-folded","1")}}catch(e){}`

export function Layout({ children }: { children: React.ReactNode }) {
  useLinkTracking()
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script>{markFoldScript}</script>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Browser UI tint = the paper token (a literal: meta tags can't read CSS variables). */}
        <meta name="theme-color" content="#F2EFE6" />
        <Meta />
        <Links />
        {/* Analytics (lib/analytics.ts): only when the build has a Umami ID; counts on the public host only. */}
        {umamiWebsiteId && (
          <script defer src={umamiScript} data-website-id={umamiWebsiteId} data-domains={trackedHost} data-do-not-track="true" />
        )}
      </head>
      <body>
        <MotionProvider>
          <SkipLink />
          <SiteNav />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <SiteFooter />
        </MotionProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return <Outlet />
}

// Only used when the root error boundary renders (every route sets its own
// tags): a route that throws, e.g. an unknown slug under /work/ or /notes/
// reached by in-app navigation, would otherwise leave the title empty (T-034).
export function meta({ error }: Route.MetaArgs) {
  if (!error) return []
  if (isRouteErrorResponse(error) && error.status === 404) return notFoundMeta()
  return [{ title: `Something went wrong — ${site.name}` }, { name: "robots", content: "noindex" }]
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />

  let details = "An unexpected error occurred."
  let stack: string | undefined
  if (isRouteErrorResponse(error)) {
    details = error.statusText || details
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message
    stack = error.stack
  }

  return (
    <section aria-labelledby="error-title" className="px-gutter py-section">
      <h1 id="error-title" className="text-display">Something went wrong</h1>
      <p className="mt-8">{details}</p>
      {stack && (
        <pre className="mt-8 overflow-x-auto font-mono text-label">
          <code>{stack}</code>
        </pre>
      )}
    </section>
  )
}
