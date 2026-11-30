# Project memory — Folio portfolio

_Last updated: 2026-11-24_

This folder is the project's working memory: the single source of truth for **why** things are the way they are, **what** has been done, and **what happens next**. Code facts (tokens, versions, commands) stay in the repo-root [`README.md`](../../README.md) and [`CLAUDE.md`](../../CLAUDE.md); this folder links to them instead of repeating them.

## For any AI agent or developer: read before you change anything

1. [HANDOFF.md](HANDOFF.md) — current state, active task, blockers, exact next step
2. [CONTEXT.md](CONTEXT.md) — what the project is, who it's for, requirements, scope
3. [DECISIONS.md](DECISIONS.md) — decisions you must respect (D-numbers) and open questions
4. [TASKS.md](TASKS.md) — roadmap, task list, known issues and risks
5. Then the files relevant to your task: [DESIGN.md](DESIGN.md) (visual and motion rules), [SETUP.md](SETUP.md) (architecture, commands, testing, deploy)
6. Then inspect the actual source files before editing. If the docs and the code disagree, the code is the fact — fix the doc (and say so in the session log).

**After meaningful work**, update in this order: TASKS.md (status + next action) → DECISIONS.md (if anything was decided) → HANDOFF.md → add a SESSION_LOG.md entry. Keep each update short.

## Files

| File | Purpose |
|---|---|
| [README.md](README.md) | This guide and the maintenance rules |
| [HANDOFF.md](HANDOFF.md) | One-page "resume here" note for the next agent |
| [CONTEXT.md](CONTEXT.md) | Purpose, audiences, goals, scope, functional and non-functional requirements, acceptance criteria, current state |
| [DECISIONS.md](DECISIONS.md) | Decision record D1… with rationale, plus open decisions |
| [TASKS.md](TASKS.md) | Stage roadmap, task table (IDs, status, priority, dependencies, acceptance), known issues, risks, tech debt |
| [DESIGN.md](DESIGN.md) | The FOLIO aesthetic rulebook, layout, 3D storyboard, motion language, accessibility rules |
| [SETUP.md](SETUP.md) | Architecture, data flow, commands, environment, testing and validation checklists, deploy/rollback, security, backup, workflow |
| [SESSION_LOG.md](SESSION_LOG.md) | Chronological log of work sessions and outcomes |
| [review-plan/README.md](review-plan/README.md) | Post-launch review plan (2026-11-23): six phases, their branches, tasks T-048…T-079 and decisions D46…D52 |
| `private/` | **Git-ignored.** Client permissions, employment notes, full career notes. Exists only on the owner's machine (and in the owner's Claude project). |

## Public vs private

The repository may become public. Anything about client permissions, the owner's employer, unconfirmed client relationships or personal career history lives in `private/` (ignored by [`.gitignore`](.gitignore) in this folder). Public docs refer to it as "see private notes" without repeating details.

Never write into any file here: credentials, API keys, tokens, passwords, personal email addresses or phone numbers. Use placeholders.

## Maintenance rules

- **Facts vs assumptions.** Mark anything unconfirmed `[VERIFY: …]`, anything assumed `[ASSUMPTION]`. Never record a task, test or deploy as done without evidence (a commit hash, command output or the owner's confirmation).
- **Stable IDs.** Decisions are `D<n>`, open decisions `O<n>`, tasks `T-<nnn>`, content tasks `C-<nnn>`. Never renumber; mark superseded items instead of deleting them.
- **One home per fact.** If something already lives in another file, link to it.
- **Dates** are absolute (YYYY-MM-DD, Asia/Karachi).
- **Master copy.** This folder is the master for decisions and tasks. The owner's Claude project keeps a mirror (`claude/decisions-log.md`); when they disagree, this folder wins and the mirror is updated.
- **Update the "Last updated" line** at the top of any file you change.
