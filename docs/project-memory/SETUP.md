# Setup, architecture and operations

_Last updated: 2026-10-16_

Versions, scripts, folder tree, token table and host instructions are maintained in the root [README](../../README.md) and the rules in [CLAUDE.md](../../CLAUDE.md). This file covers how the pieces fit together and how to work, test and ship safely.

## Requirements

- Node **≥ 22.22** (React Router 8). Owner's machine: Windows, PowerShell, Node 24.4 (per setup report, 2026-10-15)
- npm (lockfile committed)
- Editor: VS Code with the Claude Code extension, **Manual** permission mode (D17)

## Commands

```bash
npm install
npm run dev         # dev server
npm run typecheck   # react-router typegen && tsc
npm run build       # static prerender → build/client (build/server deleted)
npm run preview     # serve build/client on http://localhost:4173
```

Test on a phone over Wi-Fi: build, then serve `build/client` with `--host` and open the LAN URL. Measure performance on the production build only.

## Architecture

```
Build time (Node)                         Browser
─────────────────                         ───────
app/content/*.ts ──► react-router.config  prerendered HTML (real content, no three.js)
 (plain data)         prerender() list          │ hydrate
                     ──► build/client/*.html     ▼
                         404.html (no JS)    root.tsx Layout
                                              ├─ SkipLink, SiteNav, MotionProvider
                                              ├─ SceneHost ──(after mount, WebGL ok)──► lazy Scene.tsx
                                              │                                         one persistent <Canvas>
                                              │                                         scenes/FolioScene (spike)
                                              └─ <main><Outlet/></main>  routes: home · work/:slug · 404
```

- **Rendering:** React Router 8 framework mode, `ssr: false`, every route prerendered (D3). No server at runtime.
- **Persistent canvas:** `SceneHost` lives in `root.tsx` outside `<Outlet/>`, so navigation never remounts it. It renders nothing during prerender and before hydration; with no WebGL it renders nothing (the CSS stand-in covers the visual).
- **Scene ↔ page sync:** scroll/pointer/hover state is written to `app/lib/store.ts` (plain mutable store, no React re-render per frame) and read inside `useFrame`. Scroll progress comes from GSAP ScrollTrigger (`app/lib/gsap.ts`, client-only).
- **Content:** `app/content/projects.ts` and `site.ts` are plain data. `projects.ts` also drives the prerender list and the case-study `clientLoader` (no `.data` fetches when navigating between case studies).
- **Styling:** Tailwind v4 + tokens in `app/app.css` (D8); shadcn components in `app/components/ui/` restyled to tokens with cva variants; `cn` configured in `app/lib/utils.ts`.
- **Motion preference:** `app/lib/motion.tsx` (`prefers-reduced-motion` default, toggle persisted in `localStorage` key `folio:motion`, sets `html[data-motion]`).
- **Fonts:** self-hosted Fontsource packages imported in `root.tsx`.

## Environment variables

None are used yet. Planned (placeholders only — never commit real values; `.env*` is git-ignored except `.env.example`):

| Variable | Purpose | Public? |
|---|---|---|
| `VITE_CONTACT_ENDPOINT` | Contact form delivery URL (O14) | **Yes** — every `VITE_` variable is embedded in the shipped JavaScript. Never put a secret in one. |

## Security

- No secrets in the repo or in these docs. Anything the browser needs is public by definition.
- The owner's work email must never appear in the site, repo, commits or docs (D10). Use a personal/GitHub noreply address for commits.
- Contact form: provider-side spam protection (honeypot or provider captcha) `[VERIFY: provider]`; validate input client-side and server-side at the provider.
- Keep `shadcn` (has audit warnings) in devDependencies; run `npm audit --omit=dev` before release.
- `docs/project-memory/private/` is git-ignored; check `git status` before every commit if the repo is public.

## Testing and validation

**Every change (agent runs):**
- [ ] `npm run typecheck` and `npm run build` pass
- [ ] No new hard-coded colours/radii/arbitrary values; new token pairs added to the contrast table
- [ ] Prerendered HTML still contains the real headings (`grep` `build/client/**/index.html`)

**Every visual/motion change (screenshot loop):**
- [ ] Screenshot + screen recording at 375, 768, 1440; compare with the design
- [ ] Reduced motion (DevTools emulation) shows end states, no scrubbed motion
- [ ] No-WebGL (`?nowebgl` once added) shows the stand-in; page fully usable
- [ ] Keyboard only: skip link first, visible focus, logical order, no traps
- [ ] No horizontal scroll at 375

**Performance (production build):**
- [ ] Lighthouse mobile, median of 3: Performance ≥ 90, LCP < 2.5 s, CLS < 0.1, TBT < 200 ms
- [ ] Lazy 3D chunk ≤ 250 kB gzip
- [ ] Memory flat after 10 × `/` ↔ `/work/<slug>` (renderer.info geometries/textures); canvas mounts once
- [ ] Real mid-range phone: smooth scroll, stable FPS (`?debug` overlay once added)

**Before release:** Safari (macOS/iOS) `[VERIFY: device access]`, JS-disabled check, 404 status on the real host, form delivery, meta/OG per route, sitemap/robots.

There is no automated test suite yet `[ASSUMPTION: add Playwright smoke tests in the core build if time allows]`.

## Git workflow

- `main` is always buildable. Spikes and features on branches (`spike/folio-hero`, `feat/…`).
- One step = one reviewed set of diffs = one commit with a clear message (D17).
- Commit identity: personal name + personal/GitHub noreply email (configure per repo with `git config user.email`).

## Deploy and rollback

- Static host: Vercel ("Other" preset) or Cloudflare Pages, build `npm run build`, output `build/client`, Node 22.22+ (O11). Details in the root [README](../../README.md#deploying-static).
- No catch-all rewrite: unknown URLs must get `404.html` with status 404.
- **Rollback:** both hosts keep previous deployments — promote the last good deployment in the dashboard (instant), then `git revert` the bad commit on `main` so the next build matches.
- First deploy as a **preview** URL before any domain is attached (T-017).

## Backup and recovery

- The repo currently exists only on the owner's PC `[VERIFY]`. Recommended: push to a **private** GitHub repository now (change visibility later, O13).
- `docs/project-memory/private/` is not in git. Its content is mirrored in the owner's Claude project (`claude/career-journey.md`, `claude/decisions-log.md`); keep it backed up there.
- Design source and reference files are committed under `reference/`; the original Claude Design files also live in `C:\Users\Muhammad\Portfolio\portfolio design v2\`.

## External services

| Service | Use | Status |
|---|---|---|
| Fontsource (npm) | Self-hosted fonts | In use (bundled, no runtime CDN) |
| Vercel or Cloudflare Pages | Static hosting | Not set up (O11) |
| Form provider | Contact delivery | Not chosen (O14) |
| Domain registrar | Personal domain + email | Not chosen (O12) |
