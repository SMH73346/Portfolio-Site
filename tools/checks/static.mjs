// Static checks on the production build and the source (no browser):
// the prerendered Certificates section (T-030: between Work and Contact, every
// certificate, image links to files that exist, the exact Verify links, no
// dialog in the HTML), dangerouslySetInnerHTML used nowhere, and the
// prerendered /work lists every project in the index (T-024), and each
// case study is prerendered in full (T-015); per-page SEO tags, sitemap,
// robots, JSON-LD and the share image (T-016); Notes in its current state
// (hidden or live, T-019).
// Run with `npm run check` (ignores the base URL it's given).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { caseStudies } from "../../app/content/caseStudies.ts"
import { heroSkills } from "../../app/content/heroSkills.ts"
import { industries, workIndex } from "../../app/content/projects.ts"
import { certificateGroups } from "../../app/content/certificates.ts"
import { cv } from "../../app/content/cv.ts"
import { images } from "../../app/content/images.ts"
import { videos } from "../../app/content/videos.ts"
import { shortNotes } from "../../app/content/shortNotes.ts"
import { workWithMe } from "../../app/content/skills.ts"
import { testimonials } from "../../app/content/testimonials.ts"
import { disciplines, hero, site } from "../../app/content/site.ts"
import { isLive, isPublished, visible } from "../../app/content/notesModel.ts"
import { readNotes } from "../notes/source.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const client = path.join(repo, "build/client")
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
const unescape = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')

// 1. The Certificates section, on /about since D48 (T-030, T-060).
const home = fs.readFileSync(path.join(client, "index.html"), "utf8")
ok("prerendered index.html: no Certificates section on home (D48)", !home.includes('id="certificates"'))
const html = fs.readFileSync(path.join(client, "about", "index.html"), "utf8")

