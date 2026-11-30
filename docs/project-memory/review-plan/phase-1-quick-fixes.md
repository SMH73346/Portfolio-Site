# Phase 1: Quick fixes (1–2 days)

**Branch:** `fix/review-quick-fixes` · **Depends on:** Phase 0 triage (skip any task it refutes) · **Goal:** small, low-risk fixes before the restructure, so the Phase 2 diffs stay clean.

One commit per task, in this order (T-051 takes two). **Updated by the Phase 0 triage (2026-11-24, `BASELINE.md`):** T-053 and T-056 closed as refuted; T-050, T-051 and T-054 rescoped with the owner's calls; T-052 moved to Phase 2 (owner, 2026-11-24).

## T-049: About card heading at the top (D49)

**Problem:** in `app/sections/Story.tsx` the About spread's left column is `justify-between lg:min-h-96`. The ABOUT label sits at the top, "From brief to launch — and *after*." at the bottom, with empty space between. On desktop the card opens on blank space. On phones you scroll past a gap before you learn what the section is.

**Change:**
- Put the heading directly under the label (no `justify-between`, no `min-h` on that column).
- Narrow the left column to about 5/12 and give the text column the rest (grid columns from tokens or existing utilities, no arbitrary values).
- From `lg`, make the label and heading block `sticky` with a top offset that clears the masthead (add a token if needed), so it stays beside the text while you read. _Code fact (2026-11-24): the masthead is not sticky (it scrolls away), so there is nothing to clear; built with `lg:top-8`, the offset the Notes "On this page" list uses, no new token._
- Below `lg`: label, heading, then text, with normal spacing and no gap.
- Check the other spreads (Services, Skills, Experience) for the same bottom-aligned pattern and fix them the same way.

**Acceptance:** at 390, 768, 1024 and 1440 the heading is the first thing after the label; no empty block taller than one line of text in any spread; CLS 0; the D31 card entrance (B) still plays and is static with reduced motion; `npm run check` passes.

## T-050: Heading copies out of the page text

**Problem:** `app/components/folio/PrintHeading.tsx` renders the cyan and amber misregistration copies as real text in `aria-hidden` spans. Screen readers are fine (D29), but `innerText`, search engines and link previews read "TheTheThe storystorystory…".

**Change:** render the copies with `::before` and `::after` using a `data-text` attribute (generated from the same `text` prop, with the `*em*` markup kept as plain text), and keep the `ph-*` motion in `app/app.css`. Check the italic `<em>` part still lines up; if pseudo-elements can't match the mixed roman and italic run, keep the spans but add `data-nosnippet`, and say so in the commit.

_Code fact (2026-11-24): `PrintHeading` also carried an `sr-only` copy of the text next to the `aria-hidden` inked words, so moving only the copies would still leave each heading twice in `innerText`. Built: the inked words are the heading text, the copies are `::before` / `::after` with empty alt text (`ink-copies` in `app/app.css`), no `sr-only` copy. The pseudo-element route matched the italic run, so `data-nosnippet` wasn't needed._

**Also in scope (baseline § 7, owner 2026-11-24):**
- **Contact's heading** ("Let's build something properly.", `app/sections/Contact.tsx`) has its own misregistration layers (`env-misreg-*`, D29) with the same problem. Fix it the same way as `PrintHeading`. The baseline found 7 repeated headings on `/`: Story, How I work, Selected work, Index, Certificates & learning, Latest notes, Contact.
- **The hero `<h1>` has no spaces between its lines in the raw text:** `textContent` reads "Front-enddevelopment,done properly." (`innerText` is right). Put a real space between the line spans in `app/sections/HeroV2.tsx` without changing the layout.

**Acceptance:** `document.body.innerText`, `textContent` and the prerendered HTML contain each of the 7 headings once, and the h1 reads "Front-end development, done properly." in both; the print-in looks the same (screenshot before and after at 1440); reduced motion unchanged; axe passes. Re-run `baseline.mjs` (`BASELINE_ONLY=headings`) to show it.

## T-051: Globe overlap (confirmed partly by Phase 0)

**Baseline (§ 3):** `__globeCheck()` reports 0 px at 1280, 1440 and 1920 before and after 30 s. But the live DOM showed two full-style tags touching in 1 of 120 samples at 1440 (React / JavaScript, `globe-overlap-1440.png`), and back-tag labels show through tags in front of them everywhere (`globe-any-overlap-*.png`). The sweep re-implements the frame maths instead of reading the frames the loop actually paints, so it can miss what's on screen.

