// Which private originals are published, where, and with what alt text
// (T-029). An allowlist on purpose: anything copied into public/ ships with
// the site, so a file is processed only when it is listed here AND exists.
// Sources live in docs/project-memory/private/ (git-ignored, owner's machine).
//
// key   → app/content/images.ts key and public/images/<key>/
// src   → path under docs/project-memory/private/
// page  → PDF page to render (1-based), for PDFs only
// alt   → real alt text: what the image shows, from the content files
// crop  → width / height: cut a tall capture to its top at that ratio
// frame → compose a cover in the browser frame (T-062): { width, height, inset, topInset }
// blur  → boxes { left, top, width, height } in the original's pixels to blur
// widths → output widths, when not the default `widths` below
// square → cut to a square (from the top if taller, both sides if wider)
// minSide → skip the image unless its short side is at least this many px
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { certificateGroups } from "../../app/content/certificates.ts"
import { caseStudies } from "../../app/content/caseStudies.ts"
import { thumbKey, workIndex } from "../../app/content/projects.ts"
import { shortNotes } from "../../app/content/shortNotes.ts"
import { about, site } from "../../app/content/site.ts"

const privateDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../docs/project-memory/private")

const CERT_DIR = "certificates/Google IT Automation with Python Professional Certificates"

// Certificate image key (`image` in certificates.ts) → its PDF.
const certificatePdfs = {
  "google-it-automation": "Google IT Automation with Python Professional Certificate.pdf",
  "crash-course-on-python": "Crash Course on Python.pdf",
  "python-operating-system": "Using Python to Interact with Opertaing System.pdf",
  "git-and-github": "Introduction to GIT and GITHUB.pdf",
  "troubleshooting-debugging": "Troubleshooting and Debugging Techniques.pdf",
  "configuration-management-cloud": "Configuration Management and the Cloud.pdf",
  "automating-real-world-tasks": "Automating Real-World Tasks with Python.pdf",
  "pcap-programming-essentials": "PCAP Programming Essentials in Python VU-ITU-DTC-PCAP--certificate_signed.pdf",
  "wordpress-full-website": "Build a Full Website using WordPress Coursera ZBFG4GX9QLXU.pdf",
  "wordpress-free-website": "Certificate Build a free website with WordPress.pdf",
  "wordpress-seo-traffic": "Coursera IHCVVH4HW1UM.pdf",
  "wordpress-business-blog": "Use WordPress to Create a Blog for your Business Coursera UKPCR18L3U36.pdf",
}

const certificates = certificateGroups.flatMap((g) =>
  g.items.map((c) => {
    const file = certificatePdfs[c.image]
    if (!file) throw new Error(`No PDF mapped for certificate image "${c.image}" (tools/images/sources.mjs)`)
    return {
      key: `certificates/${c.image}`,
      src: `${CERT_DIR}/${file}`,
      page: 1,
      widths: [320, 480, 640, 768, 1024, 1600],
      // Commas, not "·": screen readers read the middle dot aloud.
      alt: `Certificate: ${c.title}, ${g.issuer.replace(/ · /g, ", ")}, ${c.year}`,
    }
  }),
)

