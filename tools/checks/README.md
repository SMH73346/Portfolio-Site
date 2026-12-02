# Checks

Browser checks for the QA build (the production build plus the QA hooks,
such as the globe's `window.__globeCheck`), run in headless Chrome
with `puppeteer-core` (uses the installed Chrome; set `CHROME` to its path if
it isn't in the default Windows location).

```
npm run build:qa
npm run check
```

The production build (`npm run build`, what the host deploys) has those hooks
compiled out (`__QA__` in `vite.config.ts`); `npm run check:prod` (`prod.mjs`,
no browser) fails if any of them is still in it.

- `static.mjs`: no browser. Each prerendered case study is complete (one h1,
  the six sections, the facts, links to the other two, a screenshot slot per
  image, every `[VERIFY]` shown; T-015), and its result tiles: one per stat with a
  source, only with the client's recorded approval (T-063). Each short case note
  (T-064, `shortNotes.ts`) is prerendered with one h1, What I did, Visuals, a
  Result only with data, its facts, an image per slot, links to the other
  notes, no `[VERIFY]`, and a link from its /work row; it's in the sitemap.
  Testimonials (T-065): each page shows exactly the quotes with written, dated
  permission for it (home ≤ 2), and no other quote text appears anywhere.
  The headshot (T-066): until `images.ts` has `about/headshot`, no headshot
  `<img>` on home or `/about` and no `image` on the JSON-LD Person; once it
  does, an 800 px square on both pages and as the Person `image` on both.
  `/cv` (T-072): prerendered and indexable, one h1, Summary / Experience /
  Skills / Education / Certificates, every job from `cv.ts`, a download
  link to a PDF in the build, no phone number, and linked from Contact.
  Industries (T-069): `/work`'s Industry chips are exactly the industries
  in use, and each case study and case note shows its row's industry.
  Results strip (T-073): four numbers in the hero, counts from the data,
  the result equal to the approved case-study tile, every link landing on
  an existing id. How to work with me (T-070): in the home order after
  Services, both paths, every way to work, the hours, the care link lands,
  no price. Booking link (T-071): nothing while `site.booking.href` is
  empty; once set, a new-tab `noreferrer` link by the contact form.
  Responsive images (T-076): every image offers 480 / 768 where its source
  allows (own sets: headers, headshot, phone figures) and every width is built.
  Scroll videos (T-078): each video's MP4 and WebM exist, each under ~2 MB,
  with a still for its poster; case-study figures marked `video` render a
  `<video preload="none" muted loop playsinline>` (WebM, then MP4) and no
  prerendered play button. Globe skills (T-074): every skill a project lists
  is a globe tag, and home's cards and rows carry `data-skills` matching them.
  SEO (T-016): each indexable page has one
  unique title, a marker-free description, a canonical and `og:url` on
  `site.origin` matching its path, Open Graph + Twitter tags with `og.png`
  (checked 1200 × 630); `sitemap.xml` lists exactly those pages; `robots.txt`
  names it; home has a JSON-LD Person without email; `404.html` is noindex
  with no canonical. The prerendered `index.html` has the Certificates
  section between Work and Contact with every certificate title, 6 image links
  to full-size files that exist, exactly the Verify links in `certificates.ts`
  (new tab, `noreferrer`; none for PCAP) and no dialog markup (T-030);
  `dangerouslySetInnerHTML` appears nowhere in `app/`; the prerendered
  `work/index.html` has one row per `workIndex` entry, every name present (T-024).
- `headers.mjs`: the host headers (T-017) from `build/client/_headers`: security
  headers and a hashed CSP on every page, zero CSP violations through hydration,
  the globe starting, the certificate dialog, client navigation and a Formspree request
  (answered locally, nothing is sent), cache rules, 404 status for unknown URLs.
- `fallbacks.mjs`: the home page and its skills-globe hero (D43, D44): complete
  with WebGL disabled (no canvas, no 3D chunk), reduced motion (static sphere,
  underline drawn), the globe turning and the Motion toggle stopping it,
  keyboard (skip link, focus ring, 24 px targets, the globe's tags and arrow
  keys, no trap), JS disabled (headline, the phone globe, plain links), 375 px
  overflow; the 404 title and noindex after in-app navigation to an unknown
  path, case study or note (T-034). The old WebGL start-up and handoff suites went with the 3D sheet (D44); the covers' 3D has `three.mjs`.
- `three.mjs`: the one 3D moment (D56, T-080): the lazy chunk ≤ 250 kB gzip
  and the only one with a renderer; nothing fetched on load without input;
  the first scroll fetches it and the home covers settle as they scroll in,
  hidden as HTML only meanwhile, then no frames; no layout shift from it;
  /work covers already on screen stay flat, a hover leans one and hands it
  back, a click goes through the canvas; nothing fetched (no canvas) with
  reduced motion, Motion off, Save-Data or no WebGL; settles at 390. The
  chunk is cache-warmed after the "nothing on load" check, since the local
  server brotli-compresses it on the fly (~1.5 s) and a real host doesn't.
- `globe.mjs`: the hero globe's overlap on what it actually paints (T-051).
  The QA hook `window.__globeFrame(yaw, pitch)` paints one settled
  orientation through the component's own `paint()`, and the tags' boxes are
  read from the DOM: a full turn in 2° steps at 7 pitches (1,260 frames) at
  1280, 1440, 1920 (laptop), 1024 (tablet) and 390 (phone). The entrance:
  every animation frame (an in-page sampler) from the moment the live globe
  takes over until 3 s after it starts moving, at all five sizes (tags fly in
  in the back style and fade to full once landed). At the three laptop sizes
  the spinning globe is also sampled for 4 s afterwards. Fails on any overlap
  (> 0.5 px) between full-style tags (`li[data-tag-style="full"]`: front or
  middle band, landed, not yielded). The static prerendered frame shown before
  the live globe takes over (and with JS off) is checked too: it can't measure,
  so it takes the stored yield list `app/content/heroStaticYield.json`. A last
  pass fails when that list is out of date: at every width it lists, the live
  globe's measured start-frame yield (`window.__globeStaticYield`), unioned per
  layout, must equal the JSON. `__globeCheck` (the older re-computed sweep)
  stays.
- `globe-yield.mjs` (`npm run globe:yield`, after `npm run build:qa`): writes
  that list (phone 360 / 390 / 430, tablet 900 / 1024, laptop 1280 / 1440 /
  1920, from the JSON's `widths`). Build again afterwards so the prerender
  reads it. Re-run it whenever the globe's tags, sizes or fonts change.
- `certificates.mjs`: the certificate dialog (focus on Close, Tab cycles Close →
  Verify, Esc returns focus to the image, Enter opens it, Ctrl+click doesn't),
  the cards' entrance (start state, 60 ms steps, end at rest), reduced motion,
  the nav bar over the section, the JS-off image link, 375 px overflow and
  44 px Verify targets (T-030).
- `release.mjs` (`npm run check:release`, **not** part of `npm run check`):
  the launch gate (T-031). Reads the text and attribute values of every built
  HTML file, plus `sitemap.xml` / `robots.txt`, and fails on any `[VERIFY]`,
  `[PLACEHOLDER: …]` email, "[ Screenshot — permission pending ]", other
  "[ … ]" slot or `.invalid` placeholder domain, listing each with file and
  route. Pass a folder to check another build (`node tools/checks/release.mjs <dir>`).
- `notes.mjs`: Notes in the browser (T-019), for the build's state (hidden or
  live): every Notes page at 375 without horizontal scroll, visible canvas or
  console errors; index rows on screen at rest and rows below the fold rising
  in (reduced motion: all at rest); a note's code block (Copy copies and
  announces "Copied"; `<pre>` and table regions take focus with the 2 px
  ring; tables are named regions with caption and `scope="col"`); "On this
  page" marks each section while reading, its links land on the headings,
  and the phone `<details>` opens with 44 px links. `static.mjs` checks the
  Notes pages are prerendered and, while hidden, noindex and absent from
  every link, the sitemap, the head and RSS (live: the reverse), plus heading
  order.
- `motion.mjs`: the D31 motion language after the Phase 2 moves (T-061) on
  home, `/about` and `/work`, three ways. Motion on (1440, and 390 for home
  and `/about`): zones below the fold wait at the start state, nothing on
  screen blinks at load, each zone plays once when scrolled to and everything
  ends at rest; A headings print in (words 60 ms apart, ≤ 520 ms), B cards
  laid down (Story's short About, Experience, Services; Skills on `/about`;
  ≤ 710 ms a row), C the career chart's `--p` (0 below 85%, 1 past 35%,
  reversing), D How I work at 0 / 105 / 184 / 266 / 373 ms, F the cover lift
  and row band (home and `/work`), G the nav bar in the new order (Work, off
  over Story and Latest notes, Contact; About current on `/about`). Reduced
  motion (OS) and Motion off (the toggle's stored choice): no zone, no `--p`,
  everything at rest top to bottom, the cover doesn't lift, the band shows
  without sliding. Pressing the toggle mid-page settles every waiting zone at
  once. `static.mjs` checks the prerendered order of home and `/about`.
- `a11y.mjs`: accessibility (Stage 7 area 4). axe-core 4.14.0 (WCAG 2.0 / 2.1 /
  2.2 A + AA and best practices) on every prerendered page and a 404 URL at
  1440 and 375 after scrolling through, and with reduced motion; home with
  Motion off, the certificate dialog and the phone menu open, and JS off (the
  HTML without its scripts); a note on a phone with "On this page" open.
  Keyboard on every page at 1440 and 375: skip link first, every Tab stop has
  a ring (its own, or its card / row's for stretched links), none is entirely
  under the sticky header, every target is ≥ 24 px (stretched links measure
  their card / row; inline links in a sentence are exempt). Reflow: no
  horizontal page scroll at 320 px or at 640 px (200% zoom on 1280). axe's
  "needs review" items are listed as INFO, not failures. `A11Y_VERBOSE=1`
  prints each page as it's checked.
- `smoke.mjs`: the cross-browser smoke test (Stage 7 area 5), engine-neutral
  (only `goto` / `evaluate` / `click` / `keyboard.press` / `screenshot`):
  every page at 1440 and 390 with no script errors, no sideways scroll, one
  h1 and its web fonts; home: WebGL2, the 3D starting after a scroll and
  ending at the About card, the Motion toggle, the certificate dialog; a
  `/work/` filter; the contact form's errors when sent empty (nothing sent);
  Notes Copy; the CSS features the site relies on. Not in `npm run check`:
  - `npm run check:browsers` (`browsers.mjs`): Chrome and Edge. Edge on this
    machine exits at once under `puppeteer.launch`, so it's started with a
    debugging port and connected to. Set `SHOTS=<folder>` for screenshots.
  - `npm run check:webkit` (`webkit.mjs`): Playwright's WebKit (Safari's
    engine). Playwright isn't a dependency: `npm install --no-save
    playwright@1.64.0` and `npx playwright install webkit` first.
  `run.mjs` runs only the suites named on its command line when given any.
- `baseline.mjs` (**not** in `npm run check`; measures, asserts nothing): the
  review baseline (T-048, `docs/project-memory/review-plan/BASELINE.md`).
  `node tools/checks/run.mjs baseline.mjs` after `npm run build:qa`: globe
  overlap (`__globeCheck` + 30 s of live samples at 1280 / 1440 / 1920),
  section heights at 390, the first Work card at 1440×900, text under 12 px
  and targets under 24 px on every sitemap page, repeated heading text,
  image alt text, full-page screenshots. Fonts run on the production build:
  `BASELINE_ONLY=fonts` after `npm run build`. JSON goes to `build/baseline/`,
  screenshots to `review-plan/baseline/` (`BASELINE_SHOTS` to change it).
  Re-run it after Phase 1 for BASELINE.md's "After Phase 1" column.
- `serve.mjs`: local stand-in for a static host (HTTP/2 + TLS + brotli,
  `404.html` with status 404, and the `_headers` rules applied as Cloudflare
  Pages does, so every check runs under the real CSP). Makes a self-signed cert in `.cert/` (git-ignored)
  on first run; needs `openssl` (Git for Windows has it).

The globe checks read the `window.__globeCheck`, `__globeFrame` and `__globeStaticYield` QA hooks (`__QA__`),
so keep them when changing `app/sections/HeroV2.tsx`.
