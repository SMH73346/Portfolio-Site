# Review plan: post-launch improvements

_Created: 2026-11-23. Source: the external site review plus the owner's answers on 2026-11-23 (the "Portfolio review — action plan" doc in the Claude project)._

Six phases, done in order. Each phase file lists its tasks, the files involved, the acceptance criteria and where it needs the owner. The repo's usual rules still apply: `CLAUDE.md`, then `HANDOFF.md`, `TASKS.md` and `DECISIONS.md`.

| Phase | File | Branch | Needs the owner for |
|---|---|---|---|
| 0 | [phase-0-verify.md](phase-0-verify.md) | `chore/review-baseline` | PSI runs on the live site, approving the IDs |
| 1 | [phase-1-quick-fixes.md](phase-1-quick-fixes.md) | `fix/review-quick-fixes` | PSI on the live site (BASELINE § 1); T-052 moved to Phase 2 |
| 2 | [phase-2-restructure.md](phase-2-restructure.md) | `feat/home-restructure` | Approving the design on the canvas before any code; which skills are Core, 4 tag descriptions (O21) for T-052 |
| 3 | [phase-3-proof.md](phase-3-proof.md) | `content/proof` | Numbers, testimonials, headshot, screenshots |
| 4 | [phase-4-positioning.md](phase-4-positioning.md) | `feat/positioning` | Hero copy, working hours, booking link |
| 5 | [phase-5-polish.md](phase-5-polish.md) | one branch per item | Monogram design, the repo clean-up |

## Rules for every phase

- **Read first:** `CLAUDE.md`, `docs/project-memory/HANDOFF.md`, `TASKS.md`, `DECISIONS.md`, then this file and the phase file.
- **One task per commit**, in the order the phase file lists. The owner reviews every edit as a diff (Manual mode, D17).
- **Branch per phase** off an up-to-date `main`. Never merge or push without the owner's OK.
- **Content:** never invent numbers, quotes, clients, dates or audiences. Write `[VERIFY: …]` and leave it for the owner. Facts come from `docs/project-memory/private/career-journey.md`, the content files, or the owner.
- **Before asking for a merge,** run: `npm run typecheck`, `npm run test`, `npm run build:qa` then `npm run check`, and `npm run build` then `npm run check:prod`. Add `npm run check:browsers` when layout changes. Owner on Windows PowerShell 5: no `&&`, so run each command on its own line.
- **After each phase,** update `TASKS.md` (status), `DECISIONS.md` (if anything was decided), `HANDOFF.md`, and add a `SESSION_LOG.md` entry.
- If a phase file disagrees with the code, the code is the fact. Say so, fix the plan file, and carry on.

## IDs

The phase files propose task IDs **T-048 to T-079** and decisions **D46 to D52**. Phase 0 checks they're free and writes them into `TASKS.md` and `DECISIONS.md`. If any are taken, renumber in the plan files too.

## Kickoff prompt for Claude Code

Paste this, changing the phase number:

> Read CLAUDE.md, docs/project-memory/HANDOFF.md, TASKS.md, DECISIONS.md, then docs/project-memory/review-plan/README.md and phase-0-verify.md. Work on Phase 0 only. Create the branch named in the README. Start with a short plan of the steps and wait for my OK. Then do one task per commit, and stop after each task so I can review the diff. Use [VERIFY] for any fact you don't have. Don't merge or push.

## Decisions taken on 2026-11-23 (to record as D46+ in Phase 0)

| Proposed ID | Decision | Phase |
|---|---|---|
| D46 | **Audiences:** leads from four sources: agencies, small businesses, specific sectors and recruiters. The hero states the outcome; each audience gets its own path. | 4 |
| D47 | **Home order:** Hero → Selected Work → short About → Experience → Services → Latest notes → Contact, plus a new prerendered `/about` page for Skills, How I work and Certificates. Supersedes O9's order. | 2 |
| D48 | **Certificates** move to `/about`: Google IT Automation and PCAP in full, the 4 WordPress guided projects in a collapsed list. Supersedes D32's placement. | 2 |
| D49 | **About card:** heading at the top under the label, sticky heading column from lg; no bottom-aligned heading anywhere in Story. | 1 |
| D50 | **Skills sphere highlights projects:** hover or focus on a tag highlights the Work items that used that skill; tap on touch. | 5 |
| D51 | **Animated SMH monogram** that folds in once per session. Its placement needs a design pass, because D45 removed the mark beside the name. | 5 |
| D52 | **Repo stays private;** it goes public only after a secrets clean-up (whole history). Resolves O13. | 5 |

Already done or resolved, just note them: GSAP removal (C-012, 2026-11-22; covers O-H) and project permissions (owner answers 2026-10-25; covers O10 for the three case studies).

Update **O12** (custom domain): deferred by the owner on 2026-11-23, "later".

New open decisions to add:
- **O22:** show a "projects start at…" price on the site?
- **O23:** 3D: add one real 3D moment back, or reword the brief and skills to match a site with no WebGL? Decide before adding Three.js to profiles.