// 0. Page order after Phase 2 (D47, T-061): home is Hero → Selected work →
// Story (short About, Experience, Services) → Latest notes (once live) →
// Contact; /about is its h1, the full About, Skills, How I work, then
// Certificates; no Skills or How I work on home. /about is indexable.
const inOrder = (h, ids) => {
  const at = ids.map((id) => h.indexOf(`id="${id}"`))
  return { pass: at.every((n, i) => n > 0 && (i === 0 || n > at[i - 1])), detail: ids.map((id, i) => `${id}@${at[i]}`).join(" ") }
}
{
  const homeIds = ["hero", "work", "story", "spread-about", "spread-experience", "spread-services", "spread-work-with-me", ...(home.includes('id="notes"') ? ["notes"] : []), "contact"]
  const o = inOrder(home, homeIds)
  ok("prerendered index.html: Hero → Work → Story (About, Experience, Services, How to work with me) → Latest notes → Contact (D47)", o.pass, o.detail)
  // T-070: How to work with me has both paths, every way to work, the hours,
  // a care-plan link to a page in the build, and no price (O22 is open).
  const card = home.match(/<article[^>]*aria-labelledby="spread-work-with-me"[\s\S]*?<\/article>/)?.[0] ?? ""
  const text = unescape(card.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
  const link = workWithMe.paths.find((p) => p.link)?.link
  const missing = [
    ...workWithMe.paths.map((p) => p.title),
    ...workWithMe.ways.items,
    "Pakistan time",
  ].filter((t) => !text.includes(t))
  const problems = [
    missing.length && `missing ${missing.join(", ")}`,
    link && !card.includes(`href="${link.href}"`) && "no care-plan link",
    link && !fs.existsSync(path.join(client, link.href, "index.html")) && `${link.href} not built`,
    /[$£€]\s?\d|\bRs\.?\s?\d|\bPKR\b|per hour|\/hr\b|\bfrom \d/i.test(text) && "a price",
  ].filter(Boolean)
  ok("index.html: How to work with me (T-070) complete, care link lands, no price", problems.length === 0, problems.join("; ") || `${workWithMe.ways.items.length} ways, link ${link?.href}`)
  ok("prerendered index.html: no Skills or How I work on home (on /about, D47)", !home.includes('id="spread-skills"') && !home.includes('id="how-title"'))
  const a = inOrder(html, ["main", "spread-skills", "how-title", "certificates"])
  const h1 = html.indexOf("<h1")
  ok("prerendered about/index.html: h1, then Skills → How I work → Certificates", a.pass && h1 > html.indexOf('id="main"') && h1 < html.indexOf('id="spread-skills"'), a.detail)
  const aboutHead = html.slice(html.indexOf("<head>"), html.indexOf("</head>"))
  ok("about/index.html: indexable (no noindex) with JSON-LD AboutPage", !/name="robots"[^>]*noindex/.test(aboutHead) && aboutHead.includes('"@type":"AboutPage"'))
}

// /cv (T-072): prerendered and indexable, one h1, the five sections, every
// job from cv.ts, a download link to the PDF that exists, no phone number
// (D35), and the "Remote roles" link to it from home's Contact.
{
  const html = fs.readFileSync(path.join(client, "cv", "index.html"), "utf8")
  const body = html.slice(html.indexOf("<main"), html.indexOf("</main>"))
  const text = unescape(body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
  const head = html.slice(html.indexOf("<head>"), html.indexOf("</head>"))
  const pdf = body.match(/href="(\/cv\/[^"]+\.pdf)"[^>]*download/)?.[1]
  const home = fs.readFileSync(path.join(client, "index.html"), "utf8")
  const problems = [
    (body.match(/<h1\b/g) ?? []).length !== 1 && "h1 count",
    /name="robots"[^>]*noindex/.test(head) && "noindex",
    ...["Summary", "Experience", "Skills", "Education", "Certificates"].filter((h) => !new RegExp(`<h2[^>]*>${h}</h2>`).test(body)).map((h) => `no ${h}`),
    ...cv.experience.filter((j) => !text.includes(j.title)).map((j) => `missing job ${j.title}`),
    !pdf && "no PDF download link",
    pdf && !fs.existsSync(path.join(client, pdf)) && `${pdf} not in the build`,
    /tel:|\+92|\b0?3\d{2}[- ]?\d{7}\b/.test(body) && "a phone number",
    !home.includes('href="/cv/"') && "home's Contact doesn't link to /cv/",
  ].filter(Boolean)
  ok("prerendered cv/index.html: indexable, complete, PDF link, no phone number, linked from Contact", problems.length === 0, problems.join("; ") || `${cv.experience.length} jobs, ${pdf}`)
}
const at = (id) => html.indexOf(`id="${id}"`)
ok(
  "prerendered about/index.html: Certificates comes after How I work",
  at("how-title") > 0 && at("how-title") < at("certificates"),
  `how-title ${at("how-title")}, certificates ${at("certificates")}`,
)
const section = html.slice(at("certificates"), html.indexOf("</main>"))
const toggle = section.match(/<button[^>]*data-cert-toggle[^>]*>/)?.[0] ?? ""
const list = section.match(/<ul[^>]*data-cert-list[^>]*>/)?.[0] ?? ""
ok(
  "Certificates: the 4 WordPress projects are a collapsed list (button aria-expanded=false → hidden list)",
  /aria-expanded="false"/.test(toggle) && /aria-controls="certificates-web-list"/.test(toggle) && /id="certificates-web-list"/.test(list) && /class="hidden"/.test(list),
  `${toggle.slice(0, 60)} … ${list}`,
)
const text = unescape(section.replace(/<[^>]+>/g, " "))
const all = certificateGroups.flatMap((g) => g.items)
const absent = all.filter((c) => !text.includes(c.title.split(" — ")[0]))
ok("Certificates: every certificate title is in the HTML", absent.length === 0, absent.map((c) => c.title).join(", ") || `${all.length} titles`)
// Image links: Google and PCAP (the 6 courses and the 4 WordPress projects are rows with Verify only).
const imageLinks = [...section.matchAll(/<a [^>]*href="(\/images\/certificates\/[^"]+)"[^>]*aria-label="View larger: [^"]+"/g)].map((m) => m[1])
const missingFiles = imageLinks.filter((href) => !fs.existsSync(path.join(client, href)))
ok(
  "Certificates: 2 image links, each to a full-size file that exists (works without JS)",
  imageLinks.length === 2 && missingFiles.length === 0,
  `${imageLinks.length} links${missingFiles.length ? "; missing " + missingFiles.join(", ") : ""}`,
)
const verifyTags = [...section.matchAll(/<a [^>]*href="(https:\/\/[^"]+)"[^>]*>/g)]
const verifyHrefs = verifyTags.map((m) => unescape(m[1])).sort()
const expected = all.flatMap((c) => (c.verify ? [c.verify] : [])).sort()
const badTabs = verifyTags.filter((m) => !/target="_blank"/.test(m[0]) || !/rel="noreferrer"/.test(m[0]))
ok(
  "Certificates: exactly the Verify links in certificates.ts, new tab + noreferrer (none for PCAP, C-008)",
  JSON.stringify(verifyHrefs) === JSON.stringify(expected) && badTabs.length === 0,
  `${verifyHrefs.length}/${expected.length} links${badTabs.length ? `; ${badTabs.length} without target/rel` : ""}`,
)
ok("Certificates: no dialog in the prerendered HTML (opens on demand)", !/role="dialog"/.test(html))

// 2. dangerouslySetInnerHTML is used nowhere in app/.
const offenders = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (/\.(tsx?|jsx?|mdx?)$/.test(e.name) && fs.readFileSync(p, "utf8").includes("dangerouslySetInnerHTML")) offenders.push(path.relative(repo, p))
  }
})(path.join(repo, "app"))
ok("dangerouslySetInnerHTML is used nowhere in app/", offenders.length === 0, offenders.join(", "))

