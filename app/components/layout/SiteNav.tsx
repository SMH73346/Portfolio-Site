import * as React from "react"
import { Link, useLocation } from "react-router"

import { linkFor, navLinks, pageOf } from "~/content/navigation"
import { notesLive } from "~/content/notes"
import { useCurrentSection } from "~/lib/useCurrentSection"
import { cn } from "~/lib/utils"
import { MobileMenu } from "./MobileMenu"
import { MotionToggle } from "./MotionToggle"
import { Wordmark } from "./Wordmark"

/**
 * Masthead (the compact A3 header, D44 / spec §3): the serif name, then from
 * lg the links and the Motion toggle; below lg the Motion toggle and the MENU
 * button (MobileMenu). 20px top, a 44px row, 12px to the rule (--nav-h). Without JS the MENU button is hidden and the links come
 * back as a second row (<noscript> style), so navigation still works.
 * On /work and /about their links are the current page; Work and Contact
 * otherwise go to the home page's sections (/#work, /#contact).
 * G (T-026): on the home page a 2px ink bar slides under the link of the
 * section being read (300 ms); hover draws the link's underline. Over a
 * section with no link (Story, Latest notes) the bar fades out.
 */
const linkIds = navLinks.map((l) => l.href.slice(l.href.indexOf("#") + 1))
// Home-page sections in page order (each one's top ends the one before).
// Notes (D36): the home "Latest notes" block, once live; it has no anchor link, so the bar fades out there.
// D47: Work comes straight after the hero; Story has no link (About is a
// page), so the bar fades there.
const sectionIds = ["work", "story", ...(notesLive ? ["notes"] : []), "contact"]

export function SiteNav() {
  const pathname = useLocation().pathname
  const page = pageOf(pathname)
  const reading = useCurrentSection(sectionIds, pathname.replace(/\/$/, "") === "")
  const current = reading >= 0 ? linkIds.indexOf(sectionIds[reading]!) : -1
  // Where the bar sits: the current link's left edge and width inside the list.
  const list = React.useRef<HTMLUListElement>(null)
  const [bar, setBar] = React.useState({ x: 0, w: 0 })
  React.useEffect(() => {
    const ul = list.current
    const a = current >= 0 ? ul?.querySelectorAll("a")[current] : null
    if (!ul || !a) return
    const measure = () => setBar({ x: a.getBoundingClientRect().left - ul.getBoundingClientRect().left, w: a.offsetWidth })
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [current])

  return (
    <header className="px-gutter pt-5">
      <nav
        aria-label="Primary"
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-b border-ink pb-3 lg:gap-x-8"
      >
        <Wordmark fold />
        <div className="flex items-center gap-8 max-lg:contents">
          <noscript>
            <style>{"[data-nav-links]{display:flex!important}[data-menu-trigger]{display:none!important}"}</style>
          </noscript>
          <ul ref={list} data-nav-links className="relative flex items-center gap-6 font-medium max-lg:order-last max-lg:hidden max-lg:w-full lg:gap-8">
            {navLinks.map((link) => {
              const { to, current } = linkFor(link, page)
              return (
                <li key={link.href}>
                  <Link
                    to={to}
                    aria-current={current ? "page" : undefined}
                    className={cn("inline-flex min-h-6 items-center", current && "underline decoration-2 underline-offset-6")}
                  >
                    <span className="ld ld-bare">{link.label}</span>
                  </Link>
                </li>
              )
            })}
            <li
              aria-hidden="true"
              className="nav-bar"
              data-on={current >= 0 || undefined}
              style={{ "--x": `${bar.x}px`, "--s": bar.w / 100 } as React.CSSProperties}
            />
          </ul>
          <div className="flex items-center gap-1.5">
            <MotionToggle />
            <MobileMenu page={page} current={current} />
          </div>
        </div>
      </nav>
    </header>
  )
}
