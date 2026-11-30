import * as React from "react"

import { Picture, fullSizeUrl, hasImage } from "~/components/folio/Picture"
import { PrintHeading, PrintRule } from "~/components/folio/PrintHeading"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "~/components/ui/dialog"
import { certificateGroups, type Certificate } from "~/content/certificates"
import { images } from "~/content/images"
import { certificatesSection } from "~/content/site"
import { useInView } from "~/lib/useInView"
import { cn } from "~/lib/utils"

// Certificates (D32, moved to /about by D48; FOLIO Certificates.dc.html,
// direction 1a): Python & automation as paper cards with the certificate
// image (Google IT Automation with its 6 courses, PCAP), then the 4 WordPress
// guided projects as a collapsed list. 1440: Python 2 : 1; 768: stacked;
// phone: one column. The last section of /about (the page sets the gutters).
// The image is a link to the full-size file (works without JS). With JS it
// opens a dialog instead (Radix: focus on Close, Tab cycles Close → Verify,
// Esc returns focus to the image); a modified click still opens the file.
// Motion (D31 language): each card fades in and rises 12px (320 ms), 60 ms
// apart within its group, once (rise-in); hover / focus lifts the card off
// its hard shadow (cv, as the Work covers). Reduced motion: no movement.

const [python, pcap, web] = certificateGroups
const [google, ...courses] = python.items
// "Google IT Automation with Python — Professional Certificate" → title + kind.
const [googleTitle, googleKind] = google.title.split(" — ")

type Group = { label: string; issuer: string; chip: "outline"; chipLabel: string }
const pythonGroup: Group = { label: "Python", issuer: python.issuer, chip: "outline", chipLabel: "Python" }
const pcapGroup: Group = { label: "Python", issuer: pcap.issuer, chip: "outline", chipLabel: "Python" }

function Verify({ cert, label = "Verify", className }: { cert: Certificate; label?: string; className?: string }) {
  if (!cert.verify) return null
  return (
    <a
      href={cert.verify}
      target="_blank"
      rel="noreferrer"
      className={cn("inline-flex min-h-11 shrink-0 items-center font-mono text-label font-medium whitespace-nowrap focus-visible:focus-ring sm:min-h-6", className)}
    >
      <span className="ld">{label}</span>
      <span className="sr-only"> {cert.title}</span>
      &nbsp;<span aria-hidden="true" className="ln-ne">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** The certificate image in its paper-shade frame; opens the dialog. */
function CertificateImage({ cert, group, title, sizes }: { cert: Certificate; group: Group; title: string; sizes: string }) {
  const [open, setOpen] = React.useState(false)
  const link = React.useRef<HTMLAnchorElement>(null)
  const key = `certificates/${cert.image}`
  if (!hasImage(key)) {
    return (
      <div className="aspect-cert bg-paper-shade p-3.5">
        <div className="placeholder-stripes grid h-full place-items-center font-mono text-micro uppercase">Certificate image</div>
      </div>
    )
  }
  const alt = images[key].alt
  return (
    <>
      <a
        ref={link}
        href={fullSizeUrl(key)}
        aria-label={`View larger: ${alt}`}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
          e.preventDefault()
          setOpen(true)
        }}
        className="block aspect-cert cursor-zoom-in bg-paper-shade p-3.5 focus-visible:focus-ring"
      >
        <Picture image={key} sizes={sizes} alt="" className="h-full object-contain drop-shadow-print" />
      </a>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            link.current?.focus()
          }}
        >
          <div className="flex items-center justify-between gap-4 border-b border-rule py-2 pr-2 pl-5">
            <span className="font-mono text-label text-caption uppercase">Certificate · {group.label}</span>
            <DialogClose asChild>
              <Button variant="outline" size="sm" className="h-11 sm:h-9">
                Close <span aria-hidden="true">✕</span>
              </Button>
            </DialogClose>
          </div>
          <div className="bg-paper-shade p-3 sm:p-4">
            <Picture image={key} sizes="(width >= 56rem) 860px, 100vw" priority className="drop-shadow-print" />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-rule px-5 py-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <DialogTitle className="font-display text-subtitle text-pretty">{title}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-micro text-caption">
                <Badge variant={group.chip} size="sm">
                  {group.chipLabel}
                </Badge>
                {group.issuer} · {cert.year}
              </DialogDescription>
            </div>
            <Verify cert={cert} label="Verify credential" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** A card's place: rises in with its group (--k) and lifts off its hard shadow. */
function Card({ k, className, children }: { k: number; className?: string; children: React.ReactNode }) {
  const ref = useInView<HTMLDivElement>()
  return (
    <div ref={ref} style={{ "--k": k } as React.CSSProperties} className={cn("cv rise-in relative", className)}>
      <span aria-hidden="true" className="cv-under" />
      {children}
    </div>
  )
}

