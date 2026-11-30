# Home v2 hero — build spec (A3 "Skills globe")

_Approved by the owner on 2026-11-13. Source of truth for the look and behaviour: the three mock files in `reference/design/` (`home-v2-hero-laptop.dc.html`, `home-v2-hero-tablet.dc.html`, `home-v2-hero-phone.dc.html`). They are prototypes: port the behaviour, not the code._

_Owner refinements (2026-11-13, build session), folded into the sections below: concrete breakpoints (§4); flag + non-production gating, the QA build prerenders v2 as noindex (§1, §9); no GSAP on Home v2 — entrance in the globe's own rAF loop, underline a CSS transition (§6, overrides the original §6 GSAP line); arrow keys turn the sphere while focus is inside it, without trapping focus (§6, §8); the switcher uses full page loads (§1, §10); the v2 h1 is plain visible text with no separate accessible-name label (§3); `touch-action: pan-y` on the globe (§5, §6); a yielded tag keeps the back **style** but stays focusable and hoverable, as in the mock (§5, §8)._

## 1. Scope

- A second home page, **Home v2**, with a new hero. Only the hero differs; Story, Work, Certificates, Notes and Contact are reused as they are.
- The current hero (Home v1, `/`) is not changed and stays the live home page.
- **Local only.** The `/home-v2` route and the "Home v1 / Home v2" nav switcher exist only when `VITE_HOME_VARIANTS=1` (set in the git-ignored `.env.local`) **and** the build is not a production build. So they are present in `npm run dev` and in `npm run build:qa` (where `/home-v2` is prerendered but `noindex` and never in the sitemap or RSS), and entirely absent from `npm run build` — no `/home-v2` page, no switcher markup, no v2 code in the client bundle. The QA presence is what lets step 8 run Lighthouse and the no-JS checks against a real build.
- The switcher navigates with **full page loads** (plain `<a href>`, not client-side routing), so each variant starts cold, as a real first visit would.
- Branch `feat/hero-variants`, tag `hero-v1` on `main` before the first commit. Nothing is merged until the owner picks a winner.

## 2. Decision to record (next free IDs: D43, O20, O21, T-037 onward)

**D43 — Home v2 hero = A3 "Skills globe".** Two-column hero: headline left, a rotating sphere of the owner's skills right. The sphere is real HTML (focusable tags positioned with CSS transforms from a rotation matrix), not WebGL, so tags stay accessible, measurable and available without WebGL. Dev-only route until a winner is chosen. Alternatives considered on the design canvas: Reflow (abstract page blocks), Editorial Orbit, Masthead, Layered type.

**O20 — Story on Home v2.** `home.tsx` wraps Hero and Story in one `data-stage` with `CanvasSlot`; the paper sheet travels from the hero into Story. Home v2 has no sheet. Recommended for the first pass: render Story without `CanvasSlot` and do not boot the 3D scene on `/home-v2`. Owner to confirm after seeing it.

**O21 — Skill descriptions.** Next.js, Sass, Express.js and Webpack have no one-line description. They stay without one until the owner supplies it.

## 3. Content (no invented facts)

- Headline: "Front-end development, done properly." On Home v2 this is **plain visible text** — no rotating word and no separate `sr-only` accessible-name label (unlike Home v1, which keeps `hero.headline.label` behind the rotating word). The lime underline under "Front-end" is decorative.
- Sub-headline: "3.5+ years building fast, well-made websites across front-end, WordPress and Shopify." "front-end" must not break across lines.
- Buttons: "Explore Projects" (filled primary, `#work`) and "Let's Work Together →" (text link, `#contact`).
- Availability pill: "Open to remote roles and freelance projects" (tablet and phone: "Open to remote & freelance").
- Bottom strip: "Lahore, Pakistan · UTC+5" and "Scroll ↓".
- Header on v2: serif name only, no SMH mark.

### Skills (26), category and tier

