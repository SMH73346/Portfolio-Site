import type { Route } from "./+types/home"
import { site } from "~/content/site"
import { personJsonLd, seo } from "~/lib/seo"
import { notesLive } from "~/content/notes"
import { Contact } from "~/sections/Contact"
import { LatestNotes } from "~/sections/LatestNotes"
import { HeroV2 } from "~/sections/HeroV2"
import { Story } from "~/sections/Story"
import { Work } from "~/sections/Work"

// Search-result snippet (~155 characters). Only facts the page states: the
// role, "3.5+ years" (hero intro) and "open to remote roles and freelance" (hero).
const homeDescription =
  "Front-end, WordPress and Shopify developer with 3.5+ years of professional experience. Case studies, CV and contact — open to remote roles and freelance work."

export function meta({}: Route.MetaArgs) {
  return [
    ...seo({
      title: `${site.name} — ${site.title}`,
      description: homeDescription,
      path: "/",
    }),
    personJsonLd(),
  ]
}

export default function Home() {
  return (
    <>
      {/* The skills-globe hero (D43, chosen 2026-11-22). No 3D on the site (D44). */}
      <HeroV2 />
      {/* D47 (design approved 2026-11-25): Selected work straight under the hero,
          then Story (About, Experience, Services), Latest notes and Contact.
          Certificates are on /about (D48). */}
      <Work />
      <Story />
      {/* Notes (D36): only once 2 notes are published. */}
      {notesLive && <LatestNotes />}
      <Contact />
    </>
  )
}
