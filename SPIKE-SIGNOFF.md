# Spike sign-off: Folio hero + hero → Story transition

**Signed off 2026-10-19.** Stage 3 (technical test) → stage 4 (core build). Evidence: `SPIKE-REPORT.md`, Follow-up 4 (commit `376f383`). Close-out commits: `fe473d2`, `9738be5`, `ec8575c`, `e2e484c`.

## Device

**vivo V2022:**
- Snapdragon 665 / Adreno 610, 8 GB RAM, Android 12
- Chrome 155, 392 px viewport at DPR 2.75

**Method:**
- Production build over LAN Wi-Fi, driven over USB debugging.
- 20 cold-cache visits per build, plus a no-3D baseline (`?nowebgl`).
- First touch at load + 3 s, then taps or flicks during the 3D start-up.

## Gate and results

| Gate | Result | Numbers (phone) |
| --- | --- | --- |
| **(a)** The 3D work doesn't delay LCP | **PASS** | All 3D work starts after LCP (39 of 40 visits; the 40th had no LCP entry, a hidden tab). LCP median 496–524 ms, against 492–520 ms with no 3D |
| **(b)** No tap or scroll during start-up has an input delay over 200 ms at p90 | **PASS** | Tap input delay p90 99–101 ms (max 169 ms). Touch → first scroll on screen p90 118–166 ms (full latency to the screen, a stricter measure) |
| **(c)** Scrolling stays smooth during start-up | **PASS** | 2.2–2.5% of frames dropped while scrolling during start-up, against 5.0% scrolling the no-3D page |
| **(d)** All fallback checks pass | **PASS** | Phone: 11/11. Desktop, re-run on the close-out build (`npm run check`): fallbacks 15/15, start-up 9/9 |

## What the spike decided

- **D4, R3F:** 3D chunks are 185.9 kB gzip, against a 250 kB budget. That leaves about 64 kB of headroom (O3).
- **D21, 3D start gated on intent:** the boot runs after `load`, then the first interaction (or 4 s), then an idle period. One WebGL2 context per visit.
- **D22, CPU bend with baked shading:** no custom shader.
- **O19, mobile keeps the 3D sheet:** the phone showed no tap delay or scroll problem.
- **Early context creation (`?earlyctx`) dropped:** the real phone has no context-creation spike (the call takes 20–60 ms), so it gained nothing.

## Spike code at close

- **Removed:**
  - `?earlyctx` and its overlay line
  - `?eager3d`
  - the glue/lag measurement code
- **Kept as QA hooks:**
  - `?debug` overlay and `window.__folio` / `__folioBoot` (a 1.1 kB lazy chunk); since 2026-10-29 QA builds only (`npm run build:qa`), compiled out of `npm run build`
  - `?nowebgl`
  - the `folio:*` performance marks
- **Checks:** now in the repo as `tools/checks/` (`npm run check`).
- **Lenis (`?lenis=1`):** stays until O5 is decided.
- **Story scaffold:** replaced in the core build.

## Still outstanding

| Item | Why it matters | How to close |
| --- | --- | --- |
| **Chrome cold-start check** | The phone runs had Chrome already running, so its GPU process was warm. A cold start could bring back the 300–800 ms context spike seen in headless desktop runs | Force-stop Chrome on the vivo, open the LAN build with `?debug`, and read `step max` and the tap delay. Do 5 visits. If a start-up task goes over 200 ms, re-test early context creation (the code is in `376f383`) |
| **T-017: Lighthouse on a deploy preview** | Lab numbers (Performance 96, LCP 2.26 s, CLS 0, TBT 83 ms) were measured on a local HTTP/2 server, not a real host | Deploy a preview (Vercel or Cloudflare Pages, O11) and run PageSpeed Insights mobile, 3 runs. Targets: ≥ 90, LCP < 2.5 s, CLS < 0.1, TBT < 200 ms |
| **O5: Lenis feel test** | Lenis passed every D5 criterion, but it's pure polish. Only the owner's hands can judge whether it's worth 5.4 kB and a ticker | On desktop, open `/?lenis=1` and spend 2 minutes with the mouse wheel, trackpad, Ctrl+F and middle-click. Keep it only if it feels clearly better, then remove or promote `SpikeLenis` |
| **O6: Shared-element spike (T-012)** | It decides whether the index → case-study transition ships in v1 or v1.1 (D6) | Separate time-boxed spike (~2 days). If it isn't solid on the vivo, fall back to a crossfade |

**Not covered by the spike:** a second phone model or an iPhone, and real hands on the touchscreen (input was scripted). Both belong in stage 5 testing.
