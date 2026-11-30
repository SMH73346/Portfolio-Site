# Phase 2: Restructure the home page (3–4 days)

**Branch:** `feat/home-restructure` · **Depends on:** Phase 1 merged · **Decisions:** D47, D48 · **Goal:** visitors reach Selected Work within one scroll of the hero; the home page gets much shorter.

## Gate: design first (owner)

No code until the owner approves a layout on the Claude Design canvas, at 1440 and 390, showing:
1. Hero (unchanged in this phase; the buttons change in Phase 4)
2. Selected Work: 3 featured cases plus the first 6 Index rows plus "See all work (n)" (D25)
3. Short About: 3–4 lines, a headshot slot (filled in Phase 3) and a "More about me →" link to `/about`
4. Experience: the career chart and roles
5. Services
6. Latest notes
7. Contact

…and the new `/about` page: the full About text, Skills (Phase 1 grouping), How I work and Certificates.

Save the approved designs in `reference/design/` and note them in `DECISIONS.md` (D47).

**Mockups for review (2026-11-25):** `reference/design/phase-2/` — `index.html` shows home and `/about` at 1440 and 390 side by side; `home.html` and `about.html` open on their own. Built by `tools/design/phase2-mockups.mjs` (removed in T-061 once the design was approved and built; it's in git history) from the production build (real markup, CSS and fonts, JS off); amber dashed notes are annotations, not design. Open questions in them:
- **Owner, 2026-11-25: approved** with the hero as is and Work's top padding ~48 px on home; the target is now the “Selected work” heading within 150 px of the fold (48 px in the mockup). Was:
- **The fold target can't be met by the reorder alone.** With the hero unchanged (it fills the first screen), the first Work card sits **236–251 px below the fold** at 1280 / 1440 / 1920 (Work's 96 px top padding + its heading). Within 100 px needs a shorter hero or a tighter Work top. `[VERIFY: owner — which, or accept ~240 px]`
- Home at 390: about **10,150 px** without the notes (15,523 today, −35%: meets the one-third target).
- `[VERIFY]`: the short About (a cut of today's About copy, no new facts), the `/about` page title ("About me"), the four O21 captions (Next.js "React with routing and server rendering", Sass "Structured, reusable stylesheets", Express.js "REST APIs on Node.js", Webpack "Bundling front-end builds": what each tool does, no project claimed; the career notes name no project for them).
- Story keeps its heading on home and holds the short About, Experience and Services (Services full width now that Skills moves). `/about`: h1, then About, Skills, How I work (their labels become h2 in code), Certificates with the 4 WordPress projects as a collapsed list.

## Tasks

### T-057: `/about` route
- New prerendered route `app/routes/about.tsx`, added to `routes.ts`, the prerender list, the sitemap, the nav (`navigation.ts`: Work · About · Notes · Contact, or the order in the approved design) and the footer's Navigate group (`FOOTER_SPEC.md`).
- Its own title, description, canonical, Open Graph, and JSON-LD `AboutPage` linking to the Person.
- Move the Skills, How I work and full About content there by reusing the existing components, without copying them.
- **Done 2026-11-25:** `app/routes/about.tsx`; Story exports `AboutCard` (`heading={false}` on /about), `SkillsCard` (`standalone`) and `HowIWork`, with a heading level (2 on /about, 3 on home); home renders as before (prerendered HTML identical apart from Story → About in the nav and footer). The 404 Contents keeps its Story row (`/#story`) until T-058.

### T-058: New home order
- Reorder `app/routes/home.tsx`. Story keeps only Experience and Services (or as approved); a new short About block follows Work.
- Update the nav's current-section bar (D31 G) and every in-page anchor (`#work`, `#story`…). Search the codebase and the Notes content for old anchors.
- Remove anything the move leaves unused.
- **Done 2026-11-25:** order Hero → Work → Story (About, Experience, Services) → Certificates (stays until T-060) → Latest notes → Contact; the full About card stays in Story until T-059 swaps in the short one. Work `pt-12` on home only: “Selected work” heading 48 px below the fold at 1280 / 1440 / 1920 (target 150). Anchors: `/#story` still resolves (Story keeps its id, no nav link); the 404 Contents link Story → About; Notes content has none. Removed: Story’s Services + Skills pair row and the home variants of SkillsCard / HowIWork. `/about` paragraphs use `max-w-3xl` (owner: 65–75 characters a line; median 69, max 74).

### T-059: Short About block
- 3–4 lines from the existing About copy (owner approves the cut), a headshot slot that shows nothing until a photo exists (no placeholder box), a "More about me →" link and the CV link.

### T-060: Certificates on `/about` (D48)
- Google IT Automation and PCAP as full cards (the D32 card style).
- The 4 WordPress guided projects in a collapsed "All certificates (n)" list with `aria-expanded`: title, issuer, year, Verify link, no images.
- Remove the Certificates section from the home page.
- **Done 2026-11-25:** last section of /about; the WordPress list is a button (aria-expanded) + list toggled with the `hidden` class (the base layer hides `[hidden]` with !important, which the no-JS override couldn’t beat), collapsed in the prerender, open without JS. Home at 390 after T-060: **10,101 px** (mockup ~10,150, −35% from 15,523: the one-third target met).

### T-061: Motion and checks after the move
- Re-test the D31 motion: headings print in, cards are laid down, Experience FLIP, cover lift. Check each with reduced motion and with motion off.
- Update the `tools/checks/*` suites for the new routes and order (smoke, a11y, sitemap, prerender).
- **Done 2026-11-25** (`83728ee`): new `tools/checks/motion.mjs` in `npm run check` (56 checks): A–D, F, G on home, `/about` and `/work` with motion on (1440 and 390), reduced motion and Motion off, plus the toggle pressed mid-page. All pass, nothing in the code needed changing. "Experience FLIP" (D31 E) hasn't existed since D32 removed the Story certificates block, so there's nothing to test. An entrance already playing when Motion is switched off finishes its ≤ 710 ms run rather than snapping (zones still waiting settle at once). `static.mjs` checks home's and `/about`'s prerendered order, and that `/about` is indexable with AboutPage JSON-LD. smoke, a11y, headers and sitemap already covered `/about` (T-057–T-060). `tools/design/phase2-mockups.mjs` removed.

### T-046: Hydrate only the active globe (moved here 2026-11-24)
- Keep the two inactive prerendered static globes out of React's hydration (`app/sections/HeroV2.tsx`); the prerender stays as it is.
- Why now: Lighthouse mobile on the QA build spends ~1.6–1.8 s in style and layout with a ~500 ms long task on the document (`BASELINE.md` § 10, TBT median 511 ms). This and the shorter home page both cut it; measure them together.
- **Acceptance:** mobile TBT on `/` no worse than BASELINE § 10 (and lower is the point); no layout shift at hydration (the load-flash check at 360 / 1024 / 1366); `globe.mjs` still passes, including the static frame and the stored yield list. Don't reopen the load-flash design to chase it (owner, 2026-11-22).
- **Closed 2026-11-25, not worth it (owner):** tried in `027815a` (dehydrated Suspense boundaries for the two hidden globes, plus `app/entry.server.tsx` with `progressiveChunkSize: Infinity`), about 11 ms TBT gain (233 → 222 ms), inside the noise. Reverted in `aadf310` for complexity; BASELINE § 10 keeps the numbers. Phase 2's shorter page is what brought TBT to about 230 ms.

### T-052: Skills list regrouped (+ O21), moved here from Phase 1
- In `app/content/skills.ts` (and `heroSkills.ts` if shared), group skills into **Core** (about 6, daily use), **Comfortable** and **Familiar**. **Owner picks the Core list: `[VERIFY: Core skills]`.**
- Remove Filmora and Premiere Pro.
- GSAP and Three.js stay only where the owner has shipped with them (the spike counts as "used"; label it honestly), `[VERIFY]`.
- Add one-line descriptions for the Next.js, Sass, Express.js and Webpack globe tags (O21). **Owner supplies the wording**, or the agent drafts from `career-journey.md` and marks it `[VERIFY]`.
- Skills now lives on `/about` (T-057): regroup it there, not in Story.
- **Done 2026-11-26, new approach (owner):** the Core / Comfortable / Familiar tiers are dropped. The stack depends on the project (Shopify work in Shopify, WordPress in WordPress, React or Next.js for apps), so one daily "Core" list wouldn't be true. `skills.ts` has five platform rows with the globe's categories and colours: Front-end, WordPress, Shopify, Back-end, Tools & care (Site care, Design and Tools merged, owner's pick). Most-used first in each row. Liquid added to Shopify; Premiere Pro and Filmora removed; "AI-assisted development: Claude Code, Cursor, Antigravity" added. GSAP and Three.js stay off the list, as before (D13; O23 is still open). O21 was resolved earlier. The globe (`heroSkills.ts`) is unchanged.

## Acceptance
- At 1440×900, the “Selected work” heading starts within 150 px of the fold (owner, 2026-11-25; was: the first card within 100 px, which the full-height hero rules out); record the number in `BASELINE.md`.
- Mobile home page height at 390 px reduced by at least a third compared with the baseline.
- `/about` prerendered with real HTML, indexed, in the sitemap; all old anchors resolve or redirect.
- All checks pass, CLS 0, axe clean.

**Result (2026-11-25, `83728ee`, BASELINE § 4, § 5):**
- **Fold: met.** The “Selected work” heading is 48 px below the fold at 1440×900 (the first card is 194 px below).
- **Height: met.** Home at 390 is 10,101 px, −34.9% from 15,523 (a third shorter means ≤ 10,349).
- **`/about`: met.** Prerendered with real HTML, indexable, canonical, in the sitemap, AboutPage JSON-LD. Old anchors: `/#work`, `/#story` and `/#contact` resolve. `/#certificates` is not forwarded (owner, 2026-11-25: skipped).
- **Checks: pass.** typecheck, 10 tests, `npm run check` 227/227 (axe clean at 1440, 375 and reduced motion on every page), `check:browsers` 54/54 (Chrome and Edge), `check:prod` and `check:release` pass.
- **CLS: 0** in 44 of 45 loads, 0.0001 in one. A known minor item stays as is (owner): the hero text reflow at 360, CLS about 0.001 in roughly 1 run in 4 under Lighthouse. It didn't show in this session's 9 loads at 360.
- **TBT: about 230 ms** mobile median (BASELINE § 10, from 511), from the shorter page. T-046 was reverted.
- **Still owed by the owner:** PSI on the live site after the deploy (§ 1).