| Tier | Skills |
|---|---|
| 1 (largest, filled, hard shadow) | WordPress, Shopify, Next.js, React, Elementor, HTML |
| 2 (medium, filled) | CSS, Sass, JavaScript, TypeScript, PHP, ACF |
| 3 (smallest) | Supabase, PostgreSQL, Data migrations, Node.js, Express.js, Image optimisation, Technical SEO, Google Search Console, UI/UX design, Photoshop, Illustrator, Git, Webpack, Python |

Categories and fills (fill = category only, never importance): Front-end `lime`; WordPress `cyan`; Shopify `amber`; Back-end `paper-shade` (Supabase, PostgreSQL, Data migrations, Node.js, Express.js); Tools & care `paper-raised` (the rest of tier 3). Text is always `ink`.

### One-line descriptions (shown in the caption on hover or focus)

WordPress: Custom themes and redesigns · Shopify: Full store builds and custom sections · React: Admin panels and dashboards · Elementor: Static pages on Sterlington Law · HTML: Semantic, responsive pages · CSS: Responsive layouts · JavaScript: Interactive front-ends and Shopify sections · TypeScript: Typed React interfaces · PHP: Custom WordPress themes · ACF: Content the client's team can edit · Supabase: Back-end of the ZCS work-order portal · PostgreSQL: Row-level security per region · Data migrations: One head office to multi-region · Node.js: Dropshipping order dashboard · Image optimisation: WebP and lazy loading · Technical SEO: Search visibility for client sites · Google Search Console: Monitoring an image-heavy site · UI/UX design: Planned and designed the ZCS portal · Photoshop: Graphic design since 2020 · Illustrator: Graphic design since 2020 · Git: Daily use · Python: Scripting and automation.

No description (O21): Next.js, Sass, Express.js, Webpack. `[VERIFY: owner to confirm every line above before publishing]`.

Put this data in a new plain-data file, `app/content/heroSkills.ts`. Do not change `skills.ts`.

## 4. Layout

Three breakpoints (owner, 2026-11-13). Note these are **not** the existing `lg` (1024px) cut: the laptop layout starts at **1280px**, because two columns can't hold the full headline beside a ~470px globe at 1024.

| | Laptop (≥ 1280px) | Tablet (~900–1279px) | Phone (< ~900px) |
|---|---|---|---|
| Columns | 2 equal, 48px gap | 2 cols (text + fixed globe column) | 1 (stacked) |
| Sphere diameter | scales with width: 460px at 1366 | about 356px at 1024 | about 236px |
| Tags shown | 26 | Tier 1 and 2 (12) | Tier 1 and 2 (12) |
| Tag text | 18 / 15.5 / 13.5px | 15.5 / 13px | 15.5 / 13px |
| Caption | "26 skills · drag to spin" | "12 of 26 skills · drag to spin" | same as tablet |
| Legend | 5 entries | 3 entries | 3 entries |

The mock widths map to these tiers: `home-v2-hero-laptop` (1366) → laptop; `home-v2-hero-tablet` (1024) → tablet; `home-v2-hero-phone` (360) → phone. The exact cut-offs (~900, 1280) become part of step 5's screenshot review; adjust by a little if a layout breaks between mock widths.

- Order on phone: nav, legend and pill, headline, sub-headline, buttons (stacked, full width, no wrapping), globe, bottom strip.
- The hero fills one screen on laptop and tablet (`min-h-hero`). On phone it may be taller than one screen.
- Legend and pill share one row above the two columns on laptop and tablet.
- Clearance: at least 24px between any tag (with its shadow) and the pill row above and the caption below. Caption at least 32px above the bottom strip's divider on laptop.
- The sphere may extend toward the right margin but never over the headline or buttons.
- Bottom strip divider: `ink` at low opacity. Faint dot grid behind the globe column only.
- All small mono text is 12px. Caption colour is the existing `caption` token.
- New sizes and the dot grid must be tokens in `app/app.css` (`@theme`), not arbitrary values.

## 5. Globe

