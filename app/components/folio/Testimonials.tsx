import type { Testimonial } from "~/content/testimonials"
import { cn } from "~/lib/utils"

/**
 * Client quotes (T-065): each a figure with the quote and who said it.
 * Renders nothing when the list is empty, so a page without permitted
 * quotes shows no heading or empty box. The list is already filtered to
 * quotes with written, dated permission (`publishable` in testimonials.ts).
 */
export function Testimonials({
  list,
  id,
  heading,
  className,
}: {
  list: readonly Testimonial[]
  id: string
  /** The section heading element (its level depends on the page). */
  heading: (id: string) => React.ReactNode
  className?: string
}) {
  if (!list.length) return null
  return (
    <section aria-labelledby={id} data-testimonials="" className={cn("flex flex-col gap-4", className)}>
      {heading(id)}
      <div className={cn("grid gap-6", list.length > 1 && "lg:grid-cols-2 lg:gap-8")}>
        {list.map((t) => (
          <figure key={`${t.name}-${t.quote.slice(0, 24)}`} className="flex flex-col gap-3 border-t-2 border-ink pt-4 lg:gap-4 lg:pt-5">
            <blockquote className="font-display text-title text-pretty">
              <p>“{t.quote}”</p>
            </blockquote>
            <figcaption className="flex flex-col gap-0.5 text-body-sm">
              <span className="font-medium">{t.name}</span>
              <span className="text-caption">
                {t.role}, {t.company}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
