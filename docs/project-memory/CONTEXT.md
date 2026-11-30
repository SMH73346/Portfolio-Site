# Project context

_Last updated: 2026-10-17_

## What this is

The personal portfolio of **Syed Muhammad Hussain**, a web developer working across Front-End, WordPress and Shopify. It is a 3D, immersive, scroll-driven site built with React Router (framework mode, static prerender), Tailwind v4, shadcn/ui, React Three Fiber and GSAP.

The site itself is meant to prove front-end and creative-development ability. It must not be a standard developer template with a few animations, and the spectacle must never get in the way of understanding the work.

Concept: **FOLIO — Riso Editorial** — the portfolio as a living print publication (see [DESIGN.md](DESIGN.md)).

## Audiences and goals

| Audience | What they need within seconds | Success looks like |
|---|---|---|
| Remote-job recruiters / hiring managers | Role, experience, stack, proof of quality, how to contact | Interview requests |
| Freelance clients | What he builds (WordPress, Shopify, React), examples, how to start a project | Project enquiries |

Ambition: Awwwards-level quality. Recognition **cannot be guaranteed**; the site must succeed as a portfolio first.

## Positioning (working copy)

- Hero headline: "Websites built *properly* — on WordPress, Shopify and beyond." (from the v2 design; alternative headline H0: "Turning ideas into high-quality web experiences.")
- Experience line: "3.5+ years of professional web development · building for the web since 2021" ([D1](DECISIONS.md#decided))
- Disciplines: Front-End (lime), WordPress (cyan), Shopify (amber)
- Final job-title wording: `[VERIFY: final wording]`

## Scope

**v1 ([D7](DECISIONS.md#decided))**
- One hero scene (the Folio paper sheet), persistent across the home page
- Home page in four acts: 01 Hero → 02 Story (About, Services, Skills, Experience, How I work) → 03 Selected work (3 featured + index with category filters) → 04 Contact (headline, email, socials, form)
- Three case-study pages (`/work/:slug`) — candidates: Zarrar Cooling Services, Aerosoft Studio, Sterlington Law `[VERIFY: permissions — see private notes]`
- Contact form with a real delivery endpoint `[VERIFY: provider]`
- Non-negotiable in v1: mobile experience, reduced-motion mode, no-WebGL fallback, prerendered SEO, Lighthouse checks

- Certificates: a compact, verifiable list inside the Story act ([D19](DECISIONS.md#decided)) `[VERIFY: certificate list]`

**v1.1 (deferred)** — blog ("Notes", [D20](DECISIONS.md#decided)), more case studies, custom cursor, sound, MaintenX (only when demo-ready), extra shaders, shared-element transition if it doesn't make v1 ([D6](DECISIONS.md#decided)).

**Out of scope** — testimonials (until genuine ones exist), invented metrics, CMS.

## Functional requirements

| ID | Requirement |
|---|---|
| FR-1 | Home page with the four acts above; nav links Work / Story / Contact jump to sections with native scroll |
| FR-2 | Hero: oversized HTML headline (the LCP element), discipline chips, intro line, CTAs "Explore Projects" and "Let's Work Together", one 3D object |
| FR-3 | Story: about, services, skills, experience timeline (career chart — see [O1](DECISIONS.md#open-decisions)), how I work |
| FR-4 | Selected work: featured case studies + compact index (name, category, one-line role, link) with filter chips All / WordPress / Shopify / Front-End / Demo |
| FR-5 | Case study template: Overview · Challenge · My role · Solution · Stack (actually used) · Visuals · Results (verified only) · Links · previous/next |
| FR-6 | Contact ("Let's build something *properly*."): email (placeholder until a personal domain exists — [D10](DECISIONS.md#decided)), LinkedIn, GitHub, reply line "I'll get back to you soon.", accessible form: name, email, message (as in the v2 design). The v1 prototype's topic toggle (remote role / freelance project / something else) is optional — `[ASSUMPTION]` not in v2 |
| FR-7 | Motion toggle in the nav; defaults from `prefers-reduced-motion`; persisted |
| FR-8 | Headless WordPress + React shown only as "Technical Demo — Local Development" |
| FR-9 | Custom 404, favicon, sitemap, robots.txt, OG image, unique title/description/canonical per route |
| FR-10 | **Certificates** (v1): compact list — title, issuer (e.g. Coursera, freeCodeCamp), year, verify link (opens the issuer's credential page). Only certificates the owner actually holds; no logos wall; optional filter by discipline. Lives in the Story act ([D19](DECISIONS.md#decided)) |
| FR-11 | **Blog / "Notes"** (v1.1): index at `/notes`, posts at `/notes/:slug`, Markdown/MDX content in the repo, prerendered, RSS feed, reading-optimised layout like case studies. Route not published until at least 3 real posts exist ([D20](DECISIONS.md#decided)) |

## Non-functional requirements

**Performance** (mid-range phone, production build)
- LCP < 2.5 s, CLS < 0.1, INP < 200 ms; Lighthouse mobile Performance ≥ 90 (spike target)
- 3D loads in its own lazy chunk, after the page is interactive; page fully usable before WebGL starts
- Lazy 3D chunk budget ≤ 250 kB gzip (currently ~234–239 kB with only a placeholder — see [TASKS.md](TASKS.md#known-issues-and-risks))
- ~60 fps desktop; stable on mid-range phones (simplified scene on mobile)
- DPR capped `[1, 1.5]`; pause rendering when offscreen, tab hidden or motion off; dispose all GPU resources

**Accessibility** — WCAG 2.2 AA
- All real content in semantic HTML (one `h1` per page, ordered headings, landmarks, skip link first)
- Contrast validated for every token pair (table in root [README](../../README.md#contrast-wcag-22-aa))
- Visible focus everywhere; keyboard-only usable; Radix behaviour never broken; targets ≥ 24 px
- Reduced motion: no smooth scroll, no scrubbed 3D motion
- No scroll-jacking: native scroll, keyboard scrolling and anchor links always work
- Canvas is decorative (`aria-hidden`)

**Fallbacks** — fully usable with no WebGL, with reduced motion, and with JavaScript disabled (content readable, links work).

**SEO** — every route prerendered to static HTML containing the real content.

**Honesty** (non-negotiable)
- Never invent experience, contributions, metrics, testimonials, clients or dates — use `[VERIFY: …]`
- Team/client projects describe only the owner's own contribution
- Skills listed only once actually used (GSAP/Three.js/R3F count once this site ships; GLSL is not a skill yet — [D13](DECISIONS.md#decided))
- Reference sites are inspiration only; never copy designs, assets, shaders or copy

## v1 acceptance criteria

- [ ] All FR-1…FR-9 implemented with real, owner-confirmed content (no `[VERIFY]` chips left in production)
- [ ] Performance targets met on a real mid-range phone and in Lighthouse (median of 3 runs)
- [ ] Reduced-motion, no-WebGL and no-JS checks pass
- [ ] Keyboard-only and screen-reader smoke test pass; contrast table complete
- [ ] Prerendered HTML verified for every route; 404 returns a 404 status on the host
- [ ] Contact form delivers to the owner
- [ ] Permissions confirmed for every client project shown

## Current state (verified 2026-10-16)

| Fact | Evidence |
|---|---|
| Concept FOLIO selected | [D14](DECISIONS.md#decided) |
| Project set up: RR8 framework mode + prerender, Tailwind v4 tokens, shadcn, R3F, GSAP | commit `149b133` (2026-10-15) |
| v1 reference files + v2 design copied into `reference/` | commit `9870bdd` (2026-10-16) |
| Prerendered HTML contains real `<h1>` for `/` and all 3 case studies; canvas mounts once across route changes | Setup report, 2026-10-15 |
| Sections (`app/sections/*`) are stubs; scene is a placeholder plane | `app/three/Scene.tsx` |
| Spike Step 0 done: `--destructive` error token, Node ≥ 22.22 pinned (`engines`, `.nvmrc`) | commit `2b4a4c2` (2026-10-16) |
| Spike done on `spike/folio-hero` (hero, WebGL sheet, hero → Story transition, intent-gated 3D, Lenis flag); lab targets met (Perf 96, LCP 2.26 s, CLS 0, TBT 83 ms, 3D chunk 246.5 kB gzip, memory flat); not yet phone-tested or measured on a real host | `SPIKE-REPORT.md`, commits up to `ec21588` |
| Not deployed anywhere yet | no host configured |

## Background and sources

- Owner's brief and rules: `Context.docx` and `developer_portfolio_planning_guide_v2.docx` (outside this repo, in the owner's Claude project and `C:\Users\Muhammad\Portfolio\`)
- Design: [`reference/design/FOLIO.dc.html`](../../reference/design/FOLIO.dc.html)
- Earlier prototype (five concepts, v1 content, not the production base): `C:\Users\Muhammad\Portfolio\Portfolio-app\` — selected files in [`reference/`](../../reference/)
- Career and project details: `private/career-journey.md` (git-ignored)
