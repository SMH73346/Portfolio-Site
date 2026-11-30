# Stage 7 report: test & publish

One section per area, added as each area is done. Area 6 adds the summary.

## Area 2: performance (2026-10-24)

Branch `perf/stage7-area2`, off `main` at `c211bdf`.

### How it was measured

- **PageSpeed Insights** (pagespeed.web.dev; Lighthouse, simulated throttling: Moto G Power on slow 4G for mobile) against the live site https://syedmuhammadhussain.pages.dev. Three runs per page, mobile and desktop. The PSI API was over its shared keyless quota (HTTP 429), so the runs went through the website.
- The live site is Cloudflare's production branch `chore/deploy` (`bdf36a3`). It's the same as `main` without Notes; Notes is hidden and adds 3.3 kB of JS to home only.
- **Local probes** (headless Chrome 155, production build on `tools/checks/serve.mjs`) to find causes and test the fix. Local timings are not comparable to PSI: the local server compresses on the fly, and CDP throttling delays every request where Lantern only simulates. They were used only for before / after comparisons.
- No Lighthouse package is installed in the repo. A local Lighthouse CLI would need the owner's OK to install.

### PageSpeed Insights, live site

Mobile, three runs (Performance / FCP / LCP / TBT / CLS):

| Page | Run 1 | Run 2 | Run 3 | Median |
| --- | --- | --- | --- | --- |
| `/` | 96 · 1.9 s · 2.6 s · 0 ms · 0 | 94 · 2.4 s · 2.6 s · 0 ms · 0 | 94 · 2.4 s · 2.6 s · 0 ms · 0 | **94 · LCP 2.6 s · TBT 0 · CLS 0** |
| `/work/` | 96 · 1.9 s · 2.6 s · 10 ms · 0.018 | 96 · 1.9 s · 2.6 s · 0 ms · 0.018 | 96 · 1.9 s · 2.6 s · 0 ms · 0.018 | **96 · LCP 2.6 s · TBT 0 · CLS 0.018** |
| `/work/zarrar-cooling-services/` | 98 · 2.0 s · 2.1 s · 0 ms · 0 | 96 · 2.0 s · 2.6 s · 0 ms · 0 | 96 · 2.0 s · 2.6 s · 0 ms · 0 | **96 · LCP 2.6 s · TBT 0 · CLS 0** |

Desktop: **100** on every run of every page; FCP and LCP 0.4–0.5 s, TBT 0–10 ms, CLS 0.

Accessibility, Best Practices and SEO: **100 / 100 / 100** on every run, mobile and desktop.

Against the targets (Performance ≥ 90, LCP < 2.5 s, CLS < 0.1, TBT < 200 ms; project rule CLS 0):

- Performance, TBT, Accessibility, Best Practices, SEO: met everywhere.
- **Mobile LCP 2.6 s: just over 2.5 s** (8 of 9 runs). See "LCP" below.
- **`/work/` mobile CLS 0.018:** under Google's 0.1, but the project rule is 0. Found and fixed (mostly): see "CLS on /work/".

### CLS on /work/

PSI names the "Case studies" section, with the Inter and JetBrains Mono web fonts as the cause. Reproduced locally (CLS 0.0179, the same value).

- **What moves:** the /work/ intro paragraph ("Client builds, employer projects and my own tools — across front-end, WordPress and Shopify.") wraps to **2 lines in `Inter Fallback`** (Arial with `size-adjust: 106.3%`) and to **3 lines in Inter** at 374 px wide. When Inter arrives after first paint, the paragraph grows 50 → 74 px and everything below moves 25 px.
- The metric-matched fallback matches Inter's height and average width, but this sentence sits right on a line-break boundary at phone widths. No fallback can match every line break.
- **Why Inter arrives late:** only Instrument Serif was preloaded (for the `<h1>`). Inter is discovered from the CSS, so it starts downloading only after `root.css` (17.5 kB) has arrived and been parsed. PSI's request chain: HTML 144 ms → CSS 176 ms → Inter 305 ms and JetBrains Mono 295 ms.
- Ruled out: the `unicode-range` minified as `U+??` parses correctly (`U+0-FF`), and only the latin files are requested.

