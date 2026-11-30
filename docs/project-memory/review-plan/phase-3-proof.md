# Phase 3: Proof (about 1 week; mostly owner content)

**Branch:** `content/proof` (code parts can start before the content arrives) · **Depends on:** Phase 2 merged · **Goal:** case studies with real results, consistent covers, and social proof.

The agent builds the components so they **render nothing when the data is missing**. The owner supplies every fact. Nothing invented ships; anything missing stays `[VERIFY]` in data and is hidden on the page.

## Owner checklist (collect before or during the phase)
- [ ] **Sterlington:** before/after LCP or Lighthouse numbers from the Aug 2026 performance work, with dates and tool. `[VERIFY: do the "before" numbers exist?]`
- [ ] **Zarrar:** regions live, portals replaced, work orders per month or a range, user roles. `[VERIFY]`
- [ ] **Aerosoft:** catalogue size, product sync time or frequency. `[VERIFY]`
- [ ] **Screenshots** for covers: Zarrar admin dashboard (names blurred), Aerosoft, Sterlington; plus 2 each for Ghost Digital, GDDLTD and Toiyabe.
- [ ] **Testimonials:** 2–3 quotes with name, role, company and **written permission to publish**. Fiverr and Upwork reviews only word for word.
- [ ] **Headshot:** one photo, at least 800 px, for the short About and JSON-LD.
- [ ] **GitHub:** which 2–3 repos to pin (Product Image Studio is a candidate; its README must say how it was built, honestly).

## Tasks

### T-062: Composed project covers
- One cover style: a browser or phone frame on the cream background showing one screen. Build it as an image-pipeline step in `tools/images/` (frame plus screenshot into a WebP), not by hand per image, so every cover matches.
- Replace the current tall cropped covers on Work, `/work` and the case-study headers.
- **Owner (2026-11-26):** every cover uses one browser-frame style (not a phone frame); Zarrar shows the admin dashboard with names blurred; CLS 0 wherever covers appear; run the image, static and layout checks before committing.
- **Done (2026-11-26):** `tools/images/build.mjs` composes each cover (`frame` in `sources.mjs`): the capture's top in a square, ink-bordered window with an empty address bar (no text baked in), on the paper ground with the cards' hard shadow, bleeding off the bottom. Two crops per case study: `work/<slug>/cover` 1600×1200 (4:3: home and `/work` cards, the case-study header below lg) and `work/<slug>/header` 2400×750 (16:5: the header from lg, through `<picture>` art direction in `Picture`'s `art` prop, so only one is fetched). Each slot has its image's ratio, so nothing is cropped; the home cards' image area went from 4:5 to 4:3 at lg. `blur` boxes (original pixels) are applied first for every image from that file: ZCS-admin.png's Recent Activity Feed names. Checks: `npm run images`, typecheck, `static.mjs` + `motion.mjs` pass; a probe of home, `/work` and the three case studies at 1440 / 1024 / 390 found every cover slot within 2% of its image's ratio, the wide header chosen at 1440, and CLS 0 on every page except a cold first load of home at 1440 (0.0004–0.0006 in 3 of 15 loads, sources the header nav text, not the covers; Phase 2 saw 0.0001 there too).

### T-063: Result stat tiles
- A `results` field per case study in `caseStudies.ts`: `{ value, label, note? }[]`, up to 4, each with a `source` comment in the data.
- A `ResultStats` component above each Results section; if the array is empty it renders nothing.
- Ranges and percentages are allowed for confidential numbers.

- **Done for Sterlington (2026-11-26):** the field is `stats` (`results` is already the prose paragraph): `{ value, label, note?, source }`, plus `statsApproval: { by, date }` per case study; `ResultStats` (`app/components/folio/ResultStats.tsx`) renders nothing without both. Tiles sit at the top of Results; "→" is read as "to", a leading "~" as "about". Sterlington's four, from the owner's `Sterlington-Website-Speed-Navigation-Report.pdf` (16 Aug 2026) § 5 Before & After (checked against the table: 2 → 0; ~2,406 ms and ~3,654 ms → 0 ms; ~2,598 → ~2,183 ms), the owner's own investigation and fixes, client approval to publish 2026-11-26; the two delay tiles carry "For an affected visitor, single-location test" (the report's caveat). The Lighthouse JSONs in that folder are not a source (owner). `static.mjs` checks one tile per approved stat, a source on each, none without approval. **Zarrar and Aerosoft:** no tiles until the owner sends sourced numbers.
- **Sterlington tiles replaced (owner, 2026-11-26, later the same day):** (1) GTmetrix Performance, homepage 71% → 91%; (2) LCP, homepage 1.3 s → 0.85 s; (3) TBT, homepage 374 ms → 149 ms, each noted "GTmetrix, Seattle, single run each", from `gtmetrix-home-before.pdf` (25 Sep 2026) and `GTmetrix-report-www.sterlingtonlaw.com-20261126T060344-Gx5rHpTe.pdf` (26 Nov 2026), both Seattle, Chrome 154, Lighthouse 12.6.1, single runs (checked: 71% / 1.3 s / 374 ms and 91% / 846 ms / 149 ms); (4) ~3.7 s display delay removed, Team page (Aug 2026 fix), from the 16 Aug report § 5. Not used (owner): page size (it went up, 3.22 → 3.49 MB) and the Team-page November GTmetrix report (no before). All the owner's own work; client approval 2026-11-26. The Results text names the Sep–Nov work from the owner's list (2026-11-26): stylesheets combined, banner image loaded first, unused plugins and scripts removed (requests 98 → 77, from the two GTmetrix PDFs), caching tightened through Cloudflare, images kept converting to WebP. No `[VERIFY]` left: `check:release` passes.
- Also in this commit (owner, 2026-11-26): Zarrar Fig. 1 is the public homepage capture (`ZCS-desktop.png`, the 51 px logged-in bar cut), so the cover (admin) and Fig. 1 differ.

