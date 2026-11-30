import * as React from "react"
import { Link } from "react-router"

import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "~/components/ui/sheet"
import { linkFor, navLinks, type pageOf } from "~/content/navigation"
import { site } from "~/content/site"
import { cn } from "~/lib/utils"
import { MotionToggle } from "./MotionToggle"
import { Wordmark } from "./Wordmark"

// Phone/tablet menu (below lg): the design's 44px ink MENU button opens a
// sheet from the top with the same header row (wordmark, Motion, CLOSE in
// the MENU button's place), the section links and the profiles. No design
// exists for the open state; it follows the masthead's type and rules.
// Radix Dialog: focus trapped, Esc / overlay close, focus back on MENU —
// except after following a link, when focus goes to where the link leads
// (the section, or <main> for a page) so the page doesn't jump back up.
// Without JS the button is hidden and the nav row shows its links (SiteNav).

const square = "inline-flex size-11 shrink-0 items-center justify-center bg-primary font-mono text-micro text-primary-foreground uppercase focus-visible:focus-ring"

export function MobileMenu({ page, current: reading = -1 }: { page: ReturnType<typeof pageOf>; current?: number }) {
  const [open, setOpen] = React.useState(false)
  // Where focus should land after a link closes the menu (an element id).
  const target = React.useRef<string | null>(null)

  // Leaving the phone layout (rotate, resize): the inline nav takes over.
  React.useEffect(() => {
    const mq = window.matchMedia("(width >= 64rem)")
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  function follow(href: string) {
    target.current = href.includes("#") ? href.slice(href.indexOf("#") + 1) : "main"
    setOpen(false)
  }

  // Opening puts focus on the first section link (not on the wordmark or Motion).
  const firstLink = React.useRef<HTMLAnchorElement>(null)
  function onOpenAutoFocus(e: Event) {
    e.preventDefault()
    firstLink.current?.focus()
  }

  function onCloseAutoFocus(e: Event) {
    const id = target.current
    if (!id) return // Esc, overlay, CLOSE: Radix returns focus to MENU.
    e.preventDefault()
    target.current = null
    const el = document.getElementById(id)
    if (!el) return
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1")
    el.focus({ preventScroll: true })
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger data-menu-trigger className={cn(square, "lg:hidden")}>
        Menu
      </SheetTrigger>
      <SheetContent side="top" aria-describedby={undefined} onOpenAutoFocus={onOpenAutoFocus} onCloseAutoFocus={onCloseAutoFocus} className="pb-10 lg:hidden">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="px-gutter pt-5">
          <div className="flex items-center justify-between gap-x-3 border-b border-ink pb-3">
            <Wordmark onClick={() => follow("/")} />
            <div className="flex items-center gap-1.5">
              <MotionToggle />
              <SheetClose className={square}>Close</SheetClose>
            </div>
          </div>
          <nav aria-label="Menu">
            <ul className="flex flex-col">
              {navLinks.map((link, i) => {
                const { to, current } = linkFor(link, page)
                return (
                  <li key={link.href} className="border-b border-rule">
                    <Link
                      ref={i === 0 ? firstLink : undefined}
                      to={to}
                      aria-current={current ? "page" : undefined}
                      onClick={() => follow(to)}
                      className={cn(
                        "flex min-h-16 items-center justify-between font-display text-title focus-visible:focus-ring",
                        current && "underline decoration-2 underline-offset-6",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        {/* The section being read (home page): a still 2px bar. */}
                        {reading === i && <span aria-hidden="true" className="h-7 w-0.5 bg-ink" />}
                        {link.label}
                      </span>
                      <span aria-hidden="true" className="font-mono text-label">
                        →
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <ul aria-label="Profiles" className="mt-6 flex flex-col font-mono text-label">
            {site.profiles.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center">
                  <span className="ld">{l.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span><span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  )
}
