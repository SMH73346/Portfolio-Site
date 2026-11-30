import * as React from "react"
import { Link } from "react-router"

import { InkWord } from "~/components/folio/PrintHeading"
import { SealS } from "~/components/layout/SealS"
import { cvPage } from "~/content/cv"
import { contact, site } from "~/content/site"
import { useInView } from "~/lib/useInView"
import { ContactForm } from "./ContactForm"

// Contact (FOLIO.dc.html + FOLIO Contact Motion.dc.html, 1440 + 375): the
// last sheet as an envelope (flap + seal are decorative CSS), headline, links
// and the form (ContactForm.tsx). Entrance: CSS keyed off data-inview
// (app/app.css env-*).

const isPlaceholder = (s: string) => s.startsWith("[")

// Headline words for the entrance: "Let's build something *properly*."
const headlineWords = [
  ...contact.headline.lead.split(" ").map((t) => ({ t, em: false, trail: "" })),
  { t: contact.headline.em, em: true, trail: contact.headline.tail },
]

export function Contact() {
  // Entrance (FOLIO Contact Motion.dc.html): plays once at 35% in view.
  const card = useInView<HTMLDivElement>()

  return (
    <section id="contact" aria-labelledby="contact-title" className="px-gutter py-section">
      <div ref={card} className="env-card relative bg-paper-raised px-5 pt-26 pb-6 shadow-sheet lg:mt-12 lg:px-14 lg:pt-52 lg:pb-12">
        {/* Envelope flap and lime seal (decorative). Phone: the seal sits above the headline. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-18 perspective-envelope-sm lg:h-38 lg:perspective-envelope">
          <div className="envelope-flap env-flap size-full" />
        </div>
        <div
          aria-hidden="true"
          className="env-seal absolute top-13 left-1/2 flex size-10 -translate-x-1/2 items-center justify-center rounded-pill border border-ink swatch-lime lg:top-31.5 lg:size-12"
        >
          <SealS className="h-6 lg:h-7" />
        </div>

        <div className="grid gap-8 lg:grid-cols-contact lg:gap-16">
          <div className="flex flex-col gap-7">
            {/* The inked words are the heading's text, once (T-050); their
                cyan/amber copies are generated content (ink-copies). */}
            <h2 id="contact-title" className="text-headline">
              {headlineWords.map((w, i) => (
                <React.Fragment key={w.t}>
                  {i > 0 && " "}
                  <span className="env-word relative inline-block" style={{ "--i": i } as React.CSSProperties}>
                    <InkWord {...w} />
                  </span>
                </React.Fragment>
              ))}
            </h2>
            <p className="env-rise env-at-intro max-w-md text-pretty lg:text-lede">
              <span className="max-sm:hidden">{contact.intro}</span>
              <span className="sm:hidden">{contact.introShort}</span>
            </p>
            <div className="flex flex-col gap-4 lg:mt-auto lg:gap-6">
              {isPlaceholder(site.email) ? (
                <p className="env-rise env-at-email font-display text-subtitle lg:text-title">{site.email}</p>
              ) : (
                <a
                  href={`mailto:${site.email}`}
                  className="env-rise env-at-email min-h-6 self-start font-display text-subtitle lg:text-title"
                >
                  <span className="ld">{site.email}</span>
                </a>
              )}
              <ul className="env-rise env-at-links flex flex-col font-mono text-label lg:flex-row lg:flex-wrap lg:gap-x-6">
                <li>
                  <a href={site.cv.href} download className="inline-flex min-h-11 items-center lg:min-h-6">
                    <span className="ld">{site.cv.label}</span>&nbsp;<span aria-hidden="true">↓</span>
                  </a>
                </li>
                {site.profiles.map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center lg:min-h-6"
                    >
                      <span className="ld">{l.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span><span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
              {/* T-072: the recruiter path, to the CV page. */}
              <p className="env-rise env-at-links font-mono text-label">
                {cvPage.remoteRoles.lead}{" "}
                <Link to={cvPage.remoteRoles.href} className="inline-flex min-h-11 items-center lg:min-h-6">
                  <span className="ld">{cvPage.remoteRoles.label}</span>&nbsp;<span aria-hidden="true">→</span>
                </Link>
              </p>
            </div>
          </div>
          <ContactForm className="env-rise env-at-form" />
        </div>
      </div>
    </section>
  )
}
