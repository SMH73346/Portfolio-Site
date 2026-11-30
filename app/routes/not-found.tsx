import type { Route } from "./+types/not-found"
import { NotFound } from "~/components/layout/NotFound"
import { site } from "~/content/site"

// Catch-all. Prerendered as /404 and copied to /404.html at build time.
export function meta({}: Route.MetaArgs) {
  return [
    { title: `Page not found — ${site.name}` },
    { name: "description", content: `This page isn't on ${site.name}'s portfolio. Head back to the front page, or pick a section: Story, Work or Contact.` },
    // Not indexed and no canonical (T-016); it's left out of sitemap.xml.
    { name: "robots", content: "noindex" },
  ]
}

export default function NotFoundRoute() {
  return <NotFound />
}