**Code facts (2026-11-24):** tags already stack by depth (`li` z-index = `(z + 1) × 400` in `paint()`). Each tag's fill is a separate `aria-hidden` layer whose opacity follows the band (`opacityOf`: front 1, middle 0.7, back 0.3; yielded 0.3). Front tags are therefore already solid; labels behind show through **middle-band** tags (e.g. "Google Search Console" through Next.js in the 1440 screenshot).

**Change (owner, 2026-11-24), in two commits:**
1. **Check and fix.** Make the overlap check sample the frames the loop really paints (the `resolveFrame` output with measured boxes, or the live DOM) at steps across a full rotation, at 1280, 1440 and 1920, and add it to `npm run check` asserting 0 px between full-style tags. Then find and fix the cause of the 1440 overlap in `app/lib/globe.ts` / `HeroV2.tsx` (likely candidates: the shadow allowance, the hover scale, or yield timing).
2. **Depth and fill.** Keep the depth stacking, and make the fill opaque on every tag that can sit in front of another, so a label behind is hidden instead of showing through. The owner's call names front tags. Those are already solid, so this applies to the middle band; the depth look then comes from an opaque fill colour mixed toward `paper` (a token per band) instead of layer opacity. `[VERIFY: owner confirms the middle band gets an opaque, paper-mixed fill]` Labels stay ≥ 4.5:1 (CLAUDE.md "No 3D"), with a contrast row per new fill in the README table.
- Keep 26 tags on laptop and 12 on tablet and phone (D43).

**Part 1 result (2026-11-24):** `tools/checks/globe.mjs` (in `npm run check`) paints a full turn through the real `paint()` via the QA hook `__globeFrame` and reads DOM boxes: 0 px at 1280 / 1440 / 1920 / 1024 / 390, and 0 px live for 4 s after the entrance at the laptop sizes; a control run that also counts back-style tags fails (40.25 px React / HTML), so the check can fail. **The 1440 overlap was the entrance:** tags cross while flying in, when the yield rule is off by design (start-up cost). The resting globe needs no fix. Owner (2026-11-24): option (b). **Built:** a tag in flight is drawn in the back style; once landed it eases out (cubic) to its band's style over 180 ms (`LAND_FADE`), in the existing loop; the layer's 220 ms CSS transition is off during the entrance so it doesn't lag the fade. The yield also runs over landed tags during the entrance (existing measurements, nothing new measured), otherwise two landed tags could reach full style before the yield starts. Reduced motion: no entrance, unchanged. `globe.mjs` now samples every frame of the entrance: 0 px at all five sizes.

**Found while checking (pre-existing):** the static prerendered globe (shown until the live globe takes over at the first idle moment, up to ~1 s; for good with JS off) is resolved without measurements, so it has no yield: Shopify / TypeScript 1.5 px at 1280, Next.js / Elementor 18.25 px at 390 (front over middle band). `globe.mjs` reports it as INFO. Owner (2026-11-24): a stored yield list. **Built:** `app/content/heroStaticYield.json`, generated by `npm run globe:yield` (QA hook `__globeStaticYield`: the measured start-frame yield, unioned per layout over phone 360/390/430, tablet 900/1024, laptop 1280/1440/1920 → phone: Elementor; tablet: none; laptop: Shopify) and read by the prerender. `globe.mjs` fails on any static-frame overlap and when the list differs from what the live globe measures (tested: with Elementor removed, both fail).

**Part 2 result (2026-11-24, owner confirmed the middle band):** tokens `--color-globe-mid-fe/-wp/-sh/-be/-ot` (each category 70% toward paper, mixed in sRGB, so the colour matches the old 0.7 opacity over paper) and `--color-globe-mid-ink` (border, 2px shadow); the middle band's fill layer is opaque (`data-mid`); hover and legend highlights still show the full category colour. Labels stay `globe-tag-dim` (#4F4C4C): 7.09 / 6.28 / 5.61 / 6.68 / 7.92:1 on the five fills, measured from the rendered colours (README table). Screenshots: no label reads through a tag in front; a back tag's part outside the front tag stays visible (partial cover).

**Acceptance:** the new check reports 0 px between full-style tags over a full rotation at 1280, 1440 and 1920, and `baseline.mjs` (`BASELINE_ONLY=globe`) shows 0 px full-style overlap over 30 s; no back-tag label readable through a tag in front of it in the `globe-any-overlap-*` screenshots; CLS 0; owner OK on before / after screenshots.