// 3. Prerendered /work: one row per workIndex entry, every name present (T-024).
const src = fs.readFileSync(path.join(repo, "app/content/projects.ts"), "utf8")
const indexSrc = src.slice(src.indexOf("export const workIndex"))
const names = [...indexSrc.matchAll(/^\s{4}name: "([^"]+)"/gm)].map((m) => m[1].replace(/&/g, "&amp;"))
const work = fs.readFileSync(path.join(repo, "build/client/work/index.html"), "utf8")
// One <li class="wr-row …"> per entry (linked rows also hold an inert band copy of their cells).
const rows = (work.match(/<li[^>]*class="wr-row /g) ?? []).length
const missing = names.filter((n) => !work.includes(n))
ok(
  "prerendered work/index.html: every index row",
  names.length > 0 && rows === names.length && missing.length === 0,
  `${rows}/${names.length} rows${missing.length ? "; missing " + missing.join(", ") : ""}`,
)

// 3b. /work thumbnails (T-035): every row with a capture (its own `thumb`, or
// the cover of its case study / case note) has a built thumbnail in the page;
// the others show the empty striped frame; the home index stays text only.
{
  const kebab = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  const problems = []
  let shown = 0
  for (const r of workIndex) {
    const key = `work/thumb/${kebab(r.name)}`
    const source = r.thumb || r.caseStudy || r.shortNote
    if (source && !images[key]) problems.push(`${r.name}: no image ${key}`)
    else if (images[key] && !work.includes(`/images/${key}/`)) problems.push(`${r.name}: thumbnail not in /work`)
    else if (images[key]) shown++
  }
  const frames = (work.match(/class="area-thumb relative/g) ?? []).length
  if (frames !== workIndex.length) problems.push(`${frames} thumbnail frames for ${workIndex.length} rows`)
  const home = fs.readFileSync(path.join(client, "index.html"), "utf8")
  if (home.includes("/images/work/thumb/")) problems.push("thumbnails on the home index")
  ok("work/index.html: a thumbnail frame per row (T-035), images where a capture exists, none on home", problems.length === 0, problems.join("; ") || `${shown} images, ${workIndex.length - shown} empty frames`)
}

// 4. Prerendered case studies (T-015): one h1, every section, the facts,
// previous / next to the other two, a screenshot slot (or image) for the
// cover and each figure, the gaps as visible [VERIFY: …], and nothing from
// the old summary page.
const slugs = Object.keys(caseStudies)
for (const slug of slugs) {
  const c = caseStudies[slug]
  const page = fs.readFileSync(path.join(client, "work", slug, "index.html"), "utf8")
  const body = page.slice(page.indexOf("<main"), page.indexOf("</main>"))
  const plain = unescape(body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
  const h1s = (body.match(/<h1\b/g) ?? []).length
  const sections = ["Overview", "Challenge", "My role", "Solution", "Visuals", "Results"].filter((h) => !new RegExp(`<h2[^>]*>${h}`).test(body))
  const facts = ["Stack", "Role", "Timeline", "Links"].filter((f) => !new RegExp(`<dt[^>]*>${f}</dt>`).test(body))
  const others = slugs.filter((o) => o !== slug && !body.includes(`href="/work/${o}/"`))
  // Image slots only (a scroll video's <source src> files aren't slots, T-078).
  const slots = (body.match(/\[ Screenshot[^\]]*\]/g) ?? []).length + (body.match(/src="\/images\/work\/[^"]*\.(?:webp|avif|png|jpe?g)"/g) ?? []).length
  const verifyWanted = JSON.stringify(c).match(/\[VERIFY/g)?.length ?? 0
  const verifyShown = plain.match(/\[VERIFY/g)?.length ?? 0
  const missing = [
    h1s !== 1 && `${h1s} h1`,
    sections.length && `sections ${sections.join(", ")}`,
    facts.length && `facts ${facts.join(", ")}`,
    others.length && `links to ${others.join(", ")}`,
    slots !== 1 + c.visuals.length && `${slots} screenshot slots`,
    verifyShown < verifyWanted && `${verifyShown}/${verifyWanted} [VERIFY]`,
    /written in stage 4/.test(body) && "old summary text",
  ].filter(Boolean)
  ok(`prerendered work/${slug}: long-read complete`, missing.length === 0, missing.join("; ") || `${c.solution.steps.length} solution boxes, ${verifyShown} [VERIFY] shown`)

  // Result tiles (T-063): one per stat, only with the client's recorded
  // approval and a source on every stat; none (no empty list) otherwise.
  const list = body.match(/<ul aria-label="Results in numbers"[\s\S]*?<\/ul>/)?.[0] ?? ""
  const tiles = (list.match(/<li\b/g) ?? []).length
  const want = c.statsApproval ? (c.stats?.length ?? 0) : 0
  const tileText = unescape(list.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
  const tileProblems = [
    tiles !== want && `${tiles} tiles, want ${want}`,
    want > 4 && "more than 4 stats",
    c.stats?.some((s) => !s.source) && "a stat without a source",
    want > 0 && c.stats.filter((s) => !tileText.includes(s.label)).map((s) => `missing "${s.label}"`).join(", "),
    /\[VERIFY/.test(list) && "[VERIFY] in a tile",
  ].filter(Boolean)
  ok(`prerendered work/${slug}: result tiles`, tileProblems.length === 0, tileProblems.join("; ") || (want ? `${tiles} tiles, approved ${c.statsApproval.date}` : "none (no approved numbers)"))
}

// 4b. Short case notes (T-064): one h1, "What I did" and "Visuals", a
// Result only when the data has one, the facts (Timeline only when given),
// an image for the cover and each figure, previous / next to the other
// notes, its /work row linking here, and no [VERIFY] (owner: none on these pages).
const workPage = fs.readFileSync(path.join(client, "work", "index.html"), "utf8")
for (const n of shortNotes) {
  const page = fs.readFileSync(path.join(client, "work", n.slug, "index.html"), "utf8")
  const body = page.slice(page.indexOf("<main"), page.indexOf("</main>"))
  const plain = unescape(body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
  const h2 = (h) => new RegExp(`<h2[^>]*>${h}</h2>`).test(body)
  const facts = ["Stack", "Role", ...(n.facts.timeline ? ["Timeline"] : []), "Links"].filter((f) => !new RegExp(`<dt[^>]*>${f}</dt>`).test(body))
  const others = shortNotes.filter((o) => o.slug !== n.slug && !body.includes(`href="/work/${o.slug}/"`)).map((o) => o.slug)
  const images = (body.match(new RegExp(`src="/images/work/${n.slug}/`, "g")) ?? []).length
  const problems = [
    (body.match(/<h1\b/g) ?? []).length !== 1 && "h1 count",
    !h2("What I did") && "no What I did",
    !h2("Visuals") && "no Visuals",
    h2("Result") !== !!n.result && "Result section doesn't match the data",
    !n.facts.timeline && /<dt[^>]*>Timeline<\/dt>/.test(body) && "Timeline shown without data",
    facts.length && `facts ${facts.join(", ")}`,
    others.length && `links to ${others.join(", ")}`,
    images !== 1 + n.figures.length && `${images} images, want ${1 + n.figures.length}`,
    /\[VERIFY|\[ Screenshot/.test(plain) && "a [VERIFY] or empty slot",
    !workPage.includes(`href="/work/${n.slug}/"`) && "no /work row link",
  ].filter(Boolean)
  ok(`prerendered work/${n.slug}: short case note`, problems.length === 0, problems.join("; ") || `${n.figures.length} figures${n.result ? ", result" : ""}`)
}

// 4g. Responsive images (T-076): every published image offers 480 and 768
// when its source is wide enough, and every listed width is on disk. Own sets:
// the wide case-study headers, the headshot, and the phone figures (548 px
// captures: 240 / 360 / 548).
{
  const problems = []
  for (const [key, r] of Object.entries(images)) {
    if (key.endsWith("/header") || key === "about/headshot" || r.width < 600) continue
    for (const w of [480, 768]) if (r.width >= w && !r.widths.includes(w)) problems.push(`${key} lacks ${w}`)
    for (const w of r.widths) for (const ext of ["avif", "webp"]) if (!fs.existsSync(path.join(client, r.base, `${w}.${ext}`))) problems.push(`${key} ${w}.${ext} missing`)
  }
  ok("responsive images (T-076): 480 / 768 offered where the source allows, every width built", problems.length === 0, problems.slice(0, 6).join("; ") || `${Object.keys(images).length} images`)
}

// 4h. Scroll videos (T-078): every video in videos.ts has both files on disk,
// each under ~2 MB, and a still (its poster) in images.ts; every case-study
// figure marked `video` renders a <video preload="none" muted loop playsinline>
// with WebM then MP4, and no play button in the prerendered HTML (it needs JS).
{
  const problems = []
  for (const [key, v] of Object.entries(videos)) {
    for (const f of [v.webm, v.mp4]) {
      const file = path.join(client, f)
      if (!fs.existsSync(file)) problems.push(`${f} missing`)
      else if (fs.statSync(file).size > 2.1 * 1024 * 1024) problems.push(`${f} ${(fs.statSync(file).size / 1048576).toFixed(1)} MB`)
    }
    if (!images[key.replace(/-video$/, "")]) problems.push(`${key}: no still`)
  }
  for (const [slug, c] of Object.entries(caseStudies)) {
    c.visuals.forEach((v, i) => {
      if (!v.video) return
      const key = `work/${slug}/fig-${i + 1}-video`
      const page = fs.readFileSync(path.join(client, "work", slug, "index.html"), "utf8")
      // This figure's own <video> (a page can have several).
      const tag = [...page.matchAll(/<video\b[^>]*>[\s\S]*?<\/video>/g)].map((m) => m[0]).find((t) => videos[key] && t.includes(videos[key].webm)) ?? ""
      if (!videos[key]) problems.push(`${key} not built`)
      else if (!/preload="none"/.test(tag) || !/muted/.test(tag) || !/loop/.test(tag) || !/playsInline|playsinline/.test(tag)) problems.push(`${slug}: video attributes`)
      else if (tag.indexOf(videos[key].webm) < 0 || tag.indexOf(videos[key].mp4) < tag.indexOf(videos[key].webm)) problems.push(`${slug}: sources not WebM then MP4`)
      if (/<button[^>]*aria-label="(Play|Pause) scroll/.test(page)) problems.push(`${slug}: play button prerendered`)
    })
  }
  ok("scroll videos (T-078): files under 2 MB with a still; figures render a lazy, muted, looping video", problems.length === 0, problems.join("; ") || `${Object.keys(videos).length} video(s)`)
}

// 4f. Booking link (T-071): nothing while site.booking.href is empty; once
// set, home's contact form links to it (new tab, noreferrer) and the CSP is
// untouched (a plain link: headers.mjs checks the policy itself).
{
  const homeHtml = fs.readFileSync(path.join(client, "index.html"), "utf8")
  const href = site.booking.href
  const shown = homeHtml.includes(site.booking.label)
  const tag = href ? homeHtml.match(new RegExp(`<a href="${href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>`))?.[0] ?? "" : ""
  const problems = href
    ? [!tag && "no booking link on home", tag && !/target="_blank"/.test(tag) && "not a new tab", tag && !/rel="noreferrer"/.test(tag) && "no noreferrer"].filter(Boolean)
    : [shown && "booking text shown without a URL"].filter(Boolean)
  ok("booking link (T-071): hidden until site.booking.href is set, then a new-tab link by the form", problems.length === 0, problems.join("; ") || (href ? `links ${href}` : "no URL yet: nothing shown"))
}

// 4e. Results strip (T-073): the hero's four numbers are on home, the
// counts match the data, the one result equals the case study's approved
// tile (same value, and that study has client approval), and every link
// lands on an id that exists on its target page.
{
  const { strip } = hero
  const homeHtml = fs.readFileSync(path.join(client, "index.html"), "utf8")
  const list = homeHtml.match(new RegExp(`<ul aria-label="${strip.label}"[\\s\\S]*?</ul>`))?.[0] ?? ""
  const text = unescape(list.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
  const c = caseStudies[strip.result.source.slug]
  const tile = c?.stats?.find((s) => s.label === strip.result.source.stat)
  const problems = []
  if ((list.match(/<li\b/g) ?? []).length !== 4) problems.push(`${(list.match(/<li\b/g) ?? []).length} items`)
  if (!text.includes(`${workIndex.length} ${strip.projects.label}`)) problems.push("project count")
  if (!text.includes(`${disciplines.length} ${strip.disciplines.label}`)) problems.push("discipline count")
  if (!tile || tile.value !== strip.result.value || !c.statsApproval) problems.push(`result "${strip.result.value}" vs tile "${tile?.value ?? "missing"}"${c?.statsApproval ? "" : ", no approval"}`)
  for (const s of [strip.years, strip.projects, strip.disciplines, strip.result]) {
    if (!list.includes(`href="${s.href}"`)) problems.push(`no link ${s.href}`)
    const [p, id] = s.href.split("#")
    const file = path.join(client, p.replace(/^\//, ""), "index.html")
    if (!fs.existsSync(file)) problems.push(`${p} not built`)
    else if (id && !fs.readFileSync(file, "utf8").includes(`id="${id}"`)) problems.push(`${s.href}: no #${id}`)
  }
  ok("results strip (T-073): 4 numbers, counts from the data, result = approved tile, links land", problems.length === 0, problems.join("; ") || text.trim())
}

// 4d. Industries (T-069): /work has an Industry filter with one chip per
// industry that has rows (no empty ones), and every case study and case note
// shows its index row's industry as a fact (none when the row has none).
{
  const used = Object.keys(industries).filter((k) => workIndex.some((r) => r.industry === k))
  const work = fs.readFileSync(path.join(client, "work", "index.html"), "utf8")
  const group = work.match(/aria-label="Filter by industry"[\s\S]*?<\/div>/)?.[0] ?? ""
  const chips = [...group.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => unescape(m[1]).trim())
  const problems = []
  if (JSON.stringify(chips) !== JSON.stringify(used.map((k) => industries[k]))) problems.push(`chips ${chips.join(", ") || "none"}, want ${used.map((k) => industries[k]).join(", ")}`)
  for (const slug of [...slugs, ...shortNotes.map((n) => n.slug)]) {
    const row = workIndex.find((r) => r.caseStudy === slug || r.shortNote === slug)
    const want = row?.industry ? industries[row.industry] : null
    const page = fs.readFileSync(path.join(client, "work", slug, "index.html"), "utf8")
    const got = page.match(/<dt[^>]*>Industry<\/dt><dd[^>]*><span>([^<]*)<\/span>/)?.[1] ?? null
    if ((got && unescape(got)) !== want) problems.push(`${slug}: ${got ?? "no industry"}, want ${want ?? "none"}`)
  }
  ok("industries (T-069): /work filter has only industries with rows; each case page shows its industry", problems.length === 0, problems.join("; ") || `${chips.length} industries: ${chips.join(", ")}`)
}

// 4i. Globe skills per project (T-074, D50): every skill a project lists is
// a tag on the hero globe (exact name), and home's prerendered case cards and
// index rows carry data-skills equal to their row's skills.
{
  const globe = new Set(heroSkills.map((s) => s.label))
  const problems = []
  for (const r of workIndex) for (const s of r.skills ?? []) if (!globe.has(s)) problems.push(`${r.name}: "${s}" isn't a globe tag`)
  const homeHtml = fs.readFileSync(path.join(client, "index.html"), "utf8")
  const marks = [...homeHtml.matchAll(/data-skills="([^"]*)"/g)].map((m) => m[1])
  if (marks.length < 3) problems.push(`only ${marks.length} data-skills on home`)
  const want = new Set(workIndex.map((r) => (r.skills ?? []).join("|")))
  for (const m of marks) if (!want.has(m)) problems.push(`home data-skills "${m}" matches no row`)
  ok("globe skills (T-074): project skills are globe tags; home cards and rows carry them", problems.length === 0, problems.join("; ") || `${workIndex.filter((r) => r.skills?.length).length} projects, ${marks.length} marked on home`)
}

// 4c. Testimonials (T-065): each page shows exactly the quotes with written,
// dated permission for it (home: those marked `home`, at most 2), and no
// quote without permission appears in any built page.
{
  // The rule restated here, not imported, so a bug in the site's filter shows up.
  const permitted = (t) => t.permission?.written === true && /^\d{4}-\d{2}-\d{2}$/.test(t.permission.date ?? "") && !!t.permission.via?.trim()
  const quotePages = { "": "index.html", ...Object.fromEntries([...slugs, ...shortNotes.map((n) => n.slug)].map((s) => [s, `work/${s}/index.html`])) }
  const problems = []
  let shown = 0
  for (const [key, file] of Object.entries(quotePages)) {
    const html = fs.readFileSync(path.join(client, file), "utf8")
    const block = html.match(/<section[^>]*data-testimonials=""[\s\S]*?<\/section>/)?.[0] ?? ""
    const got = (block.match(/<figure\b/g) ?? []).length
    const want = key === "" ? Math.min(2, testimonials.filter((t) => t.home && permitted(t)).length) : testimonials.filter((t) => t.project === key && permitted(t)).length
    if (got !== want) problems.push(`${file}: ${got} quotes, want ${want}`)
    shown += got
    for (const t of testimonials.filter((t) => !permitted(t))) {
      if (unescape(html).includes(t.quote.slice(0, 40))) problems.push(`${file}: a quote without written permission (${t.name})`)
    }
  }
  ok("testimonials: only quotes with written, dated permission", problems.length === 0, problems.join("; ") || `${shown} shown, ${testimonials.length} in the data`)
}

// 5. SEO (T-016): every indexable page has one title, a description, a
// canonical on site.origin matching its path, Open Graph + Twitter tags with
// the 1200 × 630 share image; sitemap.xml lists exactly those pages and
// robots.txt points to it; the home page carries JSON-LD ProfilePage + Person + WebSite; the 404
// is noindex, has no canonical and isn't in the sitemap.
const origin = site.origin
const pages = { "/": "index.html", "/work/": "work/index.html", "/about/": "about/index.html", "/cv/": "cv/index.html", ...Object.fromEntries([...slugs, ...shortNotes.map((n) => n.slug)].map((s) => [`/work/${s}/`, `work/${s}/index.html`])) }
const head = (file) => {
  const h = fs.readFileSync(path.join(client, file), "utf8")
  return h.slice(h.indexOf("<head>"), h.indexOf("</head>"))
}
const attr = (h, re) => h.match(re)?.[1] ?? null
const titles = new Set()
for (const [route, file] of Object.entries(pages)) {
  const h = head(file)
  const title = attr(h, /<title>([^<]*)<\/title>/)
  const description = attr(h, /<meta name="description" content="([^"]*)"/)
  const canonical = attr(h, /<link rel="canonical" href="([^"]*)"/)
  const want = `${origin}${route}`
  const og = ["og:title", "og:description", "og:url", "og:image", "og:type"].filter((k) => !h.includes(`property="${k}"`))
  const tw = ["twitter:card", "twitter:image"].filter((k) => !h.includes(`name="${k}"`))
  const problems = [
    (h.match(/<title>/g) ?? []).length !== 1 && "title count",
    !description && "no description",
    description && /\[VERIFY|\[PLACEHOLDER/.test(description) && "description has a marker",
    canonical !== want && `canonical ${canonical}`,
    attr(h, /property="og:url" content="([^"]*)"/) !== want && "og:url",
    attr(h, /property="og:image" content="([^"]*)"/) !== `${origin}/og.png` && "og:image",
    og.length && `missing ${og.join(", ")}`,
    tw.length && `missing ${tw.join(", ")}`,
    titles.has(title) && "duplicate title",
  ].filter(Boolean)
  titles.add(title)
  ok(`SEO ${route}: title, description, canonical, Open Graph, Twitter`, problems.length === 0, problems.join("; ") || title)
}
const png = fs.readFileSync(path.join(client, "og.png"))
const pngSize = png.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? [png.readUInt32BE(16), png.readUInt32BE(20)] : null
ok("SEO og.png is a 1200 × 630 PNG", pngSize?.[0] === 1200 && pngSize?.[1] === 630, `${pngSize?.join(" × ")}, ${(png.length / 1024).toFixed(0)} kB`)
const sitemap = fs.readFileSync(path.join(client, "sitemap.xml"), "utf8")
// Notes URLs are checked in section 6 (they appear only once Notes is live).
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !u.startsWith(`${origin}/notes/`)).sort()
const wantLocs = Object.keys(pages).map((r) => `${origin}${r}`).sort()
ok("SEO sitemap.xml lists exactly the indexable pages (not 404; Notes in section 6)", JSON.stringify(locs) === JSON.stringify(wantLocs), `${locs.length} URLs`)
const robots = fs.readFileSync(path.join(client, "robots.txt"), "utf8")
ok("SEO robots.txt allows crawling and names the sitemap", /User-agent: \*/.test(robots) && !/Disallow: \/\s*$/m.test(robots) && robots.includes(`Sitemap: ${origin}/sitemap.xml`))
const ld = head("index.html").match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1]
let graph = []
try {
  graph = JSON.parse(ld ?? "")["@graph"] ?? []
} catch {}
const person = graph.find((n) => n["@type"] === "Person") ?? null
const profilePage = graph.find((n) => n["@type"] === "ProfilePage")
const website = graph.find((n) => n["@type"] === "WebSite")
ok(
  "SEO home: JSON-LD ProfilePage → Person (name, url, profiles; no email) + WebSite",
  person?.name === site.name && person.url === `${origin}/` && person.sameAs?.length === site.profiles.length && !("email" in person) &&
    profilePage?.mainEntity?.["@id"] === person["@id"] && website?.name === site.name && website?.url === `${origin}/`,
  person ? `${person.name}, ${person.sameAs.length} profiles, ${graph.length} nodes` : "missing or invalid",
)
// T-066: the headshot. Once the pipeline has published it (images.ts has
// about/headshot): an 800 px square, shown on home's short About and on
// /about, and the Person JSON-LD (home and /about) has `image` = its 800 px
// WebP, which is in the build. Until then: no headshot <img> and no `image`.
{
  const rec = images["about/headshot"]
  const want = rec ? `${origin}${rec.base}${rec.widths.at(-1)}.webp` : undefined
  const shows = (file) => fs.readFileSync(path.join(client, file), "utf8").includes('src="/images/about/headshot/')
  const aboutLd = head("about/index.html").match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1]
  let aboutPerson = null
  try {
    aboutPerson = (JSON.parse(aboutLd ?? "")["@graph"] ?? []).find((n) => n["@type"] === "Person") ?? null
  } catch {}
  const problems = [
    rec && (rec.width !== rec.height || rec.width < 800) && `${rec.width}×${rec.height}, not an 800 px square`,
    !!rec !== shows("index.html") && (rec ? "not on home" : "home shows a headshot without the image"),
    !!rec !== shows("about/index.html") && (rec ? "not on /about" : "/about shows a headshot without the image"),
    person?.image !== want && `home JSON-LD image ${person?.image ?? "missing"}, want ${want ?? "none"}`,
    aboutPerson?.image !== want && `/about JSON-LD image ${aboutPerson?.image ?? "missing"}, want ${want ?? "none"}`,
    rec && !fs.existsSync(path.join(client, rec.base, `${rec.widths.at(-1)}.webp`)) && "its 800 px WebP isn't in the build",
  ].filter(Boolean)
  ok(
    "headshot (T-066): on home and /about and in the Person JSON-LD only once published",
    problems.length === 0,
    problems.join("; ") || (rec ? `${rec.width}×${rec.height}, ${want}` : "no photo yet: none shown, no JSON-LD image"),
  )
}

// D37: the production host is indexable, previews are not.
const hostHeaders = fs.readFileSync(path.join(client, "_headers"), "utf8")
const ruleOf = (pattern) => hostHeaders.split(/\n(?=\S)/).find((block) => block.startsWith(`${pattern}\n`)) ?? ""
ok(
  "SEO _headers: production host indexable, previews noindex (D37)",
  !/X-Robots-Tag/.test(ruleOf("https://:project.pages.dev/*")) &&
    !/X-Robots-Tag/.test(ruleOf("/*")) &&
    /X-Robots-Tag: noindex/.test(ruleOf("https://:version.:project.pages.dev/*")),
  `origin ${origin}`,
)
const notFound = fs.readFileSync(path.join(client, "404.html"), "utf8")
ok(
  "SEO 404.html: noindex, title and description, no canonical",
  /<meta name="robots" content="noindex"/.test(notFound) && /<title>Page not found/.test(notFound) && /<meta name="description"/.test(notFound) && !/rel="canonical"/.test(notFound),
)
// T-032: the 404 is "The Missing Page". Its only script is /404.js (it reads
// the path in the browser), so the HTML holds no requested path and the
// report link has no body; the h1 and the Contents links are plain HTML.
{
  const h1 = notFound.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ""
  const h1Text = h1.replace(/<(svg|span aria-hidden)[\s\S]*?<\/(svg|span)>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  const contents = notFound.match(/<nav aria-labelledby="nf-contents"[\s\S]*?<\/nav>/)?.[0] ?? ""
  const hrefs = [...contents.matchAll(/href="([^"]*)"/g)].map((m) => m[1])
  const scripts = [...notFound.matchAll(/<script\b[^>]*>/g)].map((m) => m[0])
  ok("404.html: h1 \"This page has been torn out.\"", h1Text === "This page has been torn out.", h1Text)
  ok("404.html: Contents links to About, Work, Contact", ["/about/", "/work/", "/#contact"].every((h) => hrefs.includes(h)), hrefs.join(" "))
  ok(
    "404.html: no requested path, report link without a body, one script (/404.js)",
    /data-nf-path="true" hidden=""/.test(notFound) && /data-nf-path-value="true"><\/span>/.test(notFound) && !/body=/.test(notFound) && scripts.length === 1 && scripts[0] === '<script src="/404.js">' && fs.existsSync(path.join(client, "404.js")),
    scripts.join(" "),
  )
}

// 6. Notes (D36, T-019), for whichever state the build is in. Hidden (fewer
// than NOTES_LIVE_AT published notes): every Notes page prerendered (drafts too) with
// noindex, and Notes absent from every other page's links, the sitemap, the
// head (feed link) and the build (no rss.xml). Live: the reverse — indexable,
// in the nav, sitemap and RSS (published notes only), drafts not built. Every
// Notes page: one h1 and no skipped heading levels.
{
  const notes = readNotes(path.join(repo, "app/content/notes"))
  const live = isLive(notes)
  const shown = visible(notes)
  const notePages = { "/notes/": "notes/index.html", ...Object.fromEntries(shown.map((n) => [`/notes/${n.slug}/`, `notes/${n.slug}/index.html`])) }
  const missing = Object.values(notePages).filter((f) => !fs.existsSync(path.join(client, f)))
  ok(`Notes (${live ? "live" : "hidden"}): /notes/ and every ${live ? "published" : "visible"} note prerendered`, missing.length === 0, missing.join(", ") || `${Object.keys(notePages).length} pages, ${notes.length} notes, ${notes.filter(isPublished).length} published`)
  const drafts = notes.filter((n) => !isPublished(n)).map((n) => `notes/${n.slug}/index.html`)
  if (live) ok("Notes live: drafts are not built", drafts.every((f) => !fs.existsSync(path.join(client, f))), drafts.filter((f) => fs.existsSync(path.join(client, f))).join(", "))

  const robots = Object.entries(notePages).filter(([, f]) => fs.existsSync(path.join(client, f))).map(([r, f]) => [r, /<meta name="robots" content="noindex"/.test(head(f))])
  ok(
    `Notes ${live ? "live: every Notes page indexable" : "hidden: every Notes page noindex"}`,
    robots.every(([, noindex]) => noindex === !live),
    robots.filter(([, noindex]) => noindex === live).map(([r]) => r).join(", ") || `${robots.length} pages`,
  )
  const others = Object.values(pages).map((f) => [f, fs.readFileSync(path.join(client, f), "utf8")])
  const linking = others.filter(([, h]) => /href="\/notes\//.test(h)).map(([f]) => f)
  const feedLinks = others.filter(([, h]) => /type="application\/rss\+xml"/.test(h)).map(([f]) => f)
  const mapped = (fs.readFileSync(path.join(client, "sitemap.xml"), "utf8").match(/<loc>[^<]*\/notes\/[^<]*<\/loc>/g) ?? []).length
  const rss = path.join(client, "notes", "rss.xml")
  if (!live) {
    ok(
      "Notes hidden: no link, feed link, sitemap entry or RSS anywhere",
      !linking.length && !feedLinks.length && !mapped && !fs.existsSync(rss),
      [linking.length && `links on ${linking.join(", ")}`, feedLinks.length && "feed link", mapped && `${mapped} sitemap entries`, fs.existsSync(rss) && "rss.xml exists"].filter(Boolean).join("; ") || `${others.length} other pages checked`,
    )
  } else {
    const published = notes.filter(isPublished)
    const items = fs.existsSync(rss) ? [...fs.readFileSync(rss, "utf8").matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1]).slice(1) : []
    const want = published.map((n) => `${site.origin}/notes/${n.slug}/`).sort()
    ok("Notes live: nav link on every page, feed link in the head", linking.length === others.length && feedLinks.length === others.length, `${linking.length}/${others.length} link, ${feedLinks.length}/${others.length} feed`)
    ok("Notes live: sitemap has /notes/ and every published note", mapped === published.length + 1, `${mapped} entries`)
    ok("Notes live: RSS lists exactly the published notes, absolute URLs", JSON.stringify([...items].sort()) === JSON.stringify(want), `${items.length} items`)
  }

  const order = []
  for (const [route, f] of Object.entries(notePages)) {
    if (!fs.existsSync(path.join(client, f))) continue
    const html = fs.readFileSync(path.join(client, f), "utf8")
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"))
    const levels = [...main.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]))
    const skips = levels.filter((l, i) => i > 0 && l > levels[i - 1] + 1)
    if (levels.filter((l) => l === 1).length !== 1 || levels[0] !== 1 || skips.length) order.push(`${route} ${levels.join("")}`)
  }
  ok("Notes: one h1 per page, no skipped heading levels", order.length === 0, order.join("; ") || `${Object.keys(notePages).length} pages`)
}

console.log(results.join("\n"))
