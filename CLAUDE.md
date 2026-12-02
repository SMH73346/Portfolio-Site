# Folio portfolio — project rules

Design source of truth: `reference/design/FOLIO.dc.html` ("FOLIO — Riso Editorial"), as adjusted by D24 (no publication labels) and D44 in `docs/project-memory/DECISIONS.md`. The home hero is the A3 Skills globe (D43, D44; spec `docs/project-memory/HERO_V2_SPEC.md`).

**Read first:** `docs/project-memory/HANDOFF.md`, `TASKS.md` and `DECISIONS.md`. After work, update them and add a `SESSION_LOG.md` entry.

Stack: React Router v8 framework mode (static prerender, `ssr: false`), Vite, TypeScript strict, Tailwind v4, shadcn/ui (Radix). One WebGL moment (D56: the case-study covers, plain three.js), no GSAP (removed 2026-11-22, C-012).

## Stage gates

1. **Setup** (done)
2. **Technical test**: Folio hero + one scroll transition, tested on real mobile devices (done, `SPIKE-SIGNOFF.md`)
3. **Core build** (done 2026-10-23)
4. **Case studies & polish** (in progress: the pre-launch build)
5. **Test & publish**

## Content

- Never invent experience, clients, metrics, dates or testimonials. Write `[VERIFY: …]` instead and leave it for the owner.
- Never put the owner's work email on the site. Contact email lives in `app/content/site.ts` and is a placeholder until a personal address is supplied.
- All real content is HTML. Never bake text into 3D, canvas or images.
- `app/content/*` is plain data (no React, no browser APIs). `projects.ts` also drives the prerender list.
- No publication labels (D24): no issue numbers, page or folio numbers, spread numbering, "Feature A/B/C" or colophon. The site's name appears through `<Wordmark />` only (O8; D44: the serif name alone, the SMH mark alone below sm; D45: header, phone menu and footer all use this one form, and the folded-mark lockup is gone).

## Styling

- Tailwind + tokens only. Tokens live in `app/app.css` (OKLCH) and are exposed with `@theme` / `@theme inline`.
- No hard-coded colours, radii or arbitrary values (`foo-[…]`) outside `app/app.css`. Add a token instead.
- Tailwind's default palette is removed (`--color-*: initial`). Only Folio colours exist.
- Lime / cyan / amber are **fills only**, with ink text. Use the `swatch-lime|cyan|amber` utilities. Never use `text-accent` or put these colours as text on paper. One exception (D29): misregistration layers may use them as text colour only when decorative (the `ink-copies` utility: generated content with empty alt text, so it is neither read nor part of the page text; T-050), offset ≤ 2px and fully transparent once settled; never for resting text.
- `caption` text only on `paper` or `paper-raised` (it fails AA on `paper-shade` and `rule`).
- `rule` is for decorative hairlines only (1.33:1). UI component borders use `border-input` (ink).
- Corners are square (`--radius: 0`). Pills (`rounded-pill`) only for chips/toggles, as in the design.
- shadcn components are extended with cva variants. Don't fork new one-off components for styling. Import `cn` from `~/lib/utils` (it knows the custom theme keys; register new `text-*`/spacing/radius tokens there too).
- Focus: every interactive element shows `focus-visible:focus-ring` (2px ink, 3px offset).

## Motion

- Entrances and state changes ease-out; exits (elements leaving) may ease-in; ease "none" only for scroll-scrubbed timelines.
- Motion uses CSS transitions keyed off data attributes (D28), or one rAF loop for continuous motion (the hero globe). GSAP was removed as unused (2026-11-22, C-012); if scroll-scrubbed work ever needs it, re-add it lazy-loaded, with `useGSAP` / `gsap.context` cleanup.
- Respect `useMotion().reduced`. With reduced motion, show the end state with no movement.
- No scroll-jacking: native scroll always. No smooth-scroll library (O5: Lenis dropped 2026-10-23).

## 3D: one moment (D56; before that, none: D44)

- The site had no WebGL from 2026-11-22 (D44): the paper sheet, `app/three/` and the three / R3F / drei packages were removed (recoverable from the `hero-v1` tag, where this file's old 3D rules also live). D56 (2026-12-02) allows **exactly one** WebGL moment: the case-study covers on the home page and /work (`app/three/cover3d.ts`, loaded by `useCover3d` in `app/components/folio/`). Nothing else adds WebGL.
- That moment follows D4 / D21 / D23 (plain three.js, not R3F: one imperative effect): 3D code ≤ 250 kB gzip, lazy-loaded after idle and never on the LCP path, paused offscreen and with the tab hidden, nothing rendering once it's over. With no WebGL, reduced motion or JS off, the page shows its HTML version, complete. All real content stays HTML.
- The home hero is HTML: the skills globe (`app/sections/HeroV2.tsx`, maths in `app/lib/globe.ts`, data in `app/content/heroSkills.ts`). One rAF loop writes transforms only — tags and rings move by `transform` in container-query units of the globe box, never `left`/`top` (CLS 0). The loop starts at idle after hydration and pauses offscreen, with the tab hidden and with motion off. No GSAP (D28).
- The prerender carries one static globe per layout and CSS shows one; the CSS thresholds (`v2-two` 900px, `v2-lap` 1280px in `app/app.css`) must match `modeFromWidth()` in `HeroV2.tsx`.
- Depth fades a tag's fill, border and shadow only; its text stays ≥ 4.5:1 (ink, or `--color-globe-tag-dim` when dimmed). The middle band's fill is solid (`--color-globe-mid-*`, paper-mixed, T-051), so a label behind never shows through; tags fly in in the back style and fade to full once landed. Overlaps are resolved by the measured-box yield rule; `window.__globeCheck()` (QA builds) must report 0px. The prerendered static globe can't measure, so it reads the stored yield list `app/content/heroStaticYield.json`: re-run `npm run globe:yield` (then build) when tags, sizes or fonts change; `tools/checks/globe.mjs` fails when it's out of date.
- The site must be fully usable with no WebGL, with reduced motion and with JS disabled (the 3D moment included, D56).

## Accessibility

- Target WCAG 2.2 AA. Check contrast for every new text/background pair and add it to the README table.
- Real headings in order, landmarks, skip link first in tab order, visible focus, target size ≥ 24px.

## Folders

- `reference/` holds v1 prototype files for porting. It is excluded from TS and the build. Never import from it.
- `app/components/ui/` holds shadcn-generated components only (restyled to tokens).
- Head tags come from `seo()` in `app/lib/seo.ts` (every indexable route); new routes go in the `routes` list in `react-router.config.ts` so they're prerendered and in the sitemap.
- `public/images/` and `app/content/images.ts` are generated by `npm run images` from the private originals listed in `tools/images/sources.mjs` (an allowlist). Never edit them by hand; show images with `<Picture>` (`app/components/folio/Picture.tsx`), and keep a placeholder when `hasImage()` is false.

## Commands

`npm run dev` · `npm run typecheck` · `npm run build` · `npm run preview` (serves `build/client` on :4173) · `npm run build:qa` (production build plus the QA hooks, e.g. `window.__globeCheck`) · `npm run check` (static, headers, fallback, globe, 3D covers, certificate, notes, motion and accessibility checks on the QA build; see `tools/checks/README.md`) · `npm run check:prod` (after `npm run build`: no QA hooks in the production build) · `npm run check:release` (launch gate: fails while any [VERIFY] / placeholder is in the build) · `npm run publish:public -- "message"` (snapshot to the public repo, D54; the owner pushes) · `npm run images` · `npm run icons` · `npm run og` (share image) · `npm run globe:yield` (after `build:qa`: the static globe's yield list)
