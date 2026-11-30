# Footer redesign — build spec (Colophon)

_Approved by the owner 2026-11-22; **shipped 2026-11-22** (merge `86f543e`, D45, T-047). This file describes what shipped. Reference mocks: `reference/design/footer-colophon-desktop.dc.html` and `footer-colophon-mobile.dc.html` (Claude Design prototypes — the layout was ported, not the code; where they disagree with this spec, the spec wins, see §7). Implementation: `app/components/layout/SiteFooter.tsx`. The footer is shared chrome, so this applies site-wide._

## 1. Scope
- The footer is an editorial **colophon** (end-matter), replacing the old single thin row. The word "colophon" is used in code and docs only, never on the page (D24).
- It sits after the Contact section, so it does NOT repeat a "let's work together" CTA — it's end-matter, not another call to action.

## 2. Content
- **Copy:** the new strings live in the `footer` block of `app/content/site.ts` (owner-approved 2026-11-22). Links come from `site` and `navigation.ts`. Nothing invented.
- **Identity block:** `<Wordmark />` — the serif name "Syed Muhammad Hussain" alone from sm up, the SMH mark alone below sm, exactly as in the header (D45: the folded-mark lockup is gone). Role line: "Front-end, WordPress & Shopify developer. I build fast, well-made websites and web apps." Availability: a lime dot + "Open to remote roles & freelance". Location: "Lahore, Pakistan · PKT (UTC+5)".
- **Three link groups:**
  - **Navigate** — `navLinks` (Story, Work, Notes when `notesLive`, Contact).
  - **Elsewhere** — `footer.profiles`: LinkedIn ↗, GitHub ↗ (short labels; same hrefs as `site.profiles`, shared through two consts in `site.ts`). **No Notes RSS link** (owner, on review): the feed (`/notes/rss.xml`), its `<head>` autodiscovery link and the links on the Notes pages stay.
  - **Say hello** — `site.email` (mailto) and `site.cv`, "Download CV (PDF) ↓", as a filled ink button (`<Button asChild variant="ink">`).
- **Baseline row:** "© {site.asOf.year} {site.name} · Privacy" on the left, "Back to top ↑" (`#main`) on the right. **No "Built with … · No cookies" line** (owner, on review).

## 3. Layout
- **Desktop (≥ xl, 1280):** top ink hairline; a 13-column grid split 4 / 3 / 3 / 3 (identity ≈ 1.33fr + the three link groups, no arbitrary values), `gap-12` (48px); then the baseline row under a `rule` hairline.
- **lg (1024) to xl:** identity full width above, the link groups in 3 columns; the CV sits in Say hello; the baseline is one row, justified left / right.
- **md (768) to lg:** as above, but the CV is a full-width button under the identity block and the baseline stacks.
- **Mobile (< md):** stacked — identity, the CV as a full-width button, then the link groups in two columns (Navigate | Elsewhere, then Say hello), then the baseline stacked.
- **The CV is rendered twice:** the full-width button below lg and the one in Say hello from lg; the hidden copy is `display:none`, so it's out of the accessibility tree and the tab order, and the visual and tab order match at every width.
- The `<footer>` stays the `contentinfo` landmark. Everything is plain `<a href>`, so it works without JS.

## 4. System rules
- **Tokens only** (`paper`, `ink`, `caption`, `rule`, lime via `swatch-lime`, `text-body` / `text-label`, `font-mono` / `font-display`). No arbitrary values, no new colours, no new tokens.
- Links keep the `ld ld-bare` underline pattern. External links keep `target="_blank" rel="noreferrer"`, the `ln-ne` arrow, and the `sr-only` " (opens in a new tab)".
- The `notesLive` gating on the Notes nav link carries over (through `navLinks`).

## 5. Accessibility
- WCAG AA contrast. No new colour pairs: ink and `caption` on `paper` (location, group labels, baseline), `paper` on the ink CV button. The lime dot is a decorative fill.
- Each link group is a `<nav>` named by its visible label (`aria-labelledby`, so the name isn't read twice). The lime availability dot is `aria-hidden`.
- Touch targets ≥ 44px below lg (`min-h-11`), tightened to `lg:min-h-6`; the CV button is `h-11` at every width.
- Visible keyboard focus (the global `focus-ring`).

## 6. What changed vs the old footer
Adds the role line, the availability dot, the location and the email. Keeps Story / Work / Notes / Contact, CV, LinkedIn, GitHub, ©, Privacy and Back to top. **Drops the footer's Notes RSS link** (the feed itself is unchanged). The old single-row footer and the `Wordmark` lockup form (`lockup` / `mark-cap` utilities, `--text-wordmark`) are removed.

## 7. Spec vs mock (resolved by the owner)
- Mobile name: the mock shows "SMH" text beside the full name; shipped `<Wordmark />` (SMH mark alone below sm), as the header.
- Email: the mobile mock lists it under Elsewhere as "Email ↗"; shipped in Say hello.
- CV label: the desktop mock reads "Download CV ↓"; shipped "Download CV (PDF) ↓".
- The mocks still show the "Built with … · No cookies" line and the Notes RSS link; both were dropped on review.

## 8. Verification (2026-11-22)
- `npm run typecheck`; `npm run build:qa` + `npm run check` all PASS (axe incl. JS off, keyboard focus and target size, reflow 320 / 640).
- No footer or page overflow at 360 / 768 / 1024 / 1366, locally and on the live site; 11 footer links with JS off; the baseline balanced left / right from lg.