**Form.** Flat and print-like: no gradient, glow, glass or blur. A wireframe of 5 parallels (every 30°) and 6 meridians (3 great circles, every 60°) in `ink` at about 11% opacity, turning with the tags, plus one stronger silhouette circle. Draw it in SVG or 2D canvas. No centre mark, orbit rings or connecting lines.

**Placement.** Start from a Fibonacci sphere. Each category occupies one region. Then relax so tier 1 and 2 tags are at least 44° from each other, mixed pairs 36°, tier 3 pairs 29° (12-tag layouts: 60°). The mock files contain the resulting coordinates (`PTS`); reuse them.

**Depth bands** (z from −1 back to +1 front, orthographic):

| Band | z | Style |
|---|---|---|
| Front | > 0.4 | full opacity, 6px hard `ink` offset shadow |
| Middle | −0.1 to 0.4 | 70% opacity, 2px shadow |
| Back | −0.45 to −0.1 | 30% opacity, no shadow, not focusable |
| Hidden | < −0.45 (rearmost 27.5%) | not rendered to assistive tech, not focusable |

"Not focusable" here applies to tags whose **z** puts them in the Back or Hidden band. A front/middle tag demoted to back *style* by the yield rule below is a different case — see the yield rule.

Tier 1 and 2 tags scale 0.84–1.0 with depth, tier 3 0.96–1.0, so no visible text is under 10px.

**Yield rule.** Among front and middle tags, walk from nearest to farthest. If a tag's box intersects a nearer tag already kept, it takes the back **style** (30% opacity, no shadow) until they no longer intersect — but, following the mock, it **stays focusable and hoverable** and keeps its place in the tab order (overrides the original §8 wording "back and hidden ones are not"; only genuine Back/Hidden-z tags leave the tab order). Demoting a yielded tag out of the tab order as it drifts in and out of a collision would make focus order flicker. A hovered or focused tag never yields. **Boxes must be measured from the DOM** (`offsetWidth`/`offsetHeight` × current scale, plus the shadow offset on the right and bottom). Re-measure after fonts load and on resize. Never estimate from character counts.

**Touch.** The globe uses `touch-action: pan-y` (not `none` as in the mock), so a vertical swipe still scrolls the page; only a deliberate horizontal drag spins the sphere.

## 6. Motion and interaction

- **Entrance (once):** tags start scattered inside the globe column, never over the headline or buttons, and settle over about 1.2s with a 35ms stagger (ease-out). Then the lime underline draws under "Front-end" once (600ms).
- **Idle:** one turn about every 75s.
- **Drag:** spins with inertia and damping. Idle resumes 2s after release. On touch, vertical page scroll must still work outside a deliberate horizontal drag (`touch-action: pan-y`, §5).
- **Pointer without drag (laptop and tablet only):** a slight tilt, eased.
- **Tag hover or focus:** rotation pauses; the tag scales about 10% and comes forward; its category stays at full opacity, the rest dim to 30% and lose their shadow; the caption shows the skill's description (no name prefix) in place of the count. Skills without a description leave the caption on the count.
- **Legend hover or focus:** the sphere turns to bring that category's region to the front and dims the rest.
- **Phone:** tap a tag for its description; no pointer tilt.
- **Caption:** "· drag to spin" fades out after the first interaction.
- **Pill:** the lime dot pulses.
- **Keyboard (new, 2026-11-13):** while focus is inside the globe, the arrow keys turn the sphere (←→ yaw, ↑↓ pitch). This must **not** trap focus — Tab still moves to the next focusable element, and the arrow handler only acts while a globe control holds focus. It gives a keyboard user a way to bring rear skills forward, especially with motion off, where idle rotation is absent.
- Hover transitions 180–250ms.
- **No GSAP on Home v2** (overrides the original GSAP line here; consistent with D28, which keeps GSAP off the home page and reserves it for scroll-scrubbed work). The entrance runs inside the globe's own single `requestAnimationFrame` loop — the same loop that does the per-frame rotation and pauses when the hero is off screen or the tab is hidden. The "Front-end" underline is a plain CSS transition (width 0 → 100%), not a GSAP tween.

