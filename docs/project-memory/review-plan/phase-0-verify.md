# Phase 0: Verify and register (about half a day)

**Branch:** `chore/review-baseline` · **Goal:** confirm the review's claims against the real site before changing anything, and put the plan into project memory.

Several of the review's claims come from one test run, and some don't match what we know. Stage 7 measured PSI mobile at 94–96, and `package.json` has no DM Sans. This phase turns claims into facts.

## Tasks

### T-048a: Register the plan (docs only, first commit)
- Check that T-048 to T-079 and D46 to D52 are free. If not, renumber in every `review-plan/*.md`.
- Add T-048 to T-079 to `TASKS.md` with status, priority, dependencies and acceptance criteria, copied from the phase files. Add a "Review plan" row to the roadmap.
- Add D46 to D52 to `DECISIONS.md` (wording in `README.md`), mark O13 resolved by D52, and add the O12 note plus O22 and O23.
- Link `review-plan/README.md` from `docs/project-memory/README.md`.

### T-048b: Baseline measurements → `review-plan/BASELINE.md`
Each check records the number and the command or tool used:

1. **PSI on the live site** (owner runs, or the agent if it has network access): `/` and `/work/zarrar-cooling-services/` (or the real slug), mobile and desktop. LCP, TBT, CLS, server response time.
2. **Fonts:** list every font file the production build requests on `/` (`npm run build`, then serve and check the network log). The review said 4 families including DM Sans. Confirm or refute it.
3. **Globe overlap:** in a QA build, run `window.__globeCheck()` at 1280×800, 1440×900 and 1920×1080, and leave the globe spinning for 30 s at each. CLAUDE.md says it must report 0 px. Take a screenshot of any overlap. Record whether the overlap is real (the check fails), or the yield rule works but tags behind don't look far enough back (a style problem).
4. **Section heights** at 390 px wide: Hero, Story, each Story spread, Work, Certificates, Latest notes, Contact, full page.
5. **First Work card position** at 1440×900: its distance from the top of the page and from the bottom of the first screen.
6. **Small text and targets:** every visible text element under 12 px (computed `font-size`) and every interactive element under 24×24 px, with its selector and page. A short script in `tools/checks/` is fine; the review counted about 100 small text items and 17 px Index rows.
7. **Repeated heading text:** `document.body.innerText` on `/` and the prerendered HTML. Confirm whether headings read "TheTheThe" (the `PrintHeading` copies).
8. **Certificate images:** list `img` elements without useful `alt` on `/`.
9. **Screenshots:** full home page at 390, 768 and 1440 into `docs/project-memory/review-plan/baseline/` (git-ignored if large; ask the owner).

### T-048c: Triage
At the end of `BASELINE.md`, add one line per review claim: **confirmed**, **refuted** or **partly**, plus what Phase 1 should do about it. Drop or rescope Phase 1 tasks that the baseline refutes, and edit `phase-1-quick-fixes.md` to match.

## Done when
- `TASKS.md` and `DECISIONS.md` carry the plan; the owner approved the IDs.
- `BASELINE.md` exists with every measurement above and the triage list.
- Nothing in `app/` changed.
