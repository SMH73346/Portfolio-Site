import { Link } from "react-router"

import { PrintHeading, PrintRule } from "~/components/folio/PrintHeading"
import { Testimonials } from "~/components/folio/Testimonials"
import { FeaturedCases, WorkRows } from "~/components/folio/WorkIndex"
import { workIndex } from "~/content/projects"
import { homeTestimonials } from "~/content/testimonials"
import { useInView } from "~/lib/useInView"

// Home Work (FOLIO Work + Hero.dc.html, section B; D25): the three case
// studies, the first 6 index rows, then "See all work (n) →" to the /work
// archive, where the full index can be filtered. Plain links: works without JS.
// Between the cases and the index: up to 2 client quotes (T-065), only with
// written permission; nothing until the owner supplies them.

const total = workIndex.length
const latest = workIndex.slice(0, 6)

function SeeAll() {
  return (
    <span className="flex min-h-14 items-center justify-between gap-6 px-4 lg:px-3 lg:py-5.5">
      <span>
        See all work ({total})
        <span className="max-lg:hidden">
          {" "}
          <span className="wr-arr">→</span>
        </span>
      </span>
      <span className="font-mono text-label max-lg:hidden">Filter by discipline and type</span>
      <span aria-hidden="true" className="wr-arr lg:hidden">
        →
      </span>
    </span>
  )
}

export function Work() {
  const head = useInView<HTMLElement>()
  const indexHead = useInView<HTMLDivElement>()
  return (
    <section id="work" aria-labelledby="work-title" className="px-gutter pt-12 pb-section">
      <header ref={head} className="relative pb-2.5 lg:pb-4">
        <PrintHeading id="work-title" className="text-headline" text="Selected *work*" />
        <PrintRule />
      </header>

      <div className="mt-6 lg:mt-12">
        <FeaturedCases headingLevel={3} />
      </div>

      {/* T-065: up to 2 client quotes with written permission; nothing until then. */}
      <Testimonials
        list={homeTestimonials()}
        id="home-quotes-title"
        heading={(id) => (
          <h3 id={id} className="text-title">
            In their words
          </h3>
        )}
        className="mt-12 lg:mt-16"
      />

      <section aria-labelledby="index-title" className="mt-12 flex flex-col lg:mt-16">
        <div ref={indexHead} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-1.5 lg:pb-2.5">
          <PrintHeading as="h3" id="index-title" className="text-title" text="Index" />
          <PrintRule />
          <p className="ph-side font-mono text-label text-caption">
            Latest {latest.length} of {total}
          </p>
        </div>
        <WorkRows rows={latest} header={false} topRule={false} />
        {/* F: hover / focus / press runs the index's ink band across the link. */}
        <Link to="/work/" className="wr-all mt-5 block border-2 border-ink font-display text-subtitle lg:mt-7 lg:border-x-0 lg:text-title">
          <SeeAll />
          <span aria-hidden="true" inert className="wr-band">
            <span className="wr-inv">
              <SeeAll />
            </span>
          </span>
        </Link>
      </section>
    </section>
  )
}