**Fix:** preload Inter latin (`inter-latin-wght-normal.woff2`, 48 kB) alongside the serif faces in `app/root.tsx`. It's the same hashed file the CSS uses, so there's no second download. Local A/B on `/work/` at 412 px, with every font response held back by a fixed time (6 runs each):

| Fonts held back by | No preload: runs with the shift | Inter preloaded |
| --- | --- | --- |
| 0 ms (10 runs) | 0 | 0 |
| +600 ms | 1 of 6 | 0 of 6 |
| +1000 ms | ≥ 4 of 6 | ≥ 1 of 6 (median 0) |
| +1500 ms | ≥ 4 of 6 | ≥ 4 of 6 |

FCP unchanged (about 1.0 s in both, locally). The preload gives Inter about 400 ms more to arrive before first paint. That should cover PSI's host, where Inter landed about 300 ms after the CSS. To be confirmed by PSI once this is deployed.

**Not fully fixed:** on a slow first visit (fonts more than about 1 s behind the CSS) the 2 → 3 line rewrap can still happen. Removing it completely needs a choice for the owner (see "Open questions").

JetBrains Mono (41 kB) is not preloaded: it caused no shift, and preloading it would compete with the CSS for bandwidth.

### LCP (mobile 2.6 s)

- The LCP element is the page's main text: the hero `<h1>` on `/`, the intro paragraph on `/work/` and the case study. Time to first byte is 0 ms in every run; all of it is render delay (290–750 ms in PSI's breakdown) behind the render-blocking CSS.
- PSI estimates 870–1,000 ms of savings from the render-blocking `root.css` (17.5 kB brotli). That's the whole site's stylesheet, needed for the first paint, so it can't simply be deferred.
- LCP was 2.26 s in the spike (local HTTP/2 server, `SPIKE-REPORT.md`); the CSS has grown since (core build, case studies, certificates, Notes).
- Options, not done (they'd need a measured trial, and the first touches how CSS is built):
  1. Inline the critical CSS for the first screen and load the rest without blocking. Biggest gain; adds build complexity and a CSP change (inline `<style>` hashes).
  2. Trim `root.css`: check for unused utilities and large `@theme` output.
- The 3D is not involved: it starts only after interaction (D21) and isn't in the PSI trace.

### JavaScript

Start-up JS per page (gzip, all `modulepreload` + entry; local build):

| Page | Files | gzip | brotli | raw |
| --- | --- | --- | --- | --- |
| `/` | 24 | 171.7 kB | 150.7 kB | 546.2 kB |
| `/work/` | 23 | 161.8 kB | 141.8 kB | 510.5 kB |
| `/work/zarrar-cooling-services/` | 21 | 160.0 kB | 140.2 kB | 508.3 kB |
| `/notes/` | 21 | 156.2 kB | 137.0 kB | 493.3 kB |

The spike recorded about 137 kB gzip at start-up; the core build added roughly 20–35 kB. The main chunks on `/`:

- `entry.client` 62.7 kB + `jsx-runtime` 38.3 kB: React, React DOM, React Router.
- `dist-CV4zr48a` 17.3 kB: **tailwind-merge** (through `cn()`), on every page.
- `dist-CWhfSqlw` 10.9 kB: Radix.
- `home` 11.8 kB; `notes` 2.1 kB + `NoteList` 1.2 kB on home while Notes is hidden.

TBT is 0–10 ms in every PSI run, so none of this blocks the page today. PSI flags 51 kB of unused JS in the React chunks, which is framework code; there's no quick fix.

3D (after interaction only): `three.module` 125.8 kB + R3F 48.9 kB + `Scene` 5.8 kB, about 186 kB gzip, unchanged since the spike (budget 250 kB, O3).

### Fonts

| Font | File (latin) | Size | Loaded |
| --- | --- | --- | --- |
| Instrument Serif regular | `instrument-serif-latin-400-normal` | 21.0 kB | preloaded |
| Instrument Serif italic | `instrument-serif-latin-400-italic` | 22.1 kB | preloaded |
| Inter Variable | `inter-latin-wght-normal` | 48.3 kB | **preloaded (new)** |
| JetBrains Mono Variable | `jetbrains-mono-latin-wght-normal` | 40.4 kB | from the CSS |

- All `font-display: swap`, with metric-matched local fallbacks (`app/app.css`).
- 16 woff2 files ship in the build (361 kB), but only the four latin files above are requested; the other subsets (cyrillic, greek, vietnamese, latin-ext) load only if such characters appear.
- Served with `cache-control: public, max-age=31536000, immutable`.

### Images

- The only images today are the 6 certificate thumbnails on home. They're AVIF with a WebP fallback, at 640 / 1024 / 1600 px, with `sizes`, `width` / `height`, `loading="lazy"` and `decoding="async"`. None is above the fold, so none is the LCP element.
- `/work/` and the case studies have no images yet (screenshots pending, C-004). When they come, the first case-study image will be above the fold on desktop: it should then be eager with `fetchpriority="high"`, not lazy. Check this when C-004 lands.
- Images are served with `max-age=604800` (7 days); their paths aren't hashed, so a longer cache isn't safe.

### Also flagged by PSI

- **Non-composited animation:** the Motion toggle's colour transition (`color`). It's tiny and runs only on a click, so leave it.
- **Forced reflow:** 25 ms total (`WorkIndex` 24 ms, home 9 ms) on mobile.
- Best Practices notes, all informational at 100: CSP without `strict-dynamic`, HSTS without `preload`, no Trusted Types.

### Open questions for the owner

1. **The last bit of /work/ CLS on slow connections.** Choose one:
   - (a) Leave it: the preload covers normal connections, and 0.018 is far under Google's 0.1.
   - (b) `font-display: optional` for Inter: no swap after first paint ever, but a slow first visit shows the fallback (Arial) for that page view.
   - (c) Reword the /work/ intro so it doesn't sit on a line-break boundary. That fixes only this sentence.
   - Recommended: (a) now, and re-check after the PSI run on the deployed fix.
2. **LCP 2.6 s vs the 2.5 s target:** try critical-CSS inlining (option 1 above) on its own branch, or accept 2.6 s for launch?

**Owner answers (2026-10-24):** (1) (a), leave the slow-connection CLS for now. (2) Accept mobile LCP 2.6 s for launch; no critical-CSS work before launch.

## Area 3: real phone (checklist, 2026-10-24)

Branch `test/stage7-area3-phone`, off `main` at `6cc6f03`. No phone is attached to this machine and `adb` isn't installed (the spike's copy is gone), so this area is a checklist for the owner to run by hand on the **vivo V2022** (Chrome). The agent critiques the results and recordings afterwards.