### T-064: Short case notes (Ghost Digital, GDDLTD, Toiyabe)
- A short case-study layout (half a page): what I did, 2 figures, 1 result. Reuse the case-study route with a `short` variant, without a new page type.
- Wording rules: GDDLTD is "developed, not designed"; Toiyabe is the pages and admin-panel work only (profile); Ghost Digital is the company site in WordPress.
- Permission: the owner confirmed all projects on 2026-10-25, and confirmed on 2026-11-26 that this covers the short notes: they go live once the owner approves the wording.

- **Done (2026-11-26), with the owner's answers** (a line the owner didn't answer is left out; no `[VERIFY]` on these pages): Ghost Digital = WordPress + Elementor, built and maintained (updates and fixes), "At Ghost Digital and Data, since 2025, ongoing maintenance"; GDDLTD = Ghost Digital and Data Ltd's own company site (type stays "employer"), front end in React + Tailwind CSS from a GDD designer's designs, developed, not designed, no timeline; Toiyabe = freelance, Mar – Apr 2024, existing React site built by others, pages redesigned and updated (including the home page), new pages built, admin-panel UI/UX fixed, no other pages named. No results, so no Result section.
- Data `app/content/shortNotes.ts` (plain data; `ShortNote`); `/work/<slug>/` loads a case study or a note (`kind`), the short layout is `ShortCase` in `work.$slug.tsx` (header, framed cover + wide header as T-062, facts with Timeline only when given, What I did, two figures, Result only with data, previous / next through the notes); `react-router.config.ts` prerenders them (sitemap); the /work rows link them as "Case note" (`shortNote` in `workIndex`). Images: cover, header and figures from the owner's captures; desktop figures 16:10 from below the banner (`top`), phone figures the top 3:4 of the capture (Ghost Digital's and GDDLTD's phone captures are transparent from row 785, a capture gap; cutting the band out joined two paragraphs into a wrong sentence, so it was dropped). Toiyabe's two figures are both from the home page (owner: no admin-panel figure).
- Checks: typecheck, `npm run images`, `static.mjs` (new: each note complete, no `[VERIFY]` or empty slot, its /work link, in the sitemap) and `motion.mjs` pass; axe clean on all three at 1440 and 390; every cover / figure slot matches its image's ratio at 1440 / 1024 / 390 and CLS 0 on the notes (the only mismatch is Sterlington Fig. 1, a wide capture cropped in its 16:10 slot since 2026-10-25). One `build:qa` prerender failure (`/work/sterlington-law.data`) passed on rerun with no change, as noted before in HANDOFF.