## 7. Motion off and reduced motion

Use the existing `MotionProvider` (`reduced`, `ready`). When reduced:

- No entrance, no idle turn, no pointer tilt, no pulse, underline already drawn.
- A static, well-composed sphere (front-end region forward).
- Hover and focus still show the description and the category dimming, applied instantly with no transition.
- Drag still rotates, with no inertia. Legend hover jumps straight to the category.
- The Motion button's off state is transparent with an `ink` border.

## 8. Accessibility

- The skills are a real list (`<ul>`), each tag a `<button>`. Tags in the Front and Middle **z-bands** are in the tab order; tags whose z puts them in the Back or Hidden band are not. A front/middle tag demoted to back style by the yield rule (§5) **stays** in the tab order. Visible focus ring (existing focus tokens). Focus triggers the hover state.
- Arrow keys turn the sphere while focus is inside the globe, without trapping focus (§6). Tab always leaves the globe.
- The caption is a polite live region.
- Decorative wireframe and dots are `aria-hidden`.
- Every tag colour has a legend entry. Contrast: text is `ink` on all fills.
- Before JS runs (prerender), the list is readable as plain text: render a static sphere or a wrapped list, with no layout shift when the script takes over.

## 9. Performance

- No WebGL and no new runtime dependency for the globe. Do not boot the 3D scene on `/home-v2` (O20).
- Write transforms and opacity only; no layout reads inside the frame loop except the cached measurements.
- Budget: same Lighthouse targets as Home v1 (LCP, CLS 0, TBT). The h1 is the LCP element.

## 10. Build steps (one reviewed commit each, D17)

1. Docs: add D43, O20, O21 and the tasks to `docs/project-memory/`; commit this spec and the three mock files.
2. Dev-only plumbing: `VITE_HOME_VARIANTS` flag gated with non-production mode (§1), `/home-v2` route registered only then (prerendered `noindex`, out of the sitemap/RSS in QA), Home v1 / Home v2 switcher (full page loads) in `SiteNav` and `MobileMenu` behind the same flag. Prove with `npm run build` that the production client bundle contains no `/home-v2` page and no switcher markup, and with `npm run build:qa` that both are present.
3. Tokens for the new sizes, the dot grid and the low-opacity divider in `app/app.css`.
4. `app/content/heroSkills.ts` (data only) and a pure, unit-testable `app/lib/globe.ts` (rotation matrix, projection, bands, yield rule).
5. Static hero: `app/sections/HeroV2.tsx` with the full layout at all three sizes and a static sphere. Review with screenshots at 360, 768, 1024, 1366 and 1440.
6. Interaction: drag, inertia, tilt, hover, focus, legend steering, caption, measured-box yield rule.
7. Entrance, underline, pulse; Motion off and reduced-motion paths.
8. QA: keyboard pass, real-phone test, Lighthouse, production-build check, record a short clip for review.

## 11. Acceptance checks

- No two full-style tags intersect at any rotation (measured boxes, including shadow).
- No visible text under 10px.
- Globe and headline read as equal halves on laptop.
- Motion off and reduced-motion give a clean static sphere, with hover and focus still working.
- Nothing in the hero uses blur, glow, glass or a gradient fill.
- `npm run build` output has no `/home-v2` page, no switcher markup and no v2 code in the client bundle.
- Home v1 is byte-for-byte unchanged in behaviour.

## 12. Known trade-offs from the mock

- With 26 tags on a 460px sphere, one or two rim tags yield on most rotations (about 1.6 on average in simulation). If that reads as flicker, reduce or shrink tier 3.
- Phone at 236px with 12 tags: a tag yields in about half of rotations.
- A rotating sphere of skill names is a familiar pattern; the print-like treatment and the yield rule are what make this one distinctive.
