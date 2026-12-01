import type { ReactNode } from "react"
import { Link } from "react-router"

import { Button } from "~/components/ui/button"
import { navLinks } from "~/content/navigation"
import { footer, site } from "~/content/site"
import { cn } from "~/lib/utils"
import { Wordmark } from "./Wordmark"

/* Colophon (FOOTER_SPEC.md). Outside <main>, so it's the page's contentinfo
   landmark. Plain links throughout: it works without JS. The word "colophon"
   stays in code only (D24). */

const linkClass = "inline-flex min-h-11 items-center lg:min-h-6"
const groupLabel = "font-mono text-label text-caption uppercase"

function Group({ id, label, className, children }: { id: string; label: string; className?: string; children: ReactNode }) {
  return (
    <nav aria-labelledby={id} className={cn("flex min-w-0 flex-col gap-3", className)}>
      <p id={id} className={groupLabel}>
        {label}
      </p>
      <ul className="flex flex-col lg:gap-2">{children}</ul>
    </nav>
  )
}

/** The CV, a filled ink button. Rendered twice: full width under the identity
 * block below lg, and in "Say hello" from lg. The hidden copy is display:none,
 * so it's out of the accessibility tree and the tab order. */
function CvButton({ className }: { className?: string }) {
  return (
    <Button asChild variant="ink" className={className}>
      <a href={site.cv.href} download>
        {site.cv.label}&nbsp;<span aria-hidden="true">↓</span>
      </a>
    </Button>
  )
}

export function SiteFooter() {
  return (
    <footer className="px-gutter pb-10">
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 border-t border-ink pt-8 md:grid-cols-3 md:gap-x-8 lg:pt-10 xl:grid-cols-13 xl:gap-12">
        <div className="col-span-2 flex flex-col items-start gap-3 md:col-span-3 xl:col-span-4">
          <Wordmark />
          <p className="max-w-prose text-body">{footer.role}</p>
          <p className="flex items-center gap-2 font-mono text-label">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-pill border border-ink swatch-lime" />
            {footer.availability}
          </p>
          <p className="font-mono text-label text-caption">{footer.location}</p>
        </div>

        <CvButton className="col-span-2 w-full md:col-span-3 lg:hidden" />

        <Group id="footer-navigate" label={footer.groups.navigate} className="xl:col-span-3">
          {navLinks.map((l) => (
            <li key={l.href}>
              <Link to={l.href} className={linkClass}>
                <span className="ld ld-bare">{l.label}</span>
              </Link>
            </li>
          ))}
        </Group>

        <Group id="footer-elsewhere" label={footer.groups.elsewhere} className="xl:col-span-3">
          {footer.profiles.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noreferrer" className={linkClass}>
                <span className="ld ld-bare">{l.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </Group>

        <Group id="footer-hello" label={footer.groups.hello} className="xl:col-span-3">
          <li>
            <a href={`mailto:${site.email}`} className={linkClass}>
              <span className="ld ld-bare">{site.email}</span>
            </a>
          </li>
          <li className="mt-2 max-lg:hidden">
            <CvButton />
          </li>
        </Group>
      </div>

      <div className="mt-10 flex flex-col gap-1 border-t border-rule pt-4 font-mono text-label text-caption lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-8 lg:gap-y-2">
        <p className="flex flex-wrap items-center gap-x-2">
          <span>
            © {site.asOf.year} {site.name}
          </span>
          <span aria-hidden="true">·</span>
          <Link to="/privacy/" className={linkClass}>
            <span className="ld ld-bare">Privacy</span>
          </Link>
          <span aria-hidden="true">·</span>
          <a href={footer.source.href} target="_blank" rel="noreferrer" className={linkClass}>
            <span className="ld ld-bare">{footer.source.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        <a href="#main" className={cn(linkClass, "self-start text-ink lg:self-auto")}>
          <span className="ld ld-bare">{footer.backToTop}</span>&nbsp;<span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  )
}