### T-065: Testimonials
- `app/content/testimonials.ts` (quote, name, role, company, project slug, `permission: true` required to render).
- **Owner (2026-11-26):** a quote shows only if the quoted person gave written permission; the data records that permission and its date.
- Shown next to the related case study and as 1–2 quotes on the home page under Work. Nothing renders until the data exists.

- **Built (2026-11-26), empty until the owner sends quotes:** `app/content/testimonials.ts` (`quote, name, role, company, project?, home?, permission: { written, via, date }`); `publishable()` needs `written: true`, a `via` and a YYYY-MM-DD date. `Testimonials` (`app/components/folio/Testimonials.tsx`) renders nothing for an empty list: on home under the three case cards ("In their words", at most 2 with `home: true`), and after Results on a case study / after Visuals on a case note (the quotes whose `project` is that page). `static.mjs` checks each page shows exactly the permitted quotes and that no unpermitted quote text appears, using its own copy of the rule (tested: with `publishable()` broken to pass everything, the check failed on the unpermitted sample). The layout was previewed locally with clearly marked sample quotes, not committed; axe clean at 1440 / 390.

### T-066: Headshot
- Through the image pipeline (sizes plus WebP), in the short About and on `/about`; add `image` to the Person JSON-LD (D42).

- **Built (2026-11-26), empty until the owner's photo arrives.** The owner saves it as `docs/project-memory/private/headshot/headshot.jpg` (or `.jpeg` / `.png` / `.webp`; the folder exists, git-ignored) and runs `npm run images`. The pipeline (`sources.mjs` entry `about/headshot`, alt = the owner's name) cuts it square (`square`: the top of a tall photo, the middle of a wide one), publishes 256 / 512 / 800 px AVIF + WebP with EXIF stripped, and skips it if its short side is under 800 px (`minSide`, the owner's minimum). Then: the existing slot on home's short About (8rem), on `/about` beside the text from lg (12rem) and above it on phones (8rem), and `image` (the 800 px WebP, absolute) on the Person in the JSON-LD of home and `/about` (`headshotUrl()` in `seo.ts`). Without the photo nothing renders and there is no `image`: the `/about` card is pixel-identical to before (1440, 390; home's About too). `static.mjs` checks both states (no photo: no `<img>`, no `image`; photo: 800 px square on both pages and in both JSON-LDs, file in the build). Tested locally with a generated placeholder silhouette (never committed, removed with its outputs): a 600 px version was skipped as too small; a 1000 × 1250 one came out 800 × 800 from the top; the static check passed in both states; axe clean and CLS 0 on home and `/about` at 1440 / 390.

### T-067: Code samples — moved to Phase 5 (owner, 2026-11-26)
- Skipped in Phase 3 and moved to [Phase 5](phase-5-polish.md), after T-079: the repos the owner would pin aren't ready to be public yet, and the case studies are client work with no public code to link. Conditions are recorded there and in TASKS.

## Acceptance
- Every number on the site has a source in the data file and the owner's OK.
- No empty component, placeholder box or `[VERIFY]` text is visible on the live site.
- Covers are consistent across Work, `/work` and the case studies; CLS 0; image sizes within the pipeline budget.
