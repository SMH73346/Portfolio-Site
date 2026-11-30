# Phase 4: Positioning and lead paths (2–3 days)

**Branch:** `feat/positioning` · **Depends on:** Phases 2 and 3 (the results strip needs Phase 3's numbers) · **Decision:** D46 · **Goal:** the hero speaks to every kind of lead, and each audience has its own path to contact.

Audiences (D46): agencies, small businesses, specific sectors and recruiters.

## Tasks

### T-068: Hero subline and buttons
- Keep the headline "Front-end development, done properly." (D27 wording stays).
- New subline about the outcome, not one audience. Draft for the owner to approve or rewrite: *"I build fast WordPress and Shopify sites and React apps for businesses, agencies and teams, from first brief to ongoing care."* `[VERIFY: owner wording]`
- One proof line under it (current role plus project count). The count must match `/work`. `[VERIFY]`
- Two buttons: **"Start a project"** (→ Contact, with a `?type=project` hint the form can preselect) and **"Hiring? View CV"** (→ `/cv`). Replace "Explore Projects" and "Let's Work Together".
- Update `site.ts` and the share description only if the owner changes positioning there (D42 keeps "Front-End, WordPress & Shopify Developer").

- **Done (2026-11-27, `feat/positioning`):** headline unchanged; subline = the draft above (`hero.subline` in `site.ts`; **approved by the owner as is, 2026-11-27**), replacing "3.5+ years building fast, well-made websites across Front-end, WordPress and Shopify."; proof line "3.5+ years · Web Developer at Ghost Digital and Data · 15 projects", the count from `workIndex.length` and linked to `/work/`. Buttons: **Start a project →** goes to `#start-project` (the contact form's id) instead of a `?type=project` query, so it's a same-page anchor (no reload, works without JS); once hydrated the form shows a project prompt in the message box, sends a hidden `enquiry: project` and uses the subject "Project enquiry from …". **Hiring? View CV →** goes to `/cv/`. Site and share descriptions unchanged (D42). Fold unchanged: "Selected work" heading 48 px below it at 1440 / 1280 / 1024; buttons in the first screen at every width (≥ 44 px), no overflow, axe clean. `fallbacks.mjs` updated: the keyboard test now follows Start a project to the form (prompt and `enquiry` present), the JS-off test expects `#start-project` and `/cv/`. Not tracked in Umami yet (no event was asked for; T-071 adds `booking-click`).

### T-069: Sector path (industry tags)
- `industry` field per project in `projects.ts` (e.g. legal, e-commerce, field services and repairs, agency, government). `[VERIFY each]`
- An Industry filter on `/work`, next to the discipline and type filters (D25 pattern; only industries that have rows).
- Case-study titles or standfirsts name the industry ("Sterlington Law: law firm website").

- **Done (2026-11-27, `feat/positioning`):** industries confirmed by the owner: Field services & repairs (Zarrar), Legal (Sterlington), Healthcare (Toiyabe), E-commerce (Aerosoft, HiFi, My Hair Shop, Product Image Studio), Construction & trades (EE Glazing), Government (Senate of Pakistan, SCO), Agencies & IT services (Ghost Digital, Axie, InCloud Data), Business services (GDDLTD); CoDev untagged (sector unknown; shows under All only). `/work` has an Industry filter beside Discipline and Type: one at a time, in the URL (`?i=legal`), combining with the others, chips only for industries with rows, Clear resets all three. **Deviation:** instead of rewriting the owner-approved titles and standfirsts, each case study and case note shows an **Industry** fact (first in the facts list, from its index row). Checks: `static.mjs` (chips = industries in use; each case page's Industry fact); browser test at 1440 / 390 (switch, combine, shared URL, clear, axe clean, chips ≥ 24 px, no overflow); motion suite passes. On phones the eight chips add about six rows to the filter bar: a dropdown there is a possible follow-up.

### T-070: "How to work with me" block
In or next to Services:
- **Small businesses:** fixed-price project, plus an optional monthly care plan (updates, backups, speed and security checks). Link the WordPress maintenance checklist note as proof.
- **Agencies:** white-label and overflow work (the agency owns the client), which stacks.
- **Engagement types:** fixed project, retainer, hourly.
- **Hours:** the real overlap with UK, EU and US time zones. `[VERIFY: owner's hours; the review's "4–6 hours" isn't a fact]`
- Price: leave it out until O22 is decided.

- **Done (2026-11-27, `feat/positioning`), from the owner's answers:** a fourth Story card on home after Services, **How to work with me** (`workWithMe` in `skills.ts`; same sheet and B lay-down as the other cards). Small businesses: a fixed-price project, then an optional monthly care plan (WordPress or Shopify updates, backups, speed checks and security fixes), linking "My WordPress maintenance checklist". Agencies: white-label builds, "I build, and your agency owns the client" (the owner didn't list overflow work, so it isn't claimed). Ways to work: fixed-price projects, monthly retainer, hourly, agency white-label. Hours: "Flexible schedule. Live calls roughly 2–10 pm Pakistan time (PKT, UTC+5): the UK and EU working day, and US East Coast mornings" ("roughly": daylight saving moves it an hour). No price (O22 open). Checks: `static.mjs` (home order now includes the card; both paths, every way, the hours, the care link lands, no price pattern), `motion.mjs` (Story B now expects four cards; 620 ms), axe clean, no overflow, CLS 0 at 1440 / 390.

### T-071: Booking link
- Cal.com or Calendly link (owner creates the account) beside the contact form and in "Start a project".
- Umami event `booking-click` in `app/lib/analytics.ts` (D42); update the CSP only if the booking provider is embedded. A plain link needs no change.

- **Built (2026-11-27), waiting for the owner's Cal.com URL:** `site.booking` in `site.ts` (`href: ""`): while empty nothing renders. Once set, "Prefer to talk? Book a call ↗" sits at the top of the contact form (beside it on desktop, and where "Start a project" lands), a plain new-tab link with `noreferrer`, so the CSP doesn't change (no embed). `eventForLink` returns `booking-click` for the booking page and anything under it (`app/lib/analytics.test.ts`, 3 tests: booking, another Cal.com page isn't, existing events unchanged). `static.mjs` checks both states. Tried with a test URL (not committed): static + headers pass, axe clean, CLS 0 at 1440 / 390. **When the owner sends the URL:** set `site.booking.href`, add Cal.com to `/privacy` (what the visitor gives Cal.com when booking), build, deploy, then confirm `booking-click` in Umami on the live site.

### T-072: `/cv` HTML page
- Prerendered `/cv` from the same source as the PDF (`private/cv/cv-source.html` → a data file or MDX; **no phone number**, D35). Download PDF button; `noindex` is the owner's choice (default: indexed).
- A "Remote roles" line under Contact linking to `/cv`.

- **Done (2026-11-27, `feat/positioning`):** `app/content/cv.ts` holds the CV ported unchanged from `cv-source.html` (edit both together, then re-export the PDF); `/cv` (`app/routes/cv.tsx`) shows the header with Download PDF (the existing `/cv/syed-muhammad-hussain-cv.pdf`) and "Open to remote roles & freelance", then one sheet: Summary (with email, LinkedIn, GitHub), Experience, Skills, Education, Certificates. Indexed (owner's default) and in the sitemap; no phone number. Under Contact: "Hiring for a remote role? View my CV →". `static.mjs` checks the page (h1, five sections, every job, PDF link resolves, no phone number, indexable) and the Contact link. axe clean, no overflow, CLS 0 at 1440 / 390.
- **CV brought in line with the site (owner, 2026-11-27):** in `cv-source.html` (owner's machine, git-ignored) and `cv.ts` alike: the Summary and Zarrar say a single head office grown into multiple regions (a region ID on every table, row-level security per Regional Admin; no more "tenant" or "branch panels"); Aerosoft gains a stack line (Shopify · Kalles theme · React · Node.js), the product-data API and the React / Node.js order dashboard, keeping the order-fulfilment workflow; Skills gain plugins (WordPress), Liquid (Shopify) and the AI-assisted development line (Tools), and lose Premiere Pro and Filmora. The PDF is re-exported with `npm run cv`: the static `@fontsource/inter` and `@fontsource/jetbrains-mono` 5.3.0 are exact devDependencies again (removed as unused on 2026-11-22, which broke the script); the PDF embeds only Instrument Serif (regular, italic), Inter (400, 500, 600) and JetBrains Mono 400, no Type 3 fonts, 2 pages, 77 kB (was 75 kB).

### T-073: Results strip under the hero (after Phase 3)
- 3–4 numbers (years, projects, platforms, plus one result), each linking to its evidence. Only numbers confirmed in Phase 3.

- **Done (2026-11-27, `feat/positioning`):** inside the hero's text column, under the buttons, rather than below the hero: below it would push "Selected work" past the 150 px fold target (it stays at 48 px at 1440 / 1280 / 1024). Four numbers, each a link to its evidence: **3.5+** years in web development → `/cv/#cv-experience`; **15** projects (the /work index length) → `/work/`; **3** disciplines (`disciplines` in `site.ts`; "disciplines", not "platforms": Front-end isn't a platform) → `/about/#spread-skills`; **71% → 91%** GTmetrix, Sterlington Law → `/work/sterlington-law/#case-results`. The result is copied into `site.ts` (the home bundle doesn't carry `caseStudies.ts`); `static.mjs` fails if it differs from the approved tile or the study loses its client approval, and checks the counts and that every link lands on an existing id. Screen readers hear "71% to 91%". The proof line keeps the years and project count too (owner, 2026-11-27, after trying it as the role alone). On phones the strip is 2 × 2 under the buttons (home about 180 px longer at 390). axe clean, CLS 0, no overflow, links ≥ 44 px.

### Later (O12, deferred by the owner on 2026-11-23): custom domain
Not in this phase. When it's time: buy the domain, attach it in Cloudflare Pages, set up `hello@` with Email Routing, then follow the O12 checklist in `DECISIONS.md`.

## Acceptance
- A recruiter reaches the CV in one click from the hero; a client reaches Contact or booking in one click.
- Every audience path has a visible entry point: hero button, how-to-work block, industry filter, `/cv`.
- New events visible in Umami on the live site; all checks pass.

## Result (2026-11-27, end-of-phase QA on `feat/positioning`)
- Typecheck; unit tests **13 / 13** (10 globe + 3 analytics); `npm run build:qa` + `npm run check` **259 / 259**; `check:browsers` **70 / 70** (Chrome 158 and Edge; `smoke.mjs` now also loads `/cv/` and the three case notes); `npm run build` (no prerender failure) + `check:prod` (59 files) + `check:release` (19 files) pass.
- Acceptance: a recruiter reaches the CV in one click from the hero (Hiring? View CV) and a client reaches the contact form in one (Start a project; booking once the URL is set). Every audience path has an entry point: hero buttons, How to work with me, the Industry filter, `/cv` (and "Hiring for a remote role?" under Contact).
- **Booking URL set (owner, 2026-11-27):** `https://cal.com/smh01/30min`; `/privacy` gains "Booking a call" (Cal.com handles the booking and its details; used only to hold the call), the booking link joins the Umami examples, updated 27 November 2026. Static, headers and a11y pass with the link; production build, `check:prod` and `check:release` pass.
- **Open:** "New events visible in Umami on the live site": after the deploy, click Book a call once and confirm `booking-click` in Umami.