## T-052: Skills list regrouped — moved to Phase 2
Owner (2026-11-24): Skills moves to `/about` in Phase 2, so the regroup happens there (`phase-2-restructure.md`).

**Owner, 2026-11-26: the Core / Comfortable / Familiar tiers are dropped.** The stack depends on the project: Shopify work in Shopify, WordPress in WordPress, React or Next.js for apps. So no single daily "Core" list would be true. Instead, `/about` keeps one row per platform with the hero globe's five categories (Front-end, WordPress, Shopify, Back-end, Tools & care), most-used first in each row. Also: Liquid added to Shopify, Premiere Pro and Filmora removed, "AI-assisted development: Claude Code, Cursor, Antigravity" added to Tools & care. Done in Phase 2 (T-052).

## T-053: Fonts — closed, refuted by the baseline
Baseline § 2: `/` loads 3 families in 4 files (Instrument Serif regular + italic, Inter, JetBrains Mono); no DM Sans locally or live. Nothing to do (owner, 2026-11-24).

## T-054: Small text (12 px minimum)

**Baseline (§ 6):** about 90 text elements under 12 px on `/` and on `/work/`, nearly all the `text-micro` token (11 px, `--text-micro: 0.6875rem` in `app/app.css`). The index-row part is refuted: the "Case study →" / "Visit site ↗" links are stretched over rows ≥ 44 px tall. No other target under 24 px apart from inline text links.

**Change (owner, 2026-11-24):**
- Raise `--text-micro` to 12 px (`0.75rem`). Change the token, not each element. It then equals `--text-label`; say in the commit whether the two tokens stay separate.
- Check that nothing now wraps or overflows where `text-micro` is used (29 places in `app/`: chips, index meta, the career chart, certificate lines, the hero location and caption, the Motion and Menu labels, the /work filters), at 360, 390, 768, 1024 and 1440.
- Check the caption grey against `paper` and `paper-raised` at ≥ 4.5:1 at the new size; update the README contrast table.
- Notes inline `code` in tables (`code-inline`, 0.85em → 11.9 px) is not covered by the token. Owner (2026-11-24): raise it too.

**Result (2026-11-24):** `--text-micro` 0.6875 → 0.75rem (kept separate from `--text-label` for its 0.06em tracking); `code-inline` `max(0.85em, var(--text-micro))`. 0 text under 12 px on all 8 sitemap pages at 1440 and 390 (`baseline.mjs`), and at 360 / 768 / 1024 too. No horizontal page scroll at 360 / 390 / 768 / 1024 / 1440 on any page; header 77 px everywhere (fits at 360). Pages grow 0–104 px (home at 390 most). One new wrap fixed: the index Type column went to 3 lines for "CLIENT via Ghost Digital" at lg; `grid-index-row`'s type column 6 → 7rem. Other new wraps left as is: the case-card meta line at 390 ("React + Supabase · Full-stack · Freelance" now 2 lines), the career chart legend at 390. Caption contrast is unchanged by size (4.62 / 5.09:1, README).

**Acceptance:** re-run `baseline.mjs` (`BASELINE_ONLY=small`): 0 text under 12 px (apart from the code-inline answer above); no new horizontal overflow (`npm run check` reflow); the 360 header still fits (wordmark + Motion + Menu).

## T-055: Motion toggle
`app/components/layout/MotionToggle.tsx`: a smaller nav control labelled **"Reduce motion"** with `aria-pressed`, replacing "Motion: On". Keep it visible in the nav and in the phone menu. Keep the `folio:motion` key and the static 404 toggle (`public/404.js`) in sync (D39).

**Result (2026-11-24):** one label, "Reduce motion", in every state (no swap at hydration, none on the 404); `aria-pressed` is now true while motion is **reduced** (it was true while motion was on), so the outline pill fills with ink when pressed. 32 px tall in the lg nav (was 36), 44 px below lg beside MENU (fits at 360: MENU ends at 342 px). Same `folio:motion` key and values; `public/404.js` sets the flipped `aria-pressed`; the 404 build step only enables the button. `fallbacks.mjs` expects pressed = true after turning motion off.

## T-056: Certificate image alt text — closed, refuted by the baseline
Baseline § 8: each certificate image has `alt=""` inside a link whose `aria-label` names the certificate and issuer ("View larger: Certificate: …"). An empty alt inside a labelled link is correct: the link carries the name, and an alt would repeat it. Nothing to do (owner, 2026-11-24).

## Done when
All tasks merged or closed as refuted; all checks pass; `BASELINE.md` gains an "After Phase 1" column for the measurements that changed.
