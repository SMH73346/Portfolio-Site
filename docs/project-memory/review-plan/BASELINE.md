# Review baseline (Phase 0, T-048b)

_"After Phase 2" columns and notes (§ 4, § 5, § 10): 2026-11-25, `feat/home-restructure` at `83728ee` (T-046 reverted), same script and setup, headless Chrome 158.0.8127.38. CLS over 45 loads (home, `/about`, `/work` at 360 / 390 / 1024 / 1366 / 1440, 3 each, load + hydration + 4 s, then scrolled to the end): 0 in 44, 0.0001 in one home load at 1440._

_"After Phase 1" columns and notes: 2026-11-24, `fix/review-quick-fixes` at `3117e43`, same script and setup. Measured: 2026-11-24, branch `chore/review-baseline` at `da8f2ee` (= `main` `91f965c` + docs). Headless Chrome 157.0.8103.52 (puppeteer-core), Node 24.4.1, Windows 11._

Every number below comes from `tools/checks/baseline.mjs` (measures only, asserts nothing; not part of `npm run check`) run against the local static host (`tools/checks/serve.mjs`: HTTP/2, brotli, the real `_headers`):

```
npm run build
$env:BASELINE_ONLY = "fonts"; node tools/checks/run.mjs baseline.mjs
npm run build:qa
Remove-Item Env:BASELINE_ONLY; node tools/checks/run.mjs baseline.mjs
```

Raw JSON goes to `build/baseline/` (rebuilt by every build, not kept); screenshots to `review-plan/baseline/`. The live site serves the same build: its HTML preloads the same hashed font files and carries the globe hero (`hero-v2-title`), checked with `curl` on 2026-11-24.

## 1. PageSpeed Insights, live site

**Not measured yet.** `[VERIFY: owner runs PSI (pagespeed.web.dev), 3 runs each, mobile + desktop, on https://syedmuhammadhussain.pages.dev/ and /work/zarrar-cooling-services/; LCP, TBT, CLS, server response time]`

| Page | Form factor | Performance | LCP | TBT | CLS | Server response |
|---|---|---|---|---|---|---|
| `/` | Mobile | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` |
| `/` | Desktop | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` |
| `/work/zarrar-cooling-services/` | Mobile | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` |
| `/work/zarrar-cooling-services/` | Desktop | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]` |

For reference only (a different home page): Stage 7 area 2 (`STAGE7-REPORT.md`, 2026-10-24, the 3D-sheet hero) measured mobile 94 / LCP 2.6 s / TBT 0 / CLS 0 on `/` and 96 / 2.6 s / 0 / 0 on the Zarrar case study; desktop 100 everywhere. The globe hero (D44) has not been through PSI on the live site; T-043's local Lighthouse (QA build, one run) gave mobile 94, LCP 0.95 s, TBT 275 ms, CLS 0.

## 2. Fonts requested by `/` (production build)

Same at 1440×900 and 390×844, after scrolling the whole page:

| File | Family | Bytes | Preloaded |
|---|---|---|---|
| `instrument-serif-latin-400-normal-*.woff2` | Instrument Serif | 21,032 | yes |
| `instrument-serif-latin-400-italic-*.woff2` | Instrument Serif (italic) | 22,128 | yes |
| `inter-latin-wght-normal-*.woff2` | Inter Variable | 48,256 | yes |
| `jetbrains-mono-latin-wght-normal-*.woff2` | JetBrains Mono Variable | 40,404 | no |

**3 families in 4 files (131,820 bytes).** `document.fonts` declares only these three plus their local metric-matched fallbacks (`* Fallback`). No DM Sans anywhere: not in `package.json`, not in the built CSS, not on the live site (`font-family` values in the live `root-*.css`).

After Phase 1: unchanged (same 4 files, 131,820 bytes).

## 3. Globe overlap (QA build)

`window.__globeCheck()` (a sweep of 120 yaw × 7 pitch = 840 rotations, laptop layout, 26 tags) run after the entrance and again after 30 s of the globe spinning; meanwhile the live DOM sampled every 250 ms (120 samples): the worst overlap between two **full-style** tags (front band, not yielded: layer opacity 1) and between **any** two visible tags (one of them back-style or yielded). Overlap = the smaller of the horizontal and vertical intersection of the tags' button boxes. Two runs on 2026-11-24.