What it closes:
- the T-020 phone items still open from `SPIKE-REPORT.md` Follow-up 5: (c) confirmed on the phone, concern (e) without a screencast running, (h) fallbacks, the (f) baseline, recordings and the end battery reading
- the Chrome cold-start check (`SPIKE-SIGNOFF.md`)
- the Android font-fallback risk (TASKS: Android has none of the `local()` fonts the metric-matched fallbacks use)
- real hands on the screen; every earlier phone run used synthesised touch

### Before you start

0. **Switch Cloudflare Pages' production branch from `chore/deploy` to `main`** (Pages project → Settings → Builds & deployments → Production branch), then wait for the deploy. Until you do, the live site is the old build: no Inter preload, Notes code absent. Check: open https://syedmuhammadhussain.pages.dev/notes/. It should show the Notes index (hidden from the menus, but reachable). On the old build it's the 404 page.
1. Charge the phone above 50% and note the battery temperature (Settings → Battery, or *#*#4636#*#* if it shows there).
2. In Chrome: close every tab, then Settings → Privacy → Clear browsing data → "Cached images and files" (keep cookies). This makes the first visit a cold-cache visit.
3. Turn on the vivo's screen recorder (Control Centre → Screen recording). Record each numbered step below separately, and name the files with the step number.

### Checklist

| # | What to do | What to look for | Record |
| --- | --- | --- | --- |
| 1 | **Cold start.** Settings → Apps → Chrome → Force stop. Open Chrome, then https://syedmuhammadhussain.pages.dev/?debug. Wait 3 s, then scroll a little. | The overlay shows `start …`, then `trig→3D … step max …` and `LT start max …`. Taps during start-up respond without a visible wait. | Screenshot of the overlay once `trig→3D` appears. Repeat **5 times** (force stop each time) and note `step max` and `LT start max` each time. Any value over 200 ms matters |
| 2 | **First load, fonts.** Right after step 2 above (cold cache), open https://syedmuhammadhussain.pages.dev/work/ and watch the first screen without touching it. | Does the intro paragraph or the "Case studies" heading **jump** once the page has appeared? Does the headline font change visibly? | Screen recording, from tapping Enter until 5 s after the page appears |
| 3 | Same as 2 for the home page `/` (clear the cache again first). | Does the hero headline or intro **jump** or change font after appearing? | Screen recording |
| 4 | **Handoff, slow.** On `/`, drag slowly with one finger from the hero down past the About card (about 3 s for the whole movement), then back up. | The sheet flattens and lands exactly on the About card; does it move in **visible steps** rather than smoothly? Any flash or jump when the card takes over? On the way back up, the sheet returns | Screen recording |
| 5 | **Handoff, flick.** Same, with a fast flick down past the card, then flick back up. | Same as 4. A fast flick may skip most of the flight; that's fine. Look for flashes, the sheet left in the wrong place, or blank areas | Screen recording |
| 6 | **After the handoff (c).** With `?debug`, scroll past the About card into Work and stay there 10 s. | The overlay reads `loop never` (or the canvas count stays the same and fps doesn't rise). Scroll back to the hero: the sheet is back | Screenshot of the overlay while in Work |
| 7 | **Reduced motion (h).** Settings → Accessibility → "Remove animations" (or the vivo equivalent), then reload `/`. | No 3D; the flat paper sheet; nothing moves on scroll; the About card is simply there; headings are printed, not animated in. Turn the setting off again afterwards | Screen recording of one scroll through the page |
| 8 | **Motion toggle.** With animations back on, tap **MOTION ON** in the header to turn it off, then scroll `/`. | Same as 7. Tap again to turn motion on: the 3D comes back | Screenshot |
| 9 | **No WebGL (h, f baseline).** Open https://syedmuhammadhussain.pages.dev/?nowebgl and scroll the whole page twice at a normal pace. | The flat sheet, no 3D, no errors. Does scrolling feel the same as with the 3D? | Screen recording |
| 10 | **JavaScript off.** Chrome → ⋮ → Settings → Site settings → JavaScript → add the site under "Not allowed". Load `/`, `/work/` and the Zarrar case study. | All content is there and readable; links work; the flat sheet shows. Remove the block afterwards | One screenshot per page |
| 11 | **Menu.** Open the header menu on `/`, move through every link, close it. | It opens and closes cleanly, links go to the right place, nothing is cut off. (The open-menu look still needs your review: built without a design, T-025) | Screenshot of the open menu |
| 12 | **Work filters.** On `/work/`, tap a few filter chips, then "All". | Rows filter with no jump; chips are easy to hit with a thumb | Screen recording |
| 13 | **Certificates.** On `/`, tap a certificate image; in the dialog tap Verify (it opens a new tab), go back, close the dialog. | The dialog fits the screen; Close is easy to hit; focus doesn't jump around | Screenshot of the open dialog |
| 14 | **Contact form.** Fill it in with your own details and a message saying it's a phone test; send. | Errors show next to the right field if something is missing; the success message appears; the email arrives in your inbox | Screenshot of the success message |
| 15 | **CV and links.** Tap the CV link (Contact and footer), the GitHub and LinkedIn links. | The PDF opens or downloads; external links open | — |
| 16 | **Case study and back.** Open the Zarrar case study from Work, read to the end, press Back. | No 3D on the case study; Back returns you to the same place in Work | — |
| 17 | **Notes (hidden).** Open https://syedmuhammadhussain.pages.dev/notes/paper-sheet-three-js/ and scroll through it. | Code blocks and the table scroll sideways inside their boxes, not the whole page; "On this page" opens and its links jump to the right heading; Copy works | Screenshot of the page with "On this page" open |
| 18 | **Landscape.** Turn the phone sideways on `/` and `/work/`. | Nothing overlaps or gets cut off; no sideways page scroll | Screenshot of each |
| 19 | **Battery.** At the end, note the battery temperature again. | Compare with the start | Write both readings down |

### What to send back

- The screenshots and recordings, named by step number. Put them in `docs/project-memory/private/recordings/2026-10-2x/stage7-area3/` (git-ignored).
- The step 1 overlay readings (5 runs).
- One line per step: OK, or what looked wrong.

The agent then:
- critiques the recordings, frame by frame where it matters (steps 2–5)
- adds the results to this section
- fixes what's in scope on its own branch, after your OK

### Results

_To be filled in from the owner's run._

## Area 4: accessibility (2026-10-24)

Branch `test/stage7-area4-a11y`, off `main` at `132b171`. New dev dependency: **axe-core 4.14.0** (exact; owner OK 2026-10-24). New check: `tools/checks/a11y.mjs`, now part of `npm run check` (details in `tools/checks/README.md`).

### What was checked (automated, local production build under the real CSP)

| Check | Where | Result |
| --- | --- | --- |
| axe-core, WCAG 2.0 / 2.1 / 2.2 A + AA + best practices | all 9 prerendered pages + a 404 URL, at 1440 and 375 (after scrolling through) and with reduced motion | **pass** (after the fixes below) |
| axe in other states | home with `?nowebgl`, Motion off, the certificate dialog open, the phone menu open, JS off; a note on a phone with "On this page" open | **pass** |
| About card during the 3D | home 1440 / 375: skipped at the top (transparent by design until the sheet lands, D23), checked again in place after the handoff | **pass** |
| Keyboard | every page at 1440 and 375: skip link first; every Tab stop has a visible ring; none entirely under the sticky header (2.4.11); targets ≥ 24 px (2.5.8) | **pass** (after one fix) |
| Reflow (1.4.10) | every page at 320 px, and at 640 px (= 200% zoom on a 1280 px window) | **pass** (after one fix) |

`npm run check`: 60 accessibility results, all PASS.

### Found and fixed

1. **Code blocks in Notes: `<figure role="group">`** (axe `aria-allowed-role`; `<figure>` can't take that role). Removed the role; the figure keeps its label.
2. **Code blocks: `aria-label` on a plain `<pre>`** (axe "needs review" `aria-prohibited-attr`; `<pre>` has no role, so the label was ignored). The focusable scroll box is now `role="group"` with its label. I tried `role="region"` first, but that made each code block a landmark, and the Three.js note's three excerpts from one file then had duplicate landmark names (axe `landmark-unique`). `notes.mjs` now finds tables with `[role="region"]:has(table)`.
3. **Three.js note at 320 px scrolled sideways by 29 px.** The code block's header bar couldn't wrap the file name (`app/three/scenes/FolioScene.tsx`), which pushed Copy off-screen. The name now wraps (`min-w-0 wrap-anywhere`), and the Copy group doesn't shrink.
4. **Contact email link 23.5 px tall at 375** (under 24 px). Added `min-h-6`; about half a pixel taller, no visible change.

### Checked by hand and found fine

- **Work links measure 17 px**, but they're stretched over the whole row or card (`after:inset-0`). The row or card is the real target, and it draws the focus ring (`:has(a:focus-visible)`, D34). The check now measures the stretched area.
- **axe "needs review" contrast** (not failures), all looked at:
  - symbols axe can't judge (→ ↗, download icons; decorative, `aria-hidden`)
  - the hero's misregistration layers (decorative, D29)
  - code blocks, table cells and the screenshot placeholders, where axe can't compute the background. All are ink on `paper-shade` at worst: **13.81:1**.
- **`link-in-text-block`:** the About paragraph's UoPeople link is underlined at rest by a `::before` line (`.ld`), which axe can't see.
- **`aria-hidden-focus`:** only while the certificate dialog is open. Radix hides the rest of the page and its focus guards, and focus is trapped in the dialog, so none of it can be reached (the dialog's keyboard checks in `certificates.mjs` pass).

### Not automated: NVDA script for the owner

NVDA (free, nvaccess.org) with Chrome or Firefox on the live site, after Cloudflare serves `main`. Ten minutes. NVDA + Space switches browse / focus mode; H / Shift+H move by heading; D by landmark; Tab by focusable; Insert + F7 lists elements.

| # | Do | Expect to hear |
| --- | --- | --- |
| 1 | Load `/`. Press Tab once. | "Skip to content, link". Enter moves to the main content |
| 2 | Insert + F7 → Headings. | One h1 ("WordPress, Shopify and front-end development, done properly."); h2s "The story so far", "Selected work", "Certificates & learning", "Let's build something properly."; h3s under them. **Each heading read once**, not "The The story story" (the decorative print layers must stay silent) |
| 3 | Insert + F7 → Landmarks. | At least: banner, navigation "Primary", main, contentinfo, navigation "Footer" (the contact form may be listed too) |
| 4 | Tab to **MOTION ON** and press Space. | A toggle button that says Motion and its state (pressed / not pressed), and the state changes; the page stops animating |
| 5 | In Work, Tab to a case-study card. | One link per card: "Read case study: Zarrar Cooling Services" (or similar), not the card's whole text |
| 6 | In Certificates, Enter on an image. | A dialog named after the certificate; focus on Close; Tab cycles Close → Verify; Esc closes and returns to the image |
| 7 | In Contact, Tab into the form and press Send with the fields empty. | Each error read with its field; focus moves to the first field with an error |
| 8 | Fill the form and send (a real test message). | The success message is read out; note where focus ends up |
| 9 | Load `/work/`, Tab to a filter chip and press Space. | The chip's pressed state; the count ("n projects") announced |
| 10 | Load a case study, D through the landmarks. | aside "Project facts", navigation "More case studies"; links say where they go and "(opens in a new tab)" where they do |
| 11 | Load `/notes/paper-sheet-three-js/`. Tab to a code block's Copy button and press Enter. | "Copy code from …, button", then "Copied the code from …". The code block itself: "… source, scrolls sideways, grouping" |
| 12 | Load `/no-such-page/`. | The 404 heading and a link back to the front page |

Note one line per step: OK, or what NVDA said instead.

### Open

- The NVDA run (owner).
- Phone screen reader (TalkBack): a short pass during the area 3 phone run would be worthwhile, but it isn't in the checklist. Say if you want it added.
- `npm audit`: `body-parser` (high, DoS) and `fast-uri` (moderate). Both are in dev / build tooling, not in the shipped site, and not from axe-core (no dependencies). `npm audit fix` has fixes; to do on its own branch with the owner's OK.

## Area 5: browsers (2026-10-24)

Branch `test/stage7-area5-browsers`, off `main` at `904d926`. Owner choices: **skip Firefox** (not installed here); for Safari, **Playwright WebKit, installed and run by the owner** (steps below).

### What was checked

A shared smoke test (`tools/checks/smoke.mjs`), run on the production build under the real CSP:

- every page (home, `/work/`, the three case studies, `/notes/`, a note, the 404) at 1440 and 390: no script errors, no sideways scroll, one h1, the web fonts loaded, a screenshot
- home: WebGL2, the 3D starting after a scroll and ending at the About card (card fully visible), the Motion toggle, the certificate dialog (opens with focus inside, Esc closes)
- `/work/`: a discipline chip filters the list
- the contact form sent empty: fields marked, focus on the first error (nothing is sent)
- Notes: the Copy buttons are there
- CSS support: `oklch()`, `:has()`, `dvh`, `scroll-margin`, `overflow-wrap: anywhere`

### Results

| Browser | Version | Result |
| --- | --- | --- |
| Chrome (Windows) | 155.0.8059.85 | **25 / 25 pass** |
| Edge (Windows) | 155.0.4283.62 | **25 / 25 pass** |
| Firefox | — | skipped (owner) |
| WebKit (Playwright) | 27.2 (Playwright 1.64.0) | **25 / 25 pass** (2026-10-24, run in a worktree of `main` at `c2e5ca6`) |
| iOS Safari | — | not covered: no device here. The area 3 phone checklist can be run on an iPhone if one is available |

`npm run check:browsers` runs Chrome and Edge again. Screenshots: `docs/project-memory/private/recordings/2026-10-24/stage7-area5/{chrome,edge}/` (git-ignored).

**Screenshot comparison (Chrome vs Edge, pixel diff):**
- The 404 is identical (0.00%).
- The other pages differ by 1–28%. The cause is one thing: headless Edge draws a classic 17 px scrollbar (it ignores `--hide-scrollbars`), and Chrome under puppeteer hides it. At 390 the page is 17 px narrower in Edge, so some lines break one word earlier (for example the case-study title, "Zarrar Cooling / *Services*").
- Fonts, sizes, colours and layout otherwise match. Real Chrome and Edge on Windows both show that scrollbar, and the pages handle it: no overflow, every check passes.

**Notes on the run:**
- Edge on this machine exits at once under `puppeteer.launch` (it reports "Code: 0") but runs when started directly. An Edge update to 156 is staged, which may be why. `browsers.mjs` starts it itself with a debugging port and connects.
- The `/work/` filter count reads "27 → 10": each row is drawn twice (the row, and its inverted hover band), so the numbers are doubled, but the filter works.

### WebKit: steps for the owner

From the repo folder (`portfolio-site`), in a terminal:

1. `npm install --no-save playwright@1.64.0`. Playwright 1.64.0 (released 2026-10-07); `--no-save` keeps it out of `package.json`.
2. `npx playwright install webkit`. Downloads Playwright's WebKit build (roughly 70–100 MB) into Playwright's own cache.
3. `npm run build`
4. `npm run check:webkit`. Add `SHOTS=docs/project-memory/private/recordings/2026-10-24/stage7-area5` in front (Git Bash) to save screenshots too.
5. Send the output (the PASS / FAIL lines). If you saved screenshots, I'll compare them with Chrome's.

To remove it afterwards: `npm uninstall playwright` and `npx playwright uninstall`.

What WebKit on Windows doesn't cover: iOS-only behaviour (the Safari toolbar changing the viewport height, iOS touch and scrolling, Low Power Mode, iOS font fallbacks). For those, the area 3 checklist on an iPhone is the closest test.

### Open

- WebKit: done, 25 / 25. Two runs stopped first because the worktree had no `.env.local` (no contact endpoint, so Send is disabled until one is set, and Playwright waits for an enabled button where puppeteer clicks anyway). `smoke.mjs` stops at the first exception; making each section report a FAIL instead is a small follow-up.
- Firefox: skipped by the owner. Firefox's share in the target audience is unknown; it can be revisited before launch.
