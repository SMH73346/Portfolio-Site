import type { MetaDescriptor } from "react-router"

import type { NoteMeta } from "~/content/notesModel"
import { plainTitle } from "~/content/notesModel"
import { images, type ImageRecord } from "~/content/images"
import { about, disciplines, site } from "~/content/site"

// Per-route head tags (T-016): title, description, canonical, Open Graph and
// Twitter card with the share image (public/og.png, built by
// `npm run og`). URLs are absolute on site.origin: the Cloudflare Pages
// address until a personal domain exists (D37, O12).

export const shareImage = { path: "/og.png", width: 1200, height: 630, alt: `${site.name}, ${site.role}` }

/** Absolute URL of a site path ("/", "/work/", "/work/<slug>/"). Pages end in "/":
 * Cloudflare Pages serves work/index.html at /work/ and redirects /work (308). */
export function absoluteUrl(path: string) {
  return `${site.origin}${path}`
}

/** The headshot's largest WebP (800 px square) as an absolute URL, once the image pipeline has it (T-066). */
function headshotUrl(): string | undefined {
  const r = (images as Record<string, ImageRecord>)[about.headshot]
  return r ? absoluteUrl(`${r.base}${r.widths[r.widths.length - 1]}.webp`) : undefined
}

/** Head tags for the 404 page: not indexed, no canonical (T-016), left out of
 * sitemap.xml. Used by the catch-all route and by the root error boundary,
 * which shows the 404 for an unknown slug under /work/ or /notes/ (T-034). */
export function notFoundMeta(): MetaDescriptor[] {
  return [
    { title: `Page not found — ${site.name}` },
    { name: "description", content: `This page isn't on ${site.name}'s portfolio. Head back to the front page, or pick a section: Story, Work or Contact.` },
    { name: "robots", content: "noindex" },
  ]
}

export function seo({
  title,
  description,
  path,
  type = "website",
  noindex = false,
  image = shareImage,
}: {
  title: string
  description: string
  path: string
  type?: "website" | "article"
  /** Keep the page out of search (Notes while hidden, D36). */
  noindex?: boolean
  /** Share image; defaults to the site's (public/og.png). Must be 1200 × 630. */
  image?: { path: string; alt: string; width?: number; height?: number }
}): MetaDescriptor[] {
  const url = absoluteUrl(path)
  const imageUrl = absoluteUrl(image.path)
  const imageSize = { width: image.width ?? shareImage.width, height: image.height ?? shareImage.height }
  return [
    { title },
    { name: "description", content: description },
    ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: type },
    { property: "og:site_name", content: site.name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: imageUrl },
    { property: "og:image:width", content: String(imageSize.width) },
    { property: "og:image:height", content: String(imageSize.height) },
    { property: "og:image:alt", content: image.alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
    { name: "twitter:image:alt", content: image.alt },
  ]
}

/**
 * JSON-LD for the home page (one @graph): ProfilePage whose mainEntity is the
 * Person, plus WebSite (Google uses WebSite.name for the site name in results).
 * Only facts the site already states. `image` is the owner's headshot, only
 * once the image pipeline has it (T-066; never the logo as a person's image).
 */
export function personJsonLd(): MetaDescriptor {
  const home = absoluteUrl("/")
  const image = headshotUrl()
  const person = {
    "@type": "Person",
    "@id": `${home}#person`,
    name: site.name,
    jobTitle: site.title,
    description: site.role,
    url: home,
    sameAs: site.profiles.map((p) => p.href),
    knowsAbout: disciplines.map((d) => d.label),
    ...(image ? { image } : {}),
  }
  return {
    "script:ld+json": {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "ProfilePage", "@id": `${home}#profile`, url: home, name: `${site.name} — ${site.title}`, mainEntity: { "@id": person["@id"] } },
        person,
        { "@type": "WebSite", "@id": `${home}#website`, url: home, name: site.name, publisher: { "@id": person["@id"] } },
      ],
    },
  }
}

/** JSON-LD for /about (T-057): an AboutPage about the Person described on home (same @id). */
export function aboutJsonLd(name: string): MetaDescriptor {
  const home = absoluteUrl("/")
  const url = absoluteUrl("/about/")
  const image = headshotUrl()
  return {
    "script:ld+json": {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "AboutPage", "@id": `${url}#page`, url, name, mainEntity: { "@id": `${home}#person` } },
        { "@type": "Person", "@id": `${home}#person`, name: site.name, url: home, sameAs: site.profiles.map((p) => p.href), ...(image ? { image } : {}) },
      ],
    },
  }
}

export type NoteFaq = readonly { q: string; a: string }[]

/**
 * JSON-LD for a published note: TechArticle, plus FAQPage when the note
 * exports `faq` (the same questions and answers shown in its FAQ section).
 * Every URL comes from site.origin, so a domain change is one edit (D37).
 */
export function noteJsonLd(note: NoteMeta, faq?: NoteFaq): MetaDescriptor[] {
  const url = absoluteUrl(`/notes/${note.slug}/`)
  const article = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: plainTitle(note.title),
    description: note.standfirst,
    datePublished: note.date,
    dateModified: note.date,
    image: absoluteUrl((note.cover ?? shareImage).path),
    mainEntityOfPage: url,
    url,
    author: { "@type": "Person", name: site.name, url: absoluteUrl("/"), sameAs: site.profiles.map((p) => p.href) },
  }
  const out: MetaDescriptor[] = [{ "script:ld+json": article }]
  if (faq?.length) {
    out.push({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    })
  }
  return out
}