| Viewport | `__globeCheck` start / after 30 s | Live: full-style tags | Live: any two visible tags | After Phase 1 (`3117e43`): full-style / any |
|---|---|---|---|---|
| 1280×800 | 0 px / 0 px | 0 px (both runs) | 40.5 px, React / HTML | **0 px** / 40.5 px |
| 1440×900 | 0 px / 0 px | run 1: 0 px · **run 2: 29.9 px in 1 of 120 samples, React / JavaScript** | 40.2 px, React / HTML (run 1) | **0 px** / 40.2 px |
| 1920×1080 | 0 px / 0 px | 0 px (both runs) | 39.1 px, React / HTML | **0 px** / 39.2 px |

Reading:
- **The yield rule works in the sweep** (0 px at every rotation, every size), as CLAUDE.md requires.
- **But the live globe can show two full-style tags touching:** one sample at 1440 (`baseline/globe-overlap-1440.png`: JavaScript drawn over React's lower edge and shadow). The sweep didn't see it, so the live frame and the sweep differ somewhere (timing of the yield, scale, or the shadow allowance). The 29.9 px comes from the button boxes; the drawn overlap in the screenshot is smaller. Rare, but real.
- **2026-11-24 (T-051), cause found:** the 1440 hit was the **entrance**, not the resting globe. Sampled every 100 ms from page load (4 runs), full-style overlaps appear only in the first ~0.5 s after the globe starts moving, while the tags fly in (the yield rule is off then by design: `resolveFrame` skips it until the entrance ends); React / JavaScript reaches 29.9 px every run. In run 2 of this baseline the entrance started late (headless idle) and fell inside the sampling window. After the entrance: 0 px live, and 0 px over 1,260 painted frames of a full turn at every size (`tools/checks/globe.mjs`).
- **Mostly it's a style problem:** back-style and yielded tags keep readable text right under front tags, e.g. "React" behind HTML, "Next.js" behind Sass, "Google Search Console" behind Next.js / CSS (`baseline/globe-any-overlap-{1280,1440,1920}.png`). To a visitor that reads as overlap even though the check passes.
- **After Phase 1 (T-051):** 0 px between full-style tags in every live sample, and `globe.mjs` (in `npm run check`) asserts 0 px on 1,260 painted frames per size, every entrance frame and the static prerendered frame (stored yield list). "Any two visible tags" still reaches ~40 px: a back or yielded tag partly under a front one, by design; middle-band fills are now solid, so no label shows through a tag in front (screenshots, T-051 part 2).

## 4. Section heights at 390 px (QA build, after scrolling through)

| Section | Height (px) | Screens (÷ 844) | After Phase 1 (px) | After Phase 2 (px) |
|---|---|---|---|---|
| Header | 77 | 0.1 | 77 | 77 |
| Hero (`#hero`) | 976 | 1.2 | 978 | 978 |
| Story (`#story`), all | 4,478 | 5.3 | 4,552 | 2,600 |
| · About | 896 | 1.1 | 896 | 511 (short About, T-059) |
| · Services | 745 | 0.9 | 751 | 751 |
| · Skills | 1,024 | 1.2 | 1,027 | — (on `/about`) |
| · Experience | 973 | 1.2 | 1,037 | 1,037 |
| · How I work | 460 | 0.5 | 460 | — (on `/about`) |
| Work (`#work`) | 3,961 | 4.7 | 3,974 | 3,958 |
| Certificates (`#certificates`) | 3,443 | 4.1 | 3,454 | — (on `/about`, D48) |
| Latest notes (`#notes`) | 610 | 0.7 | 613 | 613 |
| Contact (`#contact`) | 1,073 | 1.3 | 1,073 | 1,073 |
| Footer | 803 | 1.0 | 803 | 803 |
| **Full page** | **15,420** | **18.3** | **15,523** (18.4) | **10,101** (12.0) |

After Phase 1: +103 px at 390, all from the 12 px text floor (T-054: chips, meta lines, the career chart). Phase 2 is the one that shortens the page.

**After Phase 2** (`feat/home-restructure` at `83728ee`, 2026-11-25; the page order is now Hero → Work → Story → Latest notes → Contact, D47): **10,101 px** at 390, **−34.9%** against 15,523 (the target, a third shorter, is ≤ 10,349 px: met). Skills, How I work and Certificates moved to `/about` (5,139 px at 390); the short About is 385 px shorter than the full one.

## 5. First Work card at 1440×900

| | px from the top of the page | After Phase 1 | After Phase 2 |
|---|---|---|---|
| Work section | 3,711 | 3,656 | 900 |
| "Selected work" heading | 3,807 | 3,752 | **948** (48 px below the fold) |
| First card (Zarrar Cooling Services) | 3,954 | 3,899 | 1,094 (194 px below the fold) |

The first card starts **3,054 px below the bottom of the first screen** (about 3.4 screens of scrolling). Phase 2's target: within 100 px of the fold. After Phase 1: **2,999 px** below the fold (55 px less: the About card at 1440 is shorter with its 5/12 + 7/12 split, T-049).

**After Phase 2** (`83728ee`): Work starts at the fold (900 px) and the **"Selected work" heading is 48 px below it** (target, owner 2026-11-25: within 150 px; met). The first card is 194 px below the fold: the old 100 px card target needed a shorter hero, which the owner ruled out (D47).

## 6. Small text and small targets

Every page in the sitemap, at 1440×900 and 390×844, after scrolling through. "Small text" = a visible element with its own text and a computed `font-size` under 12 px (sr-only and hidden elements excluded; `aria-hidden` copies counted but shown separately). "Small target" = a visible link, button, input or focusable element under 24 px in either dimension.

| Page | Text < 12 px @1440 (not aria-hidden) | @390 (not aria-hidden) | Targets < 24 px (not inline text links) | After Phase 1: text < 12 px @1440 / @390 |
|---|---|---|---|---|
| `/` | 93 (68) | 88 (63) | 6 (6) at both sizes | **0 / 0** |
| `/work/` | 86 (41) | 89 (51) | 15 (15) at both sizes | **0 / 0** |
| each case study | 5 (5) | 7 (7) | 0 | **0 / 0** |
| `/notes/` | 2 (2) | 4 (4) | 0 | **0 / 0** |
| `/notes/supabase-rls-branch-isolation/` | 21 (21) | 34 (34) | 20 / 15 (all inline text links) | **0 / 0** |
| `/notes/wordpress-maintenance-checklist/` | 9 (9) | 32 (32) | 33 / 23 (all inline text links) | **0 / 0** |

What's small:
- **Nearly all of it is the `text-micro` token: 11 px** (`--text-micro: 0.6875rem` in `app/app.css`): discipline chips (`Badge size="sm"`), "Type: Client" / "via Ghost Digital" lines, dt labels ("Stack"), table headers, the career-chart years and legend, the certificate course numbers and issuer lines, the hero's location line and "26 skills" caption, the Motion and Menu button labels, the /work filter chips, "On this page". The rest is inline `code` in Notes tables at 11.9 px.
- `aria-hidden` copies: the inverted index-row band (D31 F) repeats each row's micro text, so `/work/` doubles its count.
- **Targets under 24 px:** the index rows' "Case study: … →" / "Visit site ↗" links, 98×17 px (6 on `/`, 15 on `/work/`). They are **stretched links** (`after:absolute after:inset-0`): the clickable area is the whole row, `min-h-11` (44 px) on phones, `lg:min-h-16`; `a11y.mjs` already measures them by the row. Everything else under 24 px is an inline link in a sentence (Notes), which WCAG 2.5.8 exempts.
- **After Phase 1 (T-054):** `--text-micro` and Notes inline code are 12 px; 0 text under 12 px on every page (also at 360 / 768 / 1024). Targets unchanged (the stretched index-row links and inline text links above).

## 7. Repeated heading text on `/`

Confirmed, in the hydrated page and the prerendered HTML alike (JS off):

- `document.body.innerText` for the Story heading reads "The story so far The The The story story story so so so far far far"; `textContent` reads "The story so farTheTheThe storystorystory sososo farfarfar". The same holds for every `PrintHeading` on the page (How I work, Selected work, Index, Certificates & learning, Latest notes) and for the Contact heading ("Let's build something properly.", its own misregistration layers in `Contact.tsx`, D29), 7 headings in all. The prerendered `index.html` text has "…Scroll ↓The story so farTheTheThe storystorystory sososo far…".
- Screen readers get one name (the `sr-only` copy; the inked words are `aria-hidden`), so this is a crawler, snippet and copy-paste problem, not an accessibility failure.
- Also seen: the hero `<h1>`'s `textContent` has no spaces between lines ("Front-enddevelopment,done properly."); its `innerText` is right ("Front-end development, done properly."). Line breaks without a space character between the words.

**After Phase 1 (T-050):** each of the 7 headings reads once in `innerText`, `textContent`, the prerendered HTML (JS off) and the accessibility tree ("TheTheThe": no; "The story so far" once in the prerendered text), and the h1 reads "Front-end development, done properly.".

## 8. Images on `/` and their alt text

9 images. The 3 work covers have alt text ("Zarrar Cooling Services home page", …). **The 6 certificate images have `alt=""`**, each inside a link whose `aria-label` names it ("View larger: Certificate: Google IT Automation with Python — Professional Certificate, Google …"). So assistive tech hears the certificate and issuer through the link; the image itself is marked decorative. Image search and any context that reads the `img` alone get nothing.

After Phase 1: unchanged (T-056 closed: the empty alt inside a labelled link is correct).

## 9. Screenshots

**Local only:** `review-plan/baseline/` is git-ignored (owner, 2026-11-24), so these files exist only on the machine that ran the script. Re-run `baseline.mjs` (`BASELINE_ONLY=shots` or `globe`) to make them again.

| File | What | Size |
|---|---|---|
| `home-390.png` | Full home page, 390 wide | 0.97 MB |
| `home-768.png` | Full home page, 768 wide | 1.29 MB |
| `home-1440.png` | Full home page, 1440 wide | 1.26 MB |
| `globe-overlap-1440.png` | The one full-style overlap frame (React / JavaScript), viewport | 154 kB |
| `globe-any-overlap-{1280,1440,1920}.png` | Worst back-tag overlap per size, globe only | 62–96 kB |

## 10. Lighthouse mobile, QA build: before and after the entrance change (owner, 2026-11-24)

Run by the owner on Windows: Lighthouse 13.6.0 (`npx lighthouse`, default mobile settings, simulated throttling), performance only, `https://localhost:4443/` served by `tools/checks/serve.mjs` from a `npm run build:qa` at each commit, 3 runs each. Reports: `review-plan/baseline/lighthouse-{before,after}-{1,2,3}.json` (local only).

| Build | Run | Perf | TBT | LCP | FCP | CLS | Style + layout | Longest task |
|---|---|---|---|---|---|---|---|---|
| before, `6adb685` | 1 | 60 | 757 ms | 3.58 s | 3.58 s | 0 | 2.40 s | 898 ms (document) |
| | 2 | 82 | 600 ms | 2.53 s | 1.57 s | 0 | 1.59 s | 499 ms (document) |
| | 3 | 86 | 516 ms | 1.47 s | 1.47 s | 0 | 1.53 s | 479 ms (document) |
| | **median** | **82** | **600 ms** | **2.53 s** | | **0** | | |
| after, `8a02aef` | 1 | 70 | 511 ms | 3.16 s | 3.16 s | 0 | 2.22 s | 825 ms (document) |
| | 2 | 85 | 484 ms | 2.46 s | 1.57 s | 0 | 1.77 s | 564 ms (document) |
| | 3 | 83 | 667 ms | 1.55 s | 1.55 s | 0 | 1.70 s | 531 ms (document) |
| | **median** | **83** | **511 ms** | **2.46 s** | | **0** | | |

- **No regression from the entrance change** (back style until landed, yield over landed tags): TBT and LCP medians are slightly lower after, inside the run-to-run spread.
- Medians are per metric (they mix runs). Run 1 of each set looks like a cold start (FCP 3.2–3.6 s, style + layout 2.2–2.4 s, an 825–898 ms task); runs 2–3: style + layout 1.5–1.8 s with a ~500 ms long task on the document.
- That style and layout cost is what T-046 (only the active globe takes part in hydration) and the Phase 2 restructure (a shorter home page) both cut; T-046 moves into Phase 2 for it (owner, 2026-11-24).
- **T-046, tried and reverted (2026-11-25).** Agent run, same machine and setup (Lighthouse 13.6.0 from the npx cache, QA build on serve.mjs :4490, 3 valid runs each; one `NO_NAVSTART` run re-run). Before = `97984e8` (Phase 2 through T-060), after = `027815a` (T-046). Reports `review-plan/baseline/lighthouse-t046-{before,after}-{1,2,3}.json` (local only).

  | Build | Runs: TBT | Median Perf | Median TBT | Median LCP | CLS | Style + layout | Longest task |
  |---|---|---|---|---|---|---|---|
  | before T-046 | 233 / 198 / 251 ms | 95 | **233 ms** | 1.16 s | 0 | 1.64 s | 331 ms |
  | after T-046 | 171 / 439 / 222 ms | 93 | **222 ms** | 2.17 s | 0 | 1.60 s | 384 ms |

  T-046 gained about 11 ms of TBT (−2% style + layout), inside the run-to-run spread. **Reverted** (`aadf310`, owner): too much complexity and risk for that gain (a Suspense boundary that never resolves in the browser, plus a site-wide `app/entry.server.tsx`). The drop from this section's 511 ms to about 230 ms came from Phase 2's shorter home page (233 ms already before T-046), so that is the number Phase 2 keeps.
- Not comparable with T-043's Lighthouse (mobile 94, TBT 275 ms: another machine and setup) or with PSI on the live site (§ 1, still owed).

## Triage (T-048c, owner's calls 2026-11-24)

One line per claim from the review, as listed in the phase files. Phase 1 is updated to match (`phase-1-quick-fixes.md`).

| Claim | Verdict | Evidence | What happens |
|---|---|---|---|
| Mobile performance is weak (PSI) | **Open** | § 1: not measured; the earlier PSI was on the old 3D home | Owner runs PSI and sends the numbers `[VERIFY]`; no Phase 1 task depends on it |
| 4 font families, including DM Sans | **Refuted** | § 2: 3 families in 4 files, no DM Sans | **T-053 closed** |
| Globe tags overlap | **Partly** | § 3: sweep 0 px everywhere; 1 live frame at 1440 with two full-style tags touching; back-tag labels show through middle-band tags | **T-051**, two commits: a frame-sampling check in `npm run check` + the 1440 fix; opaque fills so labels behind are hidden |
| The About card opens on empty space (heading at the bottom) | **Confirmed in code** | `Story.tsx`: the About column is `justify-between lg:min-h-96` (not measured by the script; heights in § 4) | **T-049** as planned (D49) |
| Headings read "TheTheThe" | **Confirmed** | § 7: 7 headings repeat in `innerText`, `textContent` and the prerendered HTML; also the h1 raw text has no spaces between lines | **T-050**, extended to Contact's heading and the h1 spaces |
| About 100 text items under 12 px | **Confirmed** | § 6: ~90 on `/` and `/work/`, nearly all `text-micro` (11 px) | **T-054**: `--text-micro` → 12 px |
| Index rows are 17 px tall | **Refuted** | § 6: the 17 px links are stretched over rows ≥ 44 px | Index-row part of **T-054** dropped |
| Certificate images have no alt text | **Refuted** | § 8: `alt=""` inside a link labelled with certificate and issuer, which is correct | **T-056 closed** |
| Work is too far down / the home page is too long | **Confirmed** | § 4: 15,420 px (18.3 screens) at 390; § 5: first Work card 3,054 px below the fold at 1440×900 | Phase 2 (D47), unchanged; acceptance measured against these numbers |
| Skills list (grouping, Filmora / Premiere Pro, GSAP / Three.js) | **Not measurable** | Content choice | **T-052**, moved to Phase 2 (owner 2026-11-24): Skills goes to `/about` there (Core list; O21, O23) |
| "Motion: On" toggle is unclear | **Not measurable** | Design choice | **T-055** as planned |
