# Design guidelines — FOLIO · Riso Editorial

_Last updated: 2026-10-20_

**Source of truth:** [`reference/design/FOLIO.dc.html`](../../reference/design/FOLIO.dc.html) (Claude Design export, desktop 1440 + mobile 375; open it in a browser with `support.js` beside it). Where the build and the design disagree, the design wins unless it breaks accessibility, honesty or performance; then flag it and use the closest compliant option.

Exact token values and the contrast table live in the root [README](../../README.md#design-tokens) — not repeated here.

## Design files (`reference/design/`)

All are Claude Design exports; open in a browser with `support.js` beside them. Reference only, never imported.

| File | Covers |
|---|---|
| `FOLIO.dc.html` | Source of truth for the whole site (desktop 1440 + mobile 375): hero, Story spreads, Work, case study, Contact. Adjusted by D23, D24 |
| `FOLIO Work + Hero.dc.html` | New hero (rotating-word headline, D27) desktop + mobile with the mobile **Menu**; home Work section (3 featured + first 6 rows + "See all work (n) →"); the **`/work`** archive page with discipline and type filters, desktop + mobile (D25); Skills with the **"All certificates (n)"** expand (D25); motion notes for these screens |
| `FOLIO Contact Motion.dc.html` | Contact desktop + mobile, form states, Contact with reduced motion, and the motion spec for Contact |
| `ContactForm.dc.html` | The contact form on its own, every state: idle, error, sending, success, failure (Formspree, O14) |
| `Logo System.dc.html` | Logo explorations: "2a Folded SMH" (**chosen**, O8 — the site uses the one-colour `brand/smh-logo/smh-mark-mono.svg`) and "3a Blended SMH" (added 2026-10-23) |
| `Portfolio Concepts.dc.html` | Early hero concepts 1a–1e, desktop + mobile. History only |
| `TERRAIN.dc.html` | The runner-up concept (D14): hero, Story, Projects, case study. Source of the career chart idea (O1) only |
| `screenshots/2a.jpg` | Screenshot of logo option 2a |
| `FOLIO Certificates.dc.html` | The Certificates section (D32), three directions at 1440 + 375: **1a grid of paper cards (chosen)**, 1b editorial list with thumbnails, 1c sheets, plus 1d the certificate dialog open; tablet note (768: the WordPress cards 2 × 2, Google and PCAP full width). Motion for 1a: cards fade in and rise 12 px, 60 ms apart, 320 ms ease-out, once. Its order (WordPress first) is overridden by D32 |
| `uploads/` | Images pasted into the logo explorations. Only the small M mark is committed; the three Gmail-logo files (third-party trademark) stay on the owner's machine and are git-ignored (owner, 2026-10-23) |

### Brand files (O8)

Source: `C:\Users\Muhammad\Portfolio\brand\smh-logo\` (owner's folder, outside the repo; never moved or edited; `raster/` never goes into `public/`). In the repo: `public/brand/smh-mark.svg` (cleaned one-colour mark: `currentColor`, fold gaps as masks, viewBox 0 20 600 220), the inline `SmhMark` component (same geometry), `public/favicon.svg` (cleaned `favicon-s.svg`) and the icons built from it by `tools/brand/icons.mjs`; `tools/brand/smh-mark-lime.svg` (metadata-free copy of `avatar-smh-lime.svg`, the only coloured SVG of the mark) for the share image `public/og.png` (`tools/brand/og.mjs`: paper, name in Instrument Serif with the surname italic, role, the three discipline chips, the lime mark). The lockup (header, footer, menu) is the mark at cap height beside the name as text; below sm the header and menu show the mark alone.

### Design conflicts to ignore

The design files predate some decisions. Where they disagree with these, the decision wins:

- **"Folio/SMH" wordmark** → use `<Wordmark />` (full name, O8).
- **Amber error underline / amber error block** on form fields → errors use `--destructive` (O2), always with text. Amber stays a discipline fill.
- **Raw hex values** in the exports → use tokens from `app/app.css`; add a token if one is missing.
- Publication labels (issue, page, spread numbers, "Feature A") → removed (D24).
- **Open mobile menu**: no design file shows it (only the closed MENU button). Built in T-025 from the masthead's parts: a paper sheet from the top with the same header row (CLOSE in MENU's place), Story / Work / Contact as large serif rows on hairlines, then the profiles. Owner to review.

## The idea

The portfolio is a **living print publication**: "Issue 01 · Web Developer". Pages have folio numbers, spreads, figure captions and a back cover. One paper sheet (the 3D object) travels through the issue and changes form with each act. **Since D44 (2026-11-22) there is no 3D sheet:** the home hero is the A3 Skills globe, in HTML (`HERO_V2_SPEC.md`); the print-publication idea, palette and type carry on.

## Rulebook

1. **Paper and ink.** Paper ground, ink text. No gradients, no glass, no glow.
2. **One spot colour per discipline, used as flat fills only** with ink text on top: lime = Front-End, cyan = WordPress, amber = Shopify (`swatch-*` utilities). Never as text on paper (D9).
3. **Visible editorial grid**: hairline column rules (`rule`, decorative only), generous margins, folio numbers ("01 / 04", "p. 02"), small registration/crop marks as accents.
4. **Type**: Instrument Serif for display (italic for the emphasised word: "built *properly*", "The *story* so far", "Selected *work*"); Inter for body; JetBrains Mono for labels, captions, folios and chips (uppercase, tracked).
5. **Square corners** (`--radius: 0`); pills only for chips and toggles.
6. **Captions** (`caption`) only on paper / paper-raised (D16).
7. **Print metaphors carry meaning**, not decoration: "Fig. 1" for visuals, "Spread II" for sections, "Feature A" for case studies, "Back cover" for contact.
8. **Text never sits on the 3D sheet.** The sheet has its own lane; content panels are opaque paper. (Retired with the sheet, D44.)

## Structure (from the design)

The "Sheet behaviour (3D)" column is historical: since D44 no act has a sheet.

| Act | Content | Sheet behaviour (3D) |
|---|---|---|
| 01 Hero | Nav ("Folio/SMH", Issue 01 · Web Developer, Work / Story / Contact, motion toggle) · discipline chips · headline · intro line · CTAs Explore Projects (ink) / Let's Work Together (lime) · footer row "01 / 04 · Remote · Freelance · Availability [VERIFY] · scroll ↓". **Superseded by D27:** headline "[rotating word] development, done properly.", no chips, no availability line. **Superseded by D44:** the A3 Skills globe hero (`HERO_V2_SPEC.md`) | One sheet, "p. 01"; corner curls toward the pointer (K1) |
| 02 Story — "The *story* so far" (pp. 02–09) | Spread I About ("From brief to launch — and *after*.") · Spread II Services (Builds & redesigns / Stores that ship / React & full-stack / Care & maintenance) · Spread III Skills (by discipline) · Spread IV Experience (timeline, employment vs parallel freelance tracks) · How I work (Understand → Plan → Build → Test → Deliver & maintain) | Sheet fans into four spreads (K2). Mobile: pages turn vertically on scroll |
| 03 Selected *work* | Featured cards (Feature no., discipline, screenshot "printed on paper", role, summary, CTA) · Index rows (no., name, category, role, link) with filter chips; hovering a title lifts its cover | Stack; the hovered project's cover lifts (K3) |
| Certificates (D32; was a block in Story → Skills, T-023) | Own section **after the Work index, before Contact**, from `FOLIO Certificates.dc.html` direction 1a: paper cards with the certificate image, title, issuer · year, discipline chip, "Verify ↗"; the image opens a dialog. Order: Google IT Automation, PCAP, the 4 WordPress guided projects | None (HTML only) |
| Case study (Feature A, pp. 12–19) | Long-read: discipline + timeline line, title, standfirst, 01 Overview · 02 Challenge · 03 My role (pull quote) · 04 Solution (steps) · sidebar Stack / Role / Timeline / Links · 05 Visuals (Fig. 1, 2 — anonymised) · 06 Results [VERIFY] · previous / next | Scene paused, sheet static. "Fig. 0 — the unfolded cover sheet from the index becomes this header" (shared-element idea, D6) |
| 04 Contact — Back cover | "Let's build something *properly*." · reply-time line · email · LinkedIn · GitHub · form (name, email, message) | Last sheet folds into an envelope (K4) |

Later (v1.1): **Notes** (blog) — "Notes" in the nav once 3 posts exist; index styled as a contents page (no., title, date, reading time); posts use the calm case-study reading layout (D20).

Pending adjustments (O1): the hero sheet shows a real "Issue 01" cover rather than a blank page; the Experience spread gets TERRAIN's honest career chart ("one column = one month, height = presence only") built in HTML/SVG in print style.

## 3D scene (removed, D44)

Kept for the record. Removed on 2026-11-22; the code is recoverable from the `hero-v1` tag.


- **Object:** one paper sheet (PlaneGeometry ~22×30 segments), matte paper material, CanvasTexture cover (decorative only — all real text is HTML).
- **Deformation:** CPU vertex bend first (port of `reference/three/scenes/Folio.tsx`); shader only if profiling demands it (O7, D13).
- **Placement:** pinned to DOM placeholder rects so HTML layout controls position at every breakpoint.
- **Colours** read from CSS tokens via `tokenColor()`.
- **Lighting:** simple, soft; no post-processing unless justified.
- **Mobile:** one sheet, simplified motion (no four-sheet fan).
- **Fallback:** CSS/SVG paper stand-in in the same placeholder (no WebGL, motion off, and before the 3D loads), crossfading to the canvas with no layout shift.

## Motion language

- Time-based motion: ease-out curves (power2–4.out, expo.out); micro-interactions 150–300 ms; reveals/transitions 0.5–1.2 s. Never linear.
- Scroll-scrubbed timelines: `ease: "none"`, scrub ~0.5–1; scroll position is the input.
- Pointer follow: damped lerp, never instant snapping.
- Every animation has a purpose (story, hierarchy, feedback, continuity).
- Case-study pages: calm, minimal motion, optimised for reading.
- Reduced motion / toggle off: end states shown, no scrubbed 3D, no smooth scroll.

## Responsive

Design at 375 and 1440; check 768. Mobile is intentional, not a cut-down desktop: the stacked globe hero (D44; was the sheet top-right above the headline), stacked spreads, single-column index, full-width CTAs. No horizontal scroll at 375.

## Accessibility (design-level)

WCAG 2.2 AA contrast for every pair; visible focus (2 px ink ring, 3 px offset); targets ≥ 24 px (form controls 36–44 px); one `h1` per page; the motion toggle always visible; never colour alone for meaning (chips carry a text label; errors carry text).

## Inspiration policy

Reference sites (Bruno Simon, Thibault Introvigne, Max, Gabriel Veres, Daniel Spatzek, three.js forum showcase) are inspiration only. Never copy their layouts, scenes, shaders, models or copy.