export function Certificates() {
  const head = useInView<HTMLElement>()
  return (
    <section id="certificates" aria-labelledby="certificates-title">
      <header ref={head} className="relative flex flex-col gap-3 pb-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:pb-5">
        <PrintHeading id="certificates-title" className="text-headline" text="Certificates & *learning*" />
        <p className="max-w-md text-pretty">{certificatesSection.intro}</p>
        <PrintRule />
      </header>

      <section aria-labelledby="certificates-python" className="mt-10 lg:mt-14">
        <h3 id="certificates-python" className="text-title">
          <em>Python</em> &amp; automation
        </h3>
        <div className="mt-5 grid gap-6 lg:mt-6 lg:grid-cols-cert-python lg:items-start">
          <Card k={0}>
            <article className="cv-sheet flex flex-col gap-4 bg-paper-raised p-4 md:grid md:grid-cols-cert-feature md:items-start md:gap-6 lg:p-5">
              <CertificateImage cert={google} group={pythonGroup} title={google.title} sizes="(width >= 48rem) 232px, calc(100vw - 6rem)" />
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="outline" size="sm">
                    Python
                  </Badge>
                  <Verify cert={google} />
                </div>
                <h4 className="font-display text-subtitle text-pretty">{googleTitle}</h4>
                <p className="font-mono text-micro text-caption">
                  {googleKind} · {python.issuer} · {google.year}
                </p>
                <ol aria-label={`The ${courses.length} courses`} className="mt-1.5 grid xl:grid-cols-2 xl:gap-x-5">
                  {courses.map((c, i) => (
                    <li key={c.title} className="grid grid-cols-cert-course items-baseline gap-x-2 border-t border-rule">
                      <span aria-hidden="true" className="font-mono text-micro text-caption">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="py-2.5 text-body-sm text-pretty sm:py-2">{c.title}</span>
                      <Verify cert={c} className="font-normal" />
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          </Card>
          <Card k={1}>
            {/* 768: image beside the text, as the Google card; 1440: stacked in its column. */}
            <article className="cv-sheet flex flex-col gap-4 bg-paper-raised p-4 md:max-lg:grid md:max-lg:grid-cols-cert-feature md:max-lg:items-start md:max-lg:gap-6 lg:p-5">
              <CertificateImage cert={pcap.items[0]} group={pcapGroup} title={pcap.items[0].title} sizes="(width >= 64rem) calc(31.5vw - 5.25rem), (width >= 48rem) 232px, calc(100vw - 6rem)" />
              <div className="flex min-w-0 flex-col gap-3">
                <h4 className="font-display text-subtitle text-pretty">{pcap.items[0].title}</h4>
                <p className="font-mono text-micro text-caption">
                  {pcap.issuer} · {pcap.items[0].year}
                </p>
                {/* No Verify link until the issuer's record is found (C-008). */}
                <div className="flex border-t border-rule pt-2.5">
                  <Badge variant="outline" size="sm">
                    Python
                  </Badge>
                </div>
              </div>
            </article>
          </Card>
        </div>
      </section>

      <section aria-labelledby="certificates-web" className="mt-14 lg:mt-18">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h3 id="certificates-web" className="text-title">
            Web
          </h3>
          <p className="font-mono text-label text-caption uppercase">{web.issuer}</p>
        </div>
        <GuidedProjects />
      </section>
    </section>
  )
}

/**
 * The 4 WordPress guided projects (D48): a collapsed list, no images. A
 * button with aria-expanded / aria-controls shows and hides it (no height
 * animation, so reduced motion needs nothing). The prerendered HTML is
 * collapsed (no shift at hydration); without JS the list shows and the
 * button is hidden (<noscript> style, as the nav does). Hidden = display
 * none, so it is out of the accessibility tree while collapsed.
 */
function GuidedProjects() {
  const [open, setOpen] = React.useState(false)
  const id = "certificates-web-list"
  return (
    <>
      <noscript>
        <style>{"[data-cert-list]{display:block!important}[data-cert-toggle]{display:none!important}"}</style>
      </noscript>
      <button
        type="button"
        data-cert-toggle=""
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="mt-5 flex min-h-11 w-full items-center justify-between border-t border-ink font-mono text-label uppercase focus-visible:focus-ring lg:mt-6"
      >
        <span>{`All guided projects (${web.items.length})`}</span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {/* The utility class, not the hidden attribute: the base layer hides [hidden]
          with !important, which the <noscript> override could not beat. */}
      <ul id={id} data-cert-list="" className={cn(!open && "hidden")}>
        {web.items.map((c) => (
          <li key={c.title} className="flex flex-col gap-1.5 border-b border-rule py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <div className="flex min-w-0 flex-col gap-1">
              <h4 className="font-display text-subtitle text-pretty">{c.title}</h4>
              <p className="font-mono text-micro text-caption">
                {web.issuer} · {c.year}
              </p>
            </div>
            <Verify cert={c} />
          </li>
        ))}
      </ul>
    </>
  )
}