// Case-study screenshots (T-015): the cover and the figures named in
// app/content/caseStudies.ts, from private/project-assets/<slug>/ (owner's
// file names). Permission granted for every project (C-001, owner 2026-10-25);
// a figure whose file is missing keeps its "[ Screenshot … ]" slot.
// Covers (T-062, owner 2026-11-26): one browser-frame style for every
// project, composed by build.mjs (`frame`): the capture's top in a square
// ink-bordered window with an empty address bar (no text baked in) on the
// paper ground, bleeding off the bottom edge, with the cards' hard shadow.
// `cover` is 4:3 (home and /work cards, the case-study header on phones);
// `header` is 16:5 (the case-study header from lg), the window centred.
// Each slot has the same ratio as its image, so nothing is cropped (CLS 0).
// Figures are cropped top-anchored to 16:10 (their slot).
// Product Image Studio (C-010): only 4.png (the Review tab) is published, as
// its /work thumbnail (owner's OK, 2026-12-02). It shows no folder paths or
// user name (1.png and 7.png do: not listed); its "PROJECT …" badge names the
// client, so it's blurred.
// `blur`: boxes in the original's pixels, blurred before anything else, for
// every image made from that file. ZCS-admin.png: the names in the Recent
// Activity Feed (already blurred in the capture, one still faintly legible).
const blur = {
  // product-image-studio/4.png: the header's project badge (the client's name).
  "4.png": [{ left: 322, top: 30, width: 228, height: 52 }],
  "ZCS-admin.png": [{ left: 400, top: 1350, width: 500, height: 470 }],
  // ZCS-desktop.png (T-078, owner 2026-11-27): personal details on the public
  // site, for every image or video made from it: the header's Call button;
  // the CEO's name (Company Information "Contact Person" and the CEO
  // Message); Our Team (Managing Director, branch managers, advisors); the
  // contact section (each branch's address, phone and email, and the phone
  // under the form); the footer's Contact Us column and Call button.
  "ZCS-desktop.png": [
    { left: 1450, top: 70, width: 270, height: 72 },
    { left: 1210, top: 1475, width: 240, height: 50 },
    { left: 550, top: 2318, width: 240, height: 42 },
    { left: 470, top: 7920, width: 600, height: 90 },
    { left: 210, top: 8430, width: 1500, height: 70 },
    { left: 210, top: 8835, width: 1500, height: 70 },
    { left: 1010, top: 10270, width: 640, height: 850 },
    { left: 280, top: 10745, width: 620, height: 65 },
    { left: 1340, top: 11420, width: 340, height: 270 },
    { left: 1340, top: 11750, width: 300, height: 75 },
  ],
  // aerosoft-desktop.png (owner, 2026-11-27): the footer's contact details
  // (email, phone, WhatsApp) and the third-party developer credit with its
  // phone number. All at the page foot: the cover and Fig. 1 still don't reach them.
  "aerosoft-desktop.png": [
    { left: 255, top: 10925, width: 260, height: 40 },
    { left: 255, top: 10975, width: 150, height: 40 },
    { left: 260, top: 11117, width: 300, height: 40 },
    { left: 975, top: 11272, width: 380, height: 40 },
  ],
}
// `top`: px cut off the original's top first. ZCS-desktop.png was captured
// logged in, with a "Super-admin preview available" bar over the site (51 px).
const top = { "ZCS-desktop.png": 51 }
// Phone screen inside the 1280 × 800 video frame (9:16, ink border, paper around).
const PHONE = { width: 432, height: 768 }
const cardFrame = { width: 1600, height: 1200, inset: 0.06, topInset: 0.08 }
const headerFrame = { width: 2400, height: 750, inset: 0.16, topInset: 0.1 }
const work = Object.entries(caseStudies).flatMap(([slug, c]) => {
  const cover = { src: `project-assets/${slug}/${c.cover.src}`, alt: c.cover.alt, blur: blur[c.cover.src] }
  return [
    { key: `work/${slug}/cover`, ...cover, frame: cardFrame },
    { key: `work/${slug}/header`, ...cover, frame: headerFrame, widths: [1024, 1600, 2400] },
    ...c.visuals.map((v, i) =>
      "video" in v && v.video === "phone"
        ? { key: `work/${slug}/fig-${i + 1}`, src: `project-assets/${slug}/${v.src}`, alt: v.alt, blur: blur[v.src], top: top[v.src], phoneStill: { width: 1280, height: 800, phone: PHONE } }
        : { key: `work/${slug}/fig-${i + 1}`, src: `project-assets/${slug}/${v.src}`, alt: v.alt, crop: 16 / 10, blur: blur[v.src], top: top[v.src] },
    ),
    // T-078: a figure marked `video` also gets a full-page scroll video, 1280 × 800
    // (its still above is the poster: the same first frame). "phone": the phone
    // screen framed on paper. `videoSeconds`: a cap (Sterlington: 5–6 s, owner).
    ...c.visuals.flatMap((v, i) =>
      "video" in v && v.video
        ? [
            {
              key: `work/${slug}/fig-${i + 1}-video`,
              src: `project-assets/${slug}/${v.src}`,
              alt: v.alt,
              blur: blur[v.src],
              top: top[v.src],
              video: { width: 1280, height: 800, ...(v.video === "phone" ? { phone: PHONE } : {}), ...(c.videoSeconds ? { maxSeconds: c.videoSeconds } : {}) },
            },
          ]
        : [],
    ),
  ]
})

