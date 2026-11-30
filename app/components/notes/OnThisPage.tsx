import type { NoteTopic, TocEntry } from "~/content/notesModel"
import { useCurrentSection } from "~/lib/useCurrentSection"
import { cn } from "~/lib/utils"

// "On this page" (FOLIO Notes.dc.html, post; T-019): the note's h2s.
// lg: a sticky column beside the body; the section being read is marked
// (aria-current, bold, and a square in the note's topic colour; at the very
// bottom, the last section, however short). Phones: a
// <details> under the header, closed by default, so it works without JS.

const swatch: Record<NoteTopic, string> = {
  "front-end": "swatch-lime",
  wordpress: "swatch-cyan",
  shopify: "swatch-amber",
  "back-end": "bg-ink",
  process: "bg-ink",
}

export function OnThisPage({ toc, topic, className }: { toc: readonly TocEntry[]; topic: NoteTopic; className?: string }) {
  const current = useCurrentSection(
    toc.map((t) => t.id),
    toc.length > 0,
    { endIsLast: true },
  )
  if (!toc.length) return null
  return (
    <div className={className}>
      <nav aria-label="On this page" className="flex flex-col gap-2.5 max-lg:hidden lg:sticky lg:top-8">
        <p className="font-mono text-micro text-caption uppercase">On this page</p>
        <ol className="flex flex-col border-t border-ink">
          {toc.map((t, i) => (
            <li key={t.id} className="border-b border-rule">
              <a
                href={`#${t.id}`}
                aria-current={i === current ? "location" : undefined}
                className={cn("flex min-h-10 items-center gap-2.5 py-2 text-body-sm hover:underline hover:underline-offset-3 focus-visible:focus-ring", i === current && "font-semibold")}
              >
                <span aria-hidden="true" className={cn("size-2 shrink-0 border border-ink", i === current ? swatch[topic] : "bg-transparent")} />
                {t.text}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <details className="group border-y border-ink lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-mono text-label uppercase focus-visible:focus-ring">
          On this page · {toc.length} {toc.length === 1 ? "section" : "sections"}
          <span aria-hidden="true" className="text-lede group-open:hidden">
            +
          </span>
          <span aria-hidden="true" className="hidden text-lede group-open:inline">
            −
          </span>
        </summary>
        <nav aria-label="On this page">
          <ol className="mb-2 flex flex-col border-t border-rule">
            {toc.map((t) => (
              <li key={t.id} className="border-b border-rule last:border-b-0">
                <a href={`#${t.id}`} className="flex min-h-11 items-center text-body focus-visible:focus-ring">
                  {t.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
    </div>
  )
}
