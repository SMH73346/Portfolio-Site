import * as React from "react"
import { Link, useLocation } from "react-router"

import { Button } from "~/components/ui/button"
import { notesLink } from "~/content/navigation"
import { notesLive } from "~/content/notes"
import { notFoundPage, site } from "~/content/site"
import { reportHref, requestedPath, shortPath } from "~/lib/requestedPath"
import { cn } from "~/lib/utils"

/**
 * 404 — "The Missing Page" (FOLIO 404 Concepts, concept 1; T-032; D24: no
 * page numbers). A torn sheet with proof marks round the headline and the
 * way out set as a table of contents.
 *
 * Two lives: the static /404.html (prerendered, shipped without React's
 * scripts; public/404.js reads the path and runs the entrance there), and a
 * client-side 404 (rendered here, which does the same after mount). Both
 * key the entrance off data-state on [data-nf-page]; the CSS (app.css,
 * "404") only plays it with motion on. Without JS the page is simply
 * finished, with no path row and a report link without a body.
 *
 * Mobile shows one column in reading order (…button, Contents, report link),
 * desktop puts the report link beside the button: two copies, one hidden at
 * each size, so the DOM order always matches what's on screen.
 */
const navHref = (label: string) => site.nav.find((l) => l.label === label)?.href ?? "/"

const contents = [
  { label: "About", href: "/about/", note: notFoundPage.contents.about },
  { label: "Work", href: "/work/", note: notFoundPage.contents.work },
  // Notes joins once it's live (D36: no links to it before then).
  ...(notesLive ? [{ label: notesLink.label, href: notesLink.href, note: notFoundPage.contents.notes }] : []),
  { label: "Contact", href: navHref("Contact"), note: notFoundPage.contents.contact },
]

export function NotFound() {
  const { pathname } = useLocation()
  const [state, setState] = React.useState<"enter" | "in">()
  const [path, setPath] = React.useState<string | null>(null)

  // Entrance: "enter" before the first paint, "in" two frames later.
  React.useLayoutEffect(() => {
    setState("enter")
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setState("in"))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])

  // The address is only known in the browser; never prerendered.
  React.useEffect(() => {
    setPath(requestedPath(window.location.pathname))
  }, [pathname])

  const report = reportHref(site.email, site.name, path)
  const shown = path ? shortPath(path) : ""

  return (
    <section aria-labelledby="nf-title" data-nf-page data-state={state} className="px-gutter pt-8 pb-section lg:pt-12">
      <div className="nf-drop relative drop-shadow-sheet">
        <div className="nf-sheet relative grid gap-y-10 bg-paper-raised pt-13 pr-5 pb-13 pl-10 lg:grid-cols-nf lg:gap-x-22 lg:pt-23 lg:pr-22 lg:pb-20 lg:pl-34">
          <span aria-hidden="true" className="nf-stitches" />
          <span aria-hidden="true" className="nf-margin max-lg:hidden" />

          <div className="flex min-w-0 flex-col gap-5 lg:gap-7.5">
            <p className="font-mono text-label text-caption">{notFoundPage.label}</p>
            <h1 id="nf-title" className="nf-h1 text-hero">
              <Word i={0}>
                This
                <svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none" className="nf-mark nf-wavy">
                  <path pathLength="100" d="M0 5 Q 6 0 12 5 T 24 5 T 36 5 T 48 5 T 60 5 T 72 5 T 84 5 T 96 5 T 100 5" />
                </svg>
              </Word>{" "}
              <Word i={1}>
                page
                <svg aria-hidden="true" viewBox="0 0 40 30" preserveAspectRatio="none" className="nf-mark nf-caret">
                  <path pathLength="100" d="M2 28 L 20 3 L 38 28" />
                </svg>
                <span aria-hidden="true" className="nf-note font-display italic">
                  {notFoundPage.marginNote}
                </span>
              </Word>{" "}
              <Word i={2}>has</Word> <Word i={3}>been</Word>{" "}
              <Word i={4} className="nf-torn italic">
                torn
                <svg aria-hidden="true" viewBox="0 0 200 110" preserveAspectRatio="none" className="nf-mark nf-loop">
                  <path
                    pathLength="100"
                    d="M104 10 C 170 6 198 38 194 62 C 190 94 130 106 92 104 C 40 102 4 82 6 54 C 8 24 52 8 118 14"
                  />
                </svg>
              </Word>{" "}
              <Word i={5} className="italic">
                out.
              </Word>
            </h1>
            <p className="max-w-xl text-lede">{notFoundPage.lede}</p>
            <p data-nf-path hidden={!path} className="font-mono text-body-sm wrap-anywhere">
              <span className="text-caption">Requested:</span>{" "}
              <span data-nf-path-value title={path && shown !== path ? path : undefined}>
                {shown}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 pt-1.5">
              <Button asChild variant="ink" size="lg" className="w-full md:w-auto">
                <Link to="/">
                  <span aria-hidden="true">←</span> {notFoundPage.back}
                </Link>
              </Button>
              <ReportLink href={report} className="max-lg:hidden" />
            </div>
          </div>

          <nav aria-labelledby="nf-contents" className="flex min-w-0 flex-col lg:pt-11">
            <h2 id="nf-contents" className="border-b-2 border-ink pb-2 text-title lg:pb-3">
              Contents
            </h2>
            <ol>
              {contents.map((c, i) => (
                <li key={c.href} className="nf-row border-b border-rule" style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    to={c.href}
                    className="grid min-h-13 grid-cols-toc items-baseline gap-x-3.5 gap-y-1 py-3 focus-visible:focus-ring lg:py-4.5"
                  >
                    <span className="font-display text-subtitle">{c.label}</span>
                    <span aria-hidden="true" className="nf-leader mb-1">
                      <span className="nf-leader-fill" />
                    </span>
                    <span aria-hidden="true" className="font-mono text-body-sm">
                      →
                    </span>
                    <span className="col-span-full text-body-sm text-caption">{c.note}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>

          <ReportLink href={report} className="lg:hidden" />
          <span aria-hidden="true" className="sheet-fold absolute right-0 bottom-0" />
        </div>
      </div>
    </section>
  )
}

/** A headline word; `i` is its place in the ink-in sequence (K2). */
function Word({ i, className, children }: { i: number; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("nf-word", className)} style={{ "--i": i } as React.CSSProperties}>
      {children}
    </span>
  )
}

function ReportLink({ href, className }: { href: string; className?: string }) {
  return (
    <a
      href={href}
      data-nf-report
      className={cn("inline-flex min-h-11 items-center self-start font-mono text-label focus-visible:focus-ring lg:min-h-6", className)}
    >
      <span className="ld">{notFoundPage.report}</span>&nbsp;<span aria-hidden="true">↗</span>
    </a>
  )
}