// Short case notes (T-064): the same framed cover and header, and their
// figures: desktop captures cropped 16:10 from `top` (a part below the
// cover), phone captures 3:4 from the top (the Ghost Digital and GDDLTD
// phone captures are transparent from row 785, where the capture tool
// missed part of the page, so a taller crop would show a gap).
const notes = shortNotes.flatMap((n) => {
  const cover = { src: `project-assets/${n.slug}/${n.cover.src}`, alt: n.cover.alt }
  return [
    { key: `work/${n.slug}/cover`, ...cover, frame: cardFrame },
    { key: `work/${n.slug}/header`, ...cover, frame: headerFrame, widths: [1024, 1600, 2400] },
    ...n.figures.map((f, i) => ({
      key: `work/${n.slug}/fig-${i + 1}`,
      src: `project-assets/${n.slug}/${f.src}`,
      alt: f.alt,
      crop: f.shape === "phone" ? 3 / 4 : 16 / 10,
      top: f.top,
      ...(f.shape === "phone" ? { widths: [240, 360, 548] } : {}),
    })),
  ]
})

// /work thumbnails (T-035, layout A, owner 2026-12-01): every index row gets
// a small cover in the same browser frame. Case studies and case notes reuse
// their cover's capture (and its blur boxes); the other rows name a capture in
// `thumb` (projects.ts). Shown at 96 px (lg) / 88 px (phone), so 120 / 192 /
// 288 cover 1× to 3× screens.
const thumbs = workIndex.flatMap((r) => {
  const cs = "caseStudy" in r && r.caseStudy ? { slug: r.caseStudy, src: caseStudies[r.caseStudy].cover.src } : null
  const sn = "shortNote" in r && r.shortNote ? shortNotes.find((n) => n.slug === r.shortNote) : null
  const file = cs ? `${cs.slug}/${cs.src}` : sn ? `${sn.slug}/${sn.cover.src}` : "thumb" in r ? r.thumb : null
  if (!file) return []
  const name = cs ? cs.src : sn ? sn.cover.src : file.split("/").pop()
  return [{ key: thumbKey(r), src: `project-assets/${file}`, alt: `${r.name}: the site's home page`, blur: blur[name], frame: cardFrame, widths: [120, 192, 288] }]
})

// Headshot (T-066): the owner's photo, saved as private/headshot/headshot.jpg
// (or .jpeg / .png / .webp). Published square at 256 / 512 / 800 (the short
// About, /about and the Person JSON-LD), only when its short side is at least
// 800 px (owner, Phase 3 plan); EXIF (location, camera) is stripped like
// every image. No photo yet: skipped, and the site shows no photo and no box.
const headshotSrc =
  ["jpg", "jpeg", "png", "webp"].map((ext) => `headshot/headshot.${ext}`).find((f) => fs.existsSync(path.join(privateDir, f))) ??
  "headshot/headshot.jpg"
const headshot = { key: about.headshot, src: headshotSrc, alt: site.name, square: true, minSide: 800, widths: [256, 512, 800] }

export const sources = [...certificates, ...work, ...notes, ...thumbs, headshot]
// T-076: 480 and 768 close the gaps that made covers jump a size (a 386 px
// card took the 640; a 2× phone needing 658 took the 1024); 640 and 1600
// stay for 2× screens and the certificates' full-size link. Certificates also
// get 320 (they show at 232 px); phone figures 240 / 360 / 548 (158–175 px).
export const widths = [480, 640, 768, 1024, 1600]
