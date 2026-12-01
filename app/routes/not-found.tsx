import { NotFound } from "~/components/layout/NotFound"
import { notFoundMeta } from "~/lib/seo"

// Catch-all. Prerendered as /404 and copied to /404.html at build time.
export function meta() {
  return notFoundMeta()
}

export default function NotFoundRoute() {
  return <NotFound />
}
