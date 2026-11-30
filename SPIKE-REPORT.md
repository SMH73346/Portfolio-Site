# Spike report: Folio hero + hero → Story transition

Branch `spike/folio-hero`. Date 2026-10-16. **Signed off 2026-10-19: see `SPIKE-SIGNOFF.md`** (gate result, what was removed or kept, open items). This report is the record of the measurements.

**Verdict:** the hero and the transition work, and they stay fast **if the 3D boot is kept off the initial load**. With that, the production build meets every Lighthouse target on a calm host over HTTP/2. Desktop holds 60 fps through the transition. GPU memory stays flat over 10 route round trips, and every fallback works. **Real phone (Follow-up 4, vivo V2022 / Snapdragon 665, Chrome 155): 3D start-up passes the proposed gate** (input delay p90 ~100 ms, scrolling during start-up no less smooth than with no 3D, LCP unaffected), pending your approval of that gate. Lighthouse on a deploy preview (T-017) is still open. **Follow-up 5 (2026-10-20):** the D23 handoff on the real phone: landing, CLS, stop/resume, memory pass; GSAP's ticker still runs after the handoff (fail) and the flight redraws at ~24–42 fps (concern); partial run.

## Follow-up 5 (2026-10-20): 3D handoff on a real phone

> **Result:** branch `feat/3d-handoff` at `11ca218` (D23: the hero sheet hands off to the About card, then the 3D stops). On the vivo V2022, 9 motion visits:
> - **Pass:** the sheet lands on the card within 0.9 px, CLS is 0 through the crossfade, the canvas renders 0 frames after the handoff and resumes on scroll-up with one context per visit, memory stays flat, case studies render nothing, and the header fits.
> - **Fail:** check (c). After the handoff GSAP's ticker, which the 3D layer loads for its ScrollTrigger, keeps a requestAnimationFrame loop running at 61 calls per second for the rest of the visit.
> - **Concern (e):** during the flight the canvas redraws at about 24–42 fps while the page scrolls at 60, so the sheet moves toward the card in visible steps. Once it lies on the card it holds within about 1 px.
> - **Not run:** the phone dropped off USB during the 10th motion visit, so the reduced-motion and `?nowebgl` visits, the recordings and the end battery reading are missing.
>
> **T-020 stays In Progress.** No code was changed.

### Device

- **vivo V2022** (product "2023C"), Android 12, Snapdragon 665 / Adreno 610 (as in Follow-up 4)
- **Chrome 155.0.8059.84**, viewport 392×742 CSS px at DPR 2.75 (the URL bar was showing)
- On charge (AC). Battery at the start: 38.9 °C, 39%. **End reading: not taken**, because the phone had disconnected.

### Method

- USB remote debugging (adb + CDP), driven by puppeteer, as in Follow-up 4.
- Production build of `11ca218`, served from the laptop on 127.0.0.1:4175. The phone opened `http://localhost:4175/?debug` through `adb reverse`, so Wi-Fi is out of the timing.
- Each visit opened a **new tab with that tab's HTTP cache disabled**. The owner's other tabs were left alone. Instruments were injected before any page script:
  - WebGL `getContext` calls
  - canvas frames (the first `clear()` per task) and the scroll position each frame was drawn for
  - layout shifts (the `?debug` overlay's own resizing excluded)
  - `requestAnimationFrame` calls
- No input until load + 3 s, then a short touch scroll to start the 3D.
- Scrolling used Chrome's own touch gesture synthesis (`Input.synthesizeScrollGesture`, which goes through the input pipeline):
  - **slow drag:** 300 px/s requested; 760–1,970 px/s measured at peak
  - **flick:** 3,000 px/s requested with momentum; 8,300–25,800 px/s measured at peak
  - each one ran down through the whole handoff, then back up
- **(a) Landing:** a screenshot with the canvas shown against one with it hidden, taken at progress 0.81. At that point the card is still transparent, so the changed pixels are the sheet. Its left, right and top edges were compared with the card's rect; the card's bottom was below the fold.
- **(e) Trailing:**
  - **Timing:** the scroll position each canvas frame was drawn for. Between two canvas updates the canvas (which is in the page) scrolls with the page, but the sheet's place in the flight doesn't change. So the jump the sheet makes at the next update is how far it was behind just before it. That's converted into px of the sheet's top or bottom edge with the scene's own pose formula, so it needs no clocks.
  - **Images:** screencast frames, checked where the sheet lies on the card (progress 0.8–1).
  - An earlier timing method compared screencast timestamps with the page clock. It was discarded because the two clocks are about 50 ms apart.
- **(f) Smoothness:** a trace (`PipelineReporter`) during each gesture pass, with no screencast running.
- **(g) Memory:** a forced GC, then the JS heap (`Performance.getMetrics`) and three.js's GPU object counts, before and after each of 5 fast down-and-up cycles through the handoff.
- **9 motion visits** (13:13–13:40). Visit 10 and all reduced-motion and `?nowebgl` visits failed: the phone disconnected (Windows no longer saw it on USB).

### Results (9 visits)

| Metric | Median | p90 | Max |
| --- | --- | --- | --- |
| Load, ms (cache disabled, over adb reverse) | 586 | 1,335 | 1,335 |
| First touch → 3D swapped in, ms | 902 | 1,189 | 1,189 |
| **(a) Landing**, worst edge gap (left / right / top) | 0.9 px | 0.9 px | 0.9 px (left 0.4, right 0.3, top 0.9) |
| **(b) CLS** through the crossfade (progress 0.78–1.05) | 0 | 0 | 0 |
| (b) Card box movement during the crossfade | 0 px | 0 px | 0 px |
| **(c) Canvas frames** after the handoff, 3 s+ of scrolling in Story / Work / Contact | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| (c) `renderer.info.render.frame` increase, same windows | 0 | 0 | 0 |
| (c) rAF calls/s after the handoff (with `?debug`) | 123–124 | 124–126 | 126 |
| **(d) Resume**: canvas frames on scroll-up | 148 | 152 | 152 |
| (d) `getContext` calls per visit | 1 | 1 | 1 |
| **(e) Slow drag**: canvas updates per s during the flight (median per visit) | 33 | 42 | 42 (min 24) |
| (e) Slow drag: sheet jump between updates (per-visit medians / p90s / maxes) | 14–19 px | 32–62 px | **50–149 px** |
| (e) Flick: sheet jump between updates (per-visit medians / maxes) | 40–324 px | – | **328–1,406 px** |
| (e) Sheet vs card where it lies on the card (images, slow drag) | – | – | ≤ 1.1 px |
| **(f) Dropped frames**, slow drag (of about 1,700 traced) | 0 | 0 | 0 |
| (f) Dropped frames, flick (of about 800 traced) | 0 | 0 | 0 |
| **(g) JS heap**, start → after 5 cycles | 5.97 → 6.01 MB | 6.02 → 6.07 MB | +0.07 MB |
| (g) GPU objects (geometries / textures / programs), canvases, contexts | 2 / 2 / 3, 1, 1 | same | same, every sample |
| **(i) Horizontal overflow** at 6 scroll positions | 0 | 0 | 0 |
| (i) Header: wordmark 21.3 px, gap to the MOTION toggle | 51 px | 51 px | 51 px (same row, one line, not clipped) |
| **(j) Case study**: canvas frames / new contexts / visible canvases | 0 / 0 / 0 | – | – |
| (j) Back home: renders again, contexts | yes, 1 | – | – |

**Who calls rAF after the handoff** (a separate probe, idle on Work, calls per second):

| Build | DebugOverlay | GSAP ticker | GSAP (`Lt`) |
| --- | --- | --- | --- |
| `?debug` | 61 | 61 | 4 |
| no flag | – | 61 | 4 |
| `?nowebgl` | – | – | – |

R3F's own loop is stopped (no R3F callers at all). The GSAP ticker keeps running for the rest of the visit.

### Checks (T-020 acceptance)

- **(a) Landing ≤ 2 px on each edge: PASS.** Worst 0.9 px; the bottom edge was below the fold.
- **(b) CLS 0 and no jump when the card takes over: PASS.** CLS 0, the card's box doesn't move, and opacity runs 0 → 0.20 → 0.61 → 0.94 → 1.
- **(c) Stop: FAIL.**
  - Canvas frames and renderer frames are 0, the canvas is hidden and `data-sheet` is removed in all 9 visits.
  - But the 3D layer still does rAF work: GSAP's ticker, 61 calls/s.
- **(d) Resume, one `getContext` per visit: PASS.**
- **(e) Trailing: measured; no threshold was set, flagged as a concern** (see below).
- **(f) Smoothness: 0 dropped frames, PARTIAL.** The `?nowebgl` baseline was not run.
- **(g) Memory flat: PASS.** Heap +0.05 MB median over 5 cycles; GPU objects constant.
- **(h) Fallbacks (reduced motion, `?nowebgl`): NOT RUN** on the phone. Covered on desktop and in phone emulation by `npm run check` (handoff.mjs and fallbacks.mjs).
- **(i) Layout and header: PASS.**
- **(j) Case study: PASS.**
- **Recordings: NOT MADE.** The phone disconnected first.

### The failure, and the concern

**(c) GSAP keeps a rAF loop after the handoff.**
- **Likely cause (inference):** the handoff's single ScrollTrigger exists only to measure the scroll range, but having ScrollTrigger active keeps `gsap.ticker` awake. GSAP loads with the 3D.
- **Cost:** not measured. An empty tick is probably well under 0.1 ms, but it wakes the main thread 60 times a second for the whole visit.
- **Recommended fix:** measure the handoff range in `measureAnchors()`, which already measures the hero and the card and re-runs on resize and fonts, and drop ScrollTrigger from the handoff.
  - *Gain:* no ticker. GSAP (44.7 kB gzip) would only load for the Lenis trial.
  - *Trade-off:* it departs from Part B's "ScrollTrigger, ease none", and refreshes rely on our own ResizeObserver instead of ScrollTrigger's refresh logic.

**(e) The sheet moves in steps during the flight.**
- **What was measured:**
  - **Slow drag:** the canvas redraws at about 24–42 fps (median per visit) while the page scrolls at 60. The sheet moves toward the card at up to ~3× the scroll speed, so each update jumps it 14–19 px (median), up to 50–149 px.
  - **Flick:** the 780 px handoff is crossed in a handful of updates, with jumps up to 328–1,406 px.
  - **On the card:** where the sheet lies on the card (progress 0.8–1) it doesn't move relative to the page, and the images confirm it holds within about 1 px.
- **Caveat:** these runs had the screencast encoding on the phone at the same time, which costs it CPU and GPU. One run without the screencast is needed before treating the redraw rate as a site problem.
- **Likely cause (inference):** the phone canvas now runs from the hero to the bottom of the card, about 1,770 CSS px, or about 589×2,650 px at DPR 1.5 (1.6 Mpx, against 0.8 Mpx in Follow-up 4), and it redraws on each scroll event.

### Fix for (c), after the run (`320e026`)

Approved by the owner and done:
- **Change:** the handoff range is now measured in `measureAnchors()` (hero section top → card top at 18% of the large viewport height), and the 3D no longer imports GSAP or ScrollTrigger at all.
- **Re-checked in headless Chrome (desktop 1440 and phone emulation 390):**
  - after the handoff: **0 rAF calls/s** (was 61 from GSAP) and 0 canvas frames
  - GSAP is not downloaded (44.2 kB gzip saved)
  - with `?lenis=1`, GSAP loads and ticks, by design
- **Side effect, a fix:** "back" to the home page now restores the scroll position. Before, ScrollTrigger's refresh cut the smooth scroll restore short and left the page at the top: y = 2 against 4,397 now.
- **Checks:** 38/38 pass.
- **Owed:** confirmation on the real phone.

### Not covered

- Motion visit 10, the 3 reduced-motion and 3 `?nowebgl` visits ((h) and the baseline for (f)), the four screen recordings, and the end battery temperature. The phone dropped off USB at about 13:40.
- What the GSAP ticker costs (main-thread time or battery).
- A trailing run without the screencast, to separate the measurement's own load from the site's redraw rate.
- Real hands on the screen: the input was synthesised touch gestures, as in Follow-up 4.
- Chrome cold start, and a second phone.

## Follow-up 4 (2026-10-19): early context creation (`?earlyctx`), measured on a real phone

> **Result:** on a real Android phone (vivo V2022, Snapdragon 665 / Adreno 610, Chrome 155), the 300–800 ms context spike doesn't happen: the context call is 20–60 ms. Start-up **passes the proposed gate with or without** early context creation. **Recommendation: drop it** and accept `51abd94`. The code stays behind `?earlyctx` (off by default) until sign-off. The desktop and emulation sections below are kept for the record; the real-device section is the evidence.

### What changed

- **`?earlyctx` flag** (`app/lib/flags.ts`, off by default; `?earlyctx=0` is the old path). With the flag on, `prewarmContext()` (`app/three/context.ts`) runs only the `context` step before the start trigger. It fetches no three, R3F or scene chunk. The later start-up `context` step then finds the kept context and takes ~0 ms. It's still one context per visit.
- **Trigger: `load` → first LCP entry (wait at most 2 s) → next idle period (`requestIdleCallback`, 1 s timeout plus a timer backup).** Why this one:
  - It's after LCP, so it can't delay the hero paint.
  - The idle period keeps it off hydration and font work.
  - It comes before the earliest normal start: intent, or the 4 s fallback, plus scroll settle and idle. So on a phone, the GPU-process start-up lands while the visitor is reading the HTML hero.
  - It **runs straight from the idle callback.** It's a single synchronous call, so there's no yield after it that could inherit idle priority (the Follow-up 2 stall).
- **Skips and releases:**
  - Any `pointerdown` / `touchstart` / `keydown` / `wheel` / `scroll` before it runs cancels it for the visit. The normal start is then already on its way and creates the context itself.
  - While the tab is hidden it waits until the tab is visible again.
  - It's armed only under the same conditions as the start gate: motion on, no `?nowebgl`, no Save-Data.
  - A failed attempt (no WebGL2) is remembered, so the GPU process is never asked twice.
  - The context is released:
    - on `pagehide` before the start (kept when the page goes into the back/forward cache)
    - when Motion is turned off before the start
    - and, as before, when the watchdog or the error boundary gives up.
- **Overlay:** an `early ctx <ms> at <ms>` line appears, and `context-early` is the first step in the log. The long-task mark is `folio:context-early`.
- **`extend()` guard (dev only):** if R3F throws "… is not part of the THREE namespace", `SceneBoundary` also logs `[SceneHost] A three element used in JSX isn't registered: add extend({ … })`. I checked it by temporarily adding a `<mesh />` (since reverted): the dev console shows the message, and the 3D falls back to the flat sheet. There's no ESLint in the project, so I didn't add a lint rule.
- **CLAUDE.md, 3D:** the rule now says "one persistent canvas, started with R3F `createRoot` on a context made by `context.ts`", plus the `extend()` rule.

**What "nothing is created if the visitor never reaches the start" means here:** the early step runs only once the start gate is armed and the page has loaded, LCP has painted and the tab is visible. A visitor who leaves in the gap between the early step and the trigger (at most a few seconds) still pays for one context call. It's released on `pagehide`. This is the cost of the experiment.

### Checks (desktop Chrome 155, headless, production build over local HTTP/2)

All PASS, with the flag off **and** on:
- Follow-up 2's fallback suite: 15/15
- Follow-up 3's checks: 9/9 (one context per visit; overlay names the steps; canvas fills `[data-canvas-slot]` and scrolls with it; route round trip; error boundary for a lost context and for a blocked Scene chunk; watchdog gives up at 8 s and releases the context)

New, flag on: 11/11, four runs in a row.

| Check | Result |
| --- | --- |
| Early context after LCP and `load`, before the trigger, no 3D chunk requested (desktop + phone emulation) | PASS |
| The start reuses it: one `getContext`, `context` step 0 ms, 3D swaps in, overlay shows `early ctx` | PASS |
| **Flag on + WebGL disabled at launch:** no context, no 3D chunk, no canvas, no errors, `off: no WebGL2` (one `getContext` returning null, not repeated) | PASS |
| Flag on + reduced motion, flag on + `?nowebgl`: no `getContext` at all | PASS |
| Input before the idle period: early step skipped, trigger `keydown`, still one context | PASS |
| `pagehide` (`persisted`) keeps it; `pagehide` before the start releases it | PASS |
| Motion off before the start: released, nothing loads | PASS |

**Not tested:** hidden tab during the early wait (headless can't hide a tab reliably), and a real bfcache restore.

### Emulation A/B (not evidence for the gate)

Same build, `?earlyctx=0` vs `?earlyctx`, 15 alternating rounds. Phone emulation 390×844 @2 with 4× CPU, fallback start, then a tap on plain hero text every 150 ms from the trigger to the swap.

| ms (median / p90 / max) | Old path | Early context |
| --- | --- | --- |
| LCP | 656 / 868 / 992 | 656 / 864 / 892 |
| Longest task, LCP → trigger | 166 / 194 / 214 | 151 / 234 / 319 |
| Longest start-up task | 87 / 249 / 255 | 81 / 103 / 105 |
| LCP → first 3D frame | 6,367 / 6,807 / 7,137 | 6,237 / 6,691 / 7,207 |
| Tap input delay during start-up (max per run) | 142 / 177 / 229 | 120 / 176 / 229 |

**This doesn't answer the question.** The GPU spike didn't reproduce in this session: 0 of 15 old-path runs had a context task over 300 ms, against 8 of 30 in Follow-up 3. So emulation had nothing to move. The single 319 ms pre-trigger task came before any `folio:` mark, so it's hydration work, not the early context. As Follow-up 3 said, emulation doesn't model the GPU process. The real-device runs below decide it.

### Real device: vivo V2022, Chrome 155

**Device:**
- **vivo V2022** (product "2022"), Android 12, Funtouch OS 12
- Snapdragon 665 (SM6125), **Adreno 610**, 8 GB RAM
- 1080×2400 @ 440 dpi (DPR 2.75, viewport 392 px), so probably the phone from Follow-up 2
- **Chrome 155.0.8059.39**
- On charge, battery 39.0–39.7 °C through the runs

**Method:**
- USB remote debugging (adb + CDP), driven by puppeteer.
- Production builds served on the LAN (`sirv`, HTTP/1.1, Wi-Fi):
  - **Old** = `51abd94` built from a separate checkout, `:4174/?debug`
  - **Early** = this build, `:4173/?debug&earlyctx`
- Each visit opened a **new tab with that tab's HTTP cache disabled**. The owner's other tabs and the browser cache were left alone.
- No input until **load + 3.0 s**. Then the first touch triggered the start: a tap on plain hero text, or a flick.
- During start-up: a tap every ~250 ms (tap visits), or a flick every ~1 s (scroll visits, traced for frames and input-to-screen latency).
- 10 alternating rounds: **20 visits per build** (10 tap + 10 scroll), plus 5 tap and 6 scroll visits with `?nowebgl` as a no-3D baseline. 0 failed.

| | Old (`51abd94`) | Early context | No 3D (`?nowebgl`) |
| --- | --- | --- | --- |
| LCP, median / p90 / max | 520 / 732 / 1,140 ms | 496 / 1,032 / 4,360 ms ¹ | 492 / 708 / 708 ms (tap) · 520 / 752 / 752 ms (scroll) |
| Context call (step time) | 23–127 ms, median 39 ms (at start-up) | **21–56 ms, median 26 ms** (before the trigger; the later `context` step 0 ms) | – |
| Longest start-up task, median / p90 / max | 85 / 103 / 208 ms | **77 / 99 / 197 ms** | – |
| … step it landed on | canvas 7, renderer 6, texture-upload 3, first-render 2, context 1, import-r3f 1 | canvas 11, first-render 4, texture-upload 3, renderer 2 | – |
| Longest task LCP → trigger | 63 / 91 / 228 ms (all before any `folio:` mark) | 63 / 96 / 126 ms (all before any `folio:` mark; never the early context) | – |
| `renderer` / `extensions` step, p90 (max) | 80 (177) / 38 (48) ms | 80 (86) / 38 (50) ms | – |
| Trigger → first 3D frame, median / p90 | 2.51 / 2.84 s | 2.44 / 2.66 s | – |
| LCP → first 3D frame, median / p90 ² | 5.66 / 6.05 s | 5.55 / 5.97 s | – |
| **Tap input delay** during start-up, median / p90 / max | 24 / **99** / 155 ms (73 of 83 taps ≥ 16 ms) | 23 / **101** / 169 ms (72 of 82) | 17 / 30 / 357 ms (60 of 60) |
| **Scroll**, touch → first scroll on screen, median / p90 / max | 73 / **166** / 580 ms ³ | 60 / **118** / 157 ms | 52 / 78 / 91 ms |
| Scroll update latency, median / p90 | 74 / 98 ms | 71 / 89 ms | 68 / 85 ms |
| **Dropped frames while scrolling** during start-up | 34 / 765 (4.4%) ³ | **19 / 764 (2.5%)** | 22 / 442 (**5.0%**) |
| `?lenis=1` | n/a: Lenis only turns on with a desktop-width screen and a fine pointer, so it stays off on the phone (checked) | n/a | n/a |

¹ One visit loaded slowly over Wi-Fi (load 4.8 s, LCP 4.4 s). That was before any 3D work; the early step still ran after LCP.
² Includes the scripted 3.0 s wait before the first touch.
³ One old-build visit (#12) got no LCP entry, its first flick never reached the page, and it started from the 4 s fallback with its first steps paused. The tab was most likely not visible. Without it the old build has: first scroll on screen 69 / 131 / 166 ms, dropped frames 15 / 680 (2.2%), longest start-up task max 125 ms.

**What the phone shows:**
- **There's no GPU spike on this phone.** The context call is 20–60 ms, sometimes up to 127 ms, and no start-up task is over 210 ms on either build. The 300–800 ms spike from Follow-ups 2–3 was measured with headless Chrome on the laptop. The likely reason (an inference, not measured): on Android, Chrome's GPU process is already running, because Chrome's own UI draws through it, so a page's context is a cheap connection to it.
- **The early context does what it was built for.** It ran after LCP and before the trigger in 20 of 20 visits, about 390 ms after LCP (median), and cost 26 ms. But there was nothing big to move, so start-up only gets 60–70 ms shorter and its worst task 4–8 ms shorter. That's within run-to-run noise.
- **Nothing large is left in `renderer` or `extensions`** with the flag on (p90 80 / 38 ms, max 86 / 50 ms). The longest start-up tasks are `canvas` (R3F mount) and `first-render`, both around 60–100 ms.
- **Input:**
  - Taps during start-up stay near 100 ms p90 on both builds.
  - The no-3D page itself has a 357 ms outlier, so outliers that size aren't caused by the 3D.
  - Touch → first scroll on screen p90 is 118–166 ms, against 78 ms with no 3D, because scroll waits for the current task to finish. Scroll updates after that match the no-3D page.
- **Scrolling during start-up drops fewer frames than scrolling the no-3D page** under the same tracing: 2.2–2.5% against 5.0%.

**Phone checks (vivo, Chrome 155), all PASS, 11/11:**
- **Both builds:** 3D swaps in; one `getContext` per visit, including after a case-study round trip; one canvas; canvas fills `[data-canvas-slot]` and scrolls with it; no horizontal overflow at 392 px.
- **No 3D at all:** no context, no canvas, no 3D chunk, stand-in shown, in each of these cases:
  - `?nowebgl`
  - reduced motion (emulated media, on the phone)
  - reduced motion + `?earlyctx`
  - `?nowebgl` + `?earlyctx`
- **Lenis:** `?lenis=1` stays off on touch.

**Not covered:**
- Chrome cold-started (not running before the visit). The owner's Chrome wasn't force-stopped.
- A second phone model.
- Real hands on the screen. The input was scripted through CDP touch events, which go through Chrome's input pipeline but not the touchscreen.

### Proposed gate (for you to approve or change)

On the real phone:
- (a) LCP isn't delayed by the 3D work.
- (b) No tap or scroll during start-up has an input delay over 200 ms at p90.
- (c) Scrolling stays smooth during start-up.
- (d) All fallback checks pass.

**Verdict: PASS** (on this phone, both builds):
- **(a)** All 3D work starts after LCP: 39 of 40 visits; the 40th had no LCP entry (the hidden tab). LCP medians 496–524 ms against 492–520 ms with no 3D.
- **(b)** Tap input delay p90 99 / 101 ms, max 169 ms. Scroll touch → on-screen p90 118–166 ms. That's the full latency to the screen, a stricter measure than input delay.
- **(c)** 2.2–2.5% of frames dropped while scrolling during start-up, against 5.0% scrolling the page with no 3D.
- **(d)** Desktop suites 15/15 + 9/9 + 11/11; phone 11/11.

This verdict is about 3D start-up only. The spike's other open gate, Lighthouse on a deploy preview (T-017), is separate.

### Recommendation: drop early context creation, and accept the spike as it is (`51abd94`)

- **Why:** on the real phone, the cost the experiment was built to hide (a 300–800 ms context call) doesn't happen. It saves ~13 ms on the context call and doesn't change the gate result.
- **What dropping it saves:**
  - one more state path to keep correct: early leavers, Motion toggled before the start, bfcache, a context made before intent
  - +0.7 kB gzip initial JS
  - a context created for visitors who leave within a few seconds
- **What keeping it would give:** a slightly shorter, steadier start-up (trigger → 3D −60 ms, worst start-up task −4 to −11 ms, first scroll on screen p90 118 vs 131–166 ms). That's useful only if a weaker or cold-started phone shows the spike after all.
- **For now:** the code stays behind `?earlyctx` (off by default), so it can be re-measured. Remove it at sign-off with the other spike-only code.

## Follow-up 3 (2026-10-17): one WebGL2 context per visit

Follow-up 2 created the WebGL2 context twice: once for the WebGL check (`webgl-probe`, thrown away) and once for the renderer (`context`). Now it's created once:

- **The check is the renderer's context.** `app/three/context.ts` (main bundle, no three) creates the canvas and its context with the renderer's attributes in the `context` step, before any 3D chunk is fetched, and keeps both.
- **R3F is mounted on that canvas** with `createRoot`, instead of `<Canvas>` (which always makes its own canvas). The gl factory takes the kept context and builds the renderer on it. A context is only created there as a fallback, if the kept one is gone. Scene.tsx now does the parts of `<Canvas>` it needs itself:
  - a ResizeObserver on the host, sized only (no scroll listener, as before)
  - an error boundary inside the R3F tree that rethrows into `SceneBoundary`
  - unmounting the root
  
  It skips R3F's pointer events and context bridge, which the scenes don't use.
- **The canvas lives where it did:** in the page slot (`stage.ts`), or parked off-screen on other routes.
- **The kept context is released** (`loseContext`) when start-up gives up (watchdog) or fails (error boundary) before the renderer takes it.
- **Overlay step log:** `context → import-three → … → import-scene → renderer → extensions → …`. `webgl-probe` is gone.
- **Side effect: three is now tree-shaken.** `<Canvas>` calls `extend(THREE)` with the whole namespace. The scenes only use `<primitive>`, so nothing needs extending. Any new three element in JSX (`<mesh>`, …) now needs its own `extend({ Mesh })`.

| | Before (`f7f62e5`) | After |
| --- | --- | --- |
| `getContext("webgl2")` calls per visit | 2 | **1** (also after a route round trip) |
| 3D chunks, gzip (same method for both) | 246.3 kB (three 185.3 + R3F 54.9 + scene 5.9 + stubs) | **185.9 kB** (three 129.3 + R3F 50.2 + scene 6.2 + stubs) |
| Initial JS + CSS, gzip | 151.6 kB | **150.8 kB** (no `createPortal`, so no `react-dom` chunk) |
| Longest start-up task, phone 4×, 30 alternating rounds: median / p90 / max | 268 / 530 / 794 ms | 271 / 471 / 573 ms |
| Runs with a start-up task > 300 ms | 12 / 30 | 13 / 30 |
| Runs with a > 300 ms context spike | 9 / 30 (9 of 60 context calls) | 8 / 30 (8 of 30 calls) |
| Swap after `load` (median of the three batches) | 5.88–6.09 s | 5.50–5.91 s |

Measured with phone emulation (390×844 @2, 4× CPU), fallback start, three batches of 10 alternating rounds, plugged in. A context spike is a long task containing the `folio:context` / `folio:webgl-probe` mark.

**The spike didn't halve.** In the old build, the two context calls never both spiked in the same run. The spike seems to be a once-per-visit GPU-process cost, hitting whichever blocking GL call comes first. When the context call was fast, the same 500–570 ms task showed up later, in `extensions` (old build, 3 of 10 runs in the last batch) or in `renderer` / `extensions` (new build). So one context per visit removes a GPU round trip and its code path, but not the worst task. The visible win is the 60 kB smaller 3D download.

**Checks (all PASS):**
- Follow-up 2's fallback suite: `?nowebgl`; WebGL disabled at launch (`--disable-webgl --disable-webgl2 --disable-3d-apis`: no `three`/R3F/Scene/GSAP chunk requested, 0 canvases, no errors); reduced motion; Motion toggle; keyboard; JS off; 375 px
- New this follow-up:
  - one `getContext` per visit
  - step names in the overlay
  - canvas fills `[data-canvas-slot]` and scrolls with it
  - route round trip: same canvas, no new context
  - error boundary, context lost while the chunks load: `3D failed: WebGL2 unavailable`, flat sheet
  - error boundary, Scene chunk blocked: flat sheet, kept context released
  - watchdog, three chunk held 12 s: `watchdog: stuck at import-three (await)` at 8 s, flat sheet, kept context released, nothing started when the chunk arrived

Still open: the once-per-visit GPU spike (400–800 ms at 4× on this laptop) has no main-thread fix. The real options are creating the context earlier, while the visitor is still reading (it's already after `load` + intent + idle), or accepting it. CLAUDE.md still says "one persistent `<Canvas>`". It's still one canvas, just mounted with `createRoot`.

## Follow-up 2 (2026-10-17): start-up stall fixed, canvas moved into the page

Your Android phone (DPR 2.75) showed two problems:

- **(A) Start-up stall.** The overlay stayed on `start fallback`, `step max … webgl-probe`, `canvas×0` through normal use. One recording only finished after the tab was hidden and shown again (`trig→3D 358515ms`).
- **(B) Sticking during flicks.** The sheet froze for 1–3 frames at the start of fast flicks, trailing the page by 30–105 px.

### A. Root cause of the stall

The step after `webgl-probe` never got to run. The start callback runs inside a `requestIdleCallback`, and the probe step ends with `await scheduler.yield()`. **A yield inherits the priority of the task that calls it, and an idle callback counts as *background* priority.** Chrome may starve background-priority work for as long as the page stays busy. A visibility change flushes the queue, which is exactly the "finished after hide/show" recording. `canvas×0` with only `webgl-probe` recorded pins it to that hand-off: the scene was never rendered.

How I reproduced it: there's no Android device or `adb` on this machine, so I couldn't use chrome://inspect.

- **Isolated test (desktop Chrome):** `scheduler.yield()` called from an idle callback waited **3,011 ms**, exactly until a stream of normal-priority tasks stopped. Called from a normal task, it waited **0 ms**.
- **Full page:** phone emulation with the main thread kept busy by normal-priority tasks (as on a phone that is scrolling and rendering). The previous build reproduces your overlay exactly: `start fallback`, `step max 7ms webgl-probe`, `canvas×0`, still stuck after 15 s. The new build finishes in **2.85 s** on the same busy page.
- **Why desktop never showed it:** desktop Chrome leaves idle time between frames. A phone that is scrolling and rendering doesn't.

### A. What changed

- **No inherited idle priority:**
  - The start leaves the idle callback for a normal task before running anything.
  - Every yield is raced against a normal-priority MessageChannel task, so a starved yield can't block.
- **Every wait is bounded:**

  | Wait | Limit |
  | --- | --- |
  | Scroll settling | 1 s |
  | Idle period | 2 s (with a timer backup) |
  | `document.fonts.ready` | 3 s |
  | `compileAsync` | 3 s (the first render then links the shaders synchronously) |

  A wait that hits its limit carries on and is listed in the overlay (`timed out: …`).
- **Watchdog:** if start-up hasn't finished **8 s of visible time** after the trigger, it logs the stuck step and keeps the flat sheet for the rest of the visit. It never stays in limbo. Tested by holding the scene chunk's request forever: at 8 s it gave up with `3D off: watchdog: stuck at import-scene (await)`, and the stand-in stayed visible.
- **Hidden tab:** steps pause while the tab is hidden and resume when it's shown, and hidden time isn't counted in `trig→3D`. Tested by hiding for 3 s during start-up: it paused at `import-r3f hidden: paused`, logged 3.36 s hidden, and took 0.62 s of visible time.
- **Overlay:** a `now <step> <phase> <ms>` line shows the current step and how long it's been on it (e.g. `import-r3f wait scroll 340ms`). `?debug` now sticks for the tab session (sessionStorage); `?debug=0` turns it off.

### B. What changed: the canvas scrolls with the page

The sheet trailed because the canvas was `position: fixed` and redrawn on the main thread at the new scroll position. On a phone the page scrolls on the compositor, so any missed main-thread frame left the sheet behind. Now:

- **One persistent canvas, inside the page.** The canvas host is moved into a slot in the home page's hero → Story stage. Moving the host never remounts the canvas. On other routes it's parked off-screen.
  - **Phone/tablet:** the slot is `position:absolute` over the hero, plus a 7rem bleed above it for the sheet's drift. The browser scrolls it with the headline.
  - **Desktop:** the slot is a sticky layer as tall as Story at the top of the stage. It scrolls with the hero, sticks only during the hero → Story transition, and scrolls with Story once Story reaches the top. During the transition the sheets move with scroll progress, as designed.
- **Same design.** The pose code is unchanged and still designed in viewport space. A view-offset camera (`setViewOffset`) renders exactly the canvas's own region of that view. The scroll terms in the pose and the camera offset cancel, so a page-anchored sheet sits at a fixed place inside the canvas and the browser scrolls it. Scroll only drives the viewpoint, bend, tilt and transition progress.
  - **Checked by pixel diff against the previous build:** desktop identical at scroll 0, 60, 700 and 1,100. At 300, 6 pixels differ, from the animated curl. Phone: edge anti-aliasing only, the lime block within 1 device pixel (0.5 CSS px), identical at scroll 400.
- **Found and fixed on the way:**
  - R3F re-measures its canvas on every scroll and calls `setSize`, and assigning `canvas.width` reallocates the drawing buffer even at the same size. That was harmless with a fixed canvas, but expensive once the canvas scrolls (`resize={{ scroll: false }}`; R3F's pointer events aren't used).
  - The canvas is now created at its final size, instead of being resized once during start-up.
- **Glue readout** is now the on-screen gap between the canvas and the headline, compared with the gap the frame was drawn for. `lag~` is unchanged. It still reports main-thread misses during scrolling (21–24 px in emulated flicks), but those no longer move the sheet.

**Flick film** (phone emulation 390×844 @2, 4× CPU). Every composited frame was captured with the screencast during fast touch flicks. In each frame, the sheet's printed lime block was measured against the DOM's lime "Front-end" badge, which the browser scrolls. The table counts frames with scroll 0–100 px, where the mobile sheet is purely page-anchored; 0.5 px is the measurement resolution.

| Build | Main-thread jank (3 × 60 ms tasks per flick) | Median | p95 | Max | Frames > 2 px |
| --- | --- | --- | --- | --- | --- |
| Before (fixed canvas) | yes | 14.5 px | 29.5 px | 29.5 px | 27 / 52 |
| Before (fixed canvas) | no | 0.5 px | 29.5 px | 29.5 px | 25 / 53 |
| **After** (canvas in the page) | yes | **0.5 px** | **0.5 px** | **0.5 px** | **0 / 53** |
| **After** (canvas in the page) | no | **0.5 px** | **0.5 px** | **0.5 px** | **0 / 52** |

A smooth programmatic scroll back to the top showed up to 2.5–3.5 px in a few frames at one spot. Most of that is the eased scroll bend, which is design. This test can't separate the rest from measurement error.

### Before / after

Mostly measured **on battery**: the laptop was unplugged for most of this session. Everything ran 3–8× slower than in Follow-up 1, so old and new were measured back to back or alternating. Plugged in again for the last start-path run.

| | Before (`b71ad3a`) | After |
| --- | --- | --- |
| Lighthouse mobile, median of 3 (Performance / LCP / CLS / TBT) | 98 / 2.10 s / 0.000 / 12 ms | **98 / 2.10 s / 0.000 / 15 ms** |
| 3D chunks, gzip (budget 250 kB) | 247.9 kB | **248.2 kB** |
| Initial JS + CSS, gzip | 145.8 kB | 147.7 kB |
| Start-up on a busy page (the phone's stall) | **stuck**, `canvas×0` after 15 s | **2.85 s** |
| Sheet vs page during fast flicks (film above), max | 29.5 px | **0.5 px** |
| Scroll fps, desktop 1×/4× and phone 4× | 60 / 60 / 60 | 60 / 60 / 59.5 (3 frames > 25 ms) |
| Longest start-up task, alternating A/B, 4×, on battery: desktop (8 rounds) | 429 ms median | 460 ms median (within noise) |
| Longest start-up task, alternating A/B, 4×, on battery: phone (8 rounds) | 253 ms median | 173 ms median |
| Desktop canvas buffer | 1440×900 | 1440×1705 (Story's height, 1.9× the pixels) |

Start paths on the final build, 3 runs each, 4× CPU. The flick and tap now use raw touch events (see the correction below).

| Path | Trigger | Scroll wait | Trigger → first 3D frame | Longest task |
| --- | --- | --- | --- | --- |
| Phone: tap Explore Projects | `pointerdown:touch` | 784 ms (smooth scroll to #work) | 2.39 s | 60 ms, or 767–792 ms with a context spike |
| Phone: fast flick | `pointerdown:touch` | 1,012 ms (hits the 1 s cap) | 2.74 s | 54 ms, or 466 ms with a probe spike |
| Phone: Tab | `keydown` | 0 | 1.30 s | 74–122 ms, or 512 ms with a context spike |
| Phone: no input | `fallback` | 0 | 1.63 s | 462–888 ms (probe spikes) |
| Desktop: tap / flick / Tab / fallback | `mousemove` / `wheel` / `keydown` / `fallback` | 1,310 / 1 / 1 / 1 ms | 2.72 / 1.26 / 1.39 / 1.55 s | 50–62 ms, or 395–535 ms with a context spike |

Tap navigation stays immediate: the hash changes 98–224 ms after the tap.

**Re-run on the final build, all PASS:**
- `?nowebgl`
- WebGL disabled in the browser
- reduced motion
- Motion toggle (0 frames while off)
- keyboard-only, including the CTA reaching #work
- JS off
- 375 px with no horizontal scroll

Memory over 10 round trips: canvas mounts 1, canvases in DOM 1, textures 3 → 3. Geometries are 5 on the first visit (start-up draws every sheet) and 2 after a return (only the visible sheet plus its shadow until the fan appears), with no growth. Heap goes 8.5 → 10.6 MB (same warm-up shape as before).

### What got worse, or is still open

- **WebGL context creation is still the worst task.** It's a single synchronous call, made twice per start: the probe, then the renderer. On this host it spiked to 400–890 ms in about half of today's runs. Next step: create the context **once**, by reusing the probe's canvas and context for the renderer instead of discarding it. That halves the exposure.
- **Desktop canvas is 1.9× the pixels** (as tall as Story, so the sheets stay page-anchored behind the spreads). Emulated scroll fps is unchanged, but watch fill-rate on weak desktop GPUs.
- **Initial bundle +1.9 kB gzip** (`createPortal` pulls in a 1.4 kB `react-dom` chunk). At 4× CPU, hydration was about 100 ms slower in one comparison (median 626 vs 518 ms; identical unthrottled). Lighthouse doesn't show it.
- **Scroll waits are capped at 1 s,** so a long scroll no longer postpones start-up indefinitely. Start-up can now overlap scrolling, which no longer causes trailing, but a tap during it could still wait for a step.
- **Desktop transition:** while the sticky layer is stuck, the sheets are positioned from scroll progress on the main thread, as the transition always was. A missed frame there shows the animation late, not a sheet trailing the text.
- **Correction to Follow-up 1:** its emulated "fast flick" runs used CDP's `Input.synthesizeScrollGesture`, which doesn't scroll at all in this headless Chrome (scrollY stayed 0). Those flick rows measured a touch without a scroll. Every flick in this follow-up uses raw touch events, which do scroll.

### If the core build needs 3D elsewhere

Keep one canvas and give each 3D section its own `<CanvasSlot/>`. Scene moves its host into the slot of the section in view (sections register with `stage.ts` and an IntersectionObserver picks the active one), and the scene for that section mounts inside the same canvas. The view-offset camera already handles any slot position and size, so each region keeps viewport-designed poses and scrolls natively. Two 3D regions visible at once would need either one slot spanning both, or rendering into several rectangles of one fixed canvas (scissor/viewport, like drei's `View`). That second option brings back main-thread scroll following, so prefer one slot per screen.

### Phone test (this follow-up)

Production build on **http://192.168.1.5:4173/?debug** (same Wi-Fi). The overlay now stays on across reloads in that tab; `?debug=0` turns it off. Steps:

1. Load, wait 5 s without touching (fallback path).
2. Reload, first touch = tap Explore Projects.
3. Reload, first touch = a fast flick; then slow scroll + 3 hard flings.
4. Rotate, toggle Motion off/on, case study and back ×4, switch apps and back.
5. Screenshots: OS Reduce Motion, Data Saver, ?nowebgl.

After steps 1–3, pause a second so the overlay is readable (`start`, `trig→3D`, `LT start max`, `glue`, `lag~`). If start-up hangs again, the `now …` line names the step.

## Follow-up 1 (2026-10-17): scroll-aware start, split start-up, debug overlay

Why: a phone recording showed the sheet trailing the page by about 26 px for one frame, as the first fast flick began, right when the 3D start-up was running.

### What changed

- **Scroll-aware start** (`app/lib/idle.ts`). Triggers: pointerdown, touchstart, keydown, mousemove, wheel, scroll, or the 4 s fallback. If the input is (or becomes) a scroll, the start waits for `scrollend` (or 150 ms without scroll events where `scrollend` is missing), then the next `requestIdleCallback` (2 s timeout). The scroll watch stays on until the swap: **every start-up step and the swap wait while a scroll is running**. All listeners are passive, none calls `preventDefault`, and all are removed once used.
- **Start-up split into yielding steps** (`app/three/boot.ts`; `scheduler.yield`, else a MessageChannel task):

  1. WebGL2 probe
  2. three, R3F, GSAP, ScrollTrigger and scene chunks, each imported in its own task
  3. WebGL context
  4. three renderer
  5. extensions three would otherwise fetch mid-render (`EXT_texture_filter_anisotropic` alone cost 21 ms)
  6. canvas root
  7. scene mount (now one task after the root)
  8. `compileAsync` (KHR_parallel_shader_compile)
  9. texture draws, after fonts load (the old code drew every texture twice)
  10. texture uploads (`initTexture`)
  11. first render, one sheet per task, still at opacity 0
  12. wait for scroll to settle
  13. swap

  The swap is the same crossfade as before, in the same place. **No change to the sheet or hero design.**
- **Found and fixed on the way:**
  - `compileAsync` and a first frame used to run inside R3F's mount task, because effects flush synchronously at the end of the commit. That task is now split up.
  - ScrollTrigger's set-up (`refresh`) could stop a smooth anchor scroll. In the previous build, Explore Projects via keyboard **stopped short of #work in 8 of 14 runs**; now 14 of 14 runs reach it.
  - Any 3D failure (chunk, context, GPU) now hits an error boundary that keeps the flat sheet. Before, a context failure would have reached the route's error page.
- **`?debug` overlay** (`app/three/DebugOverlay.tsx`, its own 1.2 kB chunk, bottom-left, not over the sheet or headline). It shows:
  - page fps, rendered fps, DPR, loop mode and canvas count
  - the trigger (input type or `fallback`) and the scroll wait
  - ms from trigger to first 3D frame, and the longest step
  - the longest long task during start-up, and total long-task time since load (Chromium only; Safari shows `n/a`)
  - **glue**: each rendered frame, the headline's `getBoundingClientRect().top` against the position the canvas used for that frame (current/max px). Verified by shifting the `<h1>` 12 px, which read `glue 12/12px`.
  - **lag~**: an estimate. Glue can't see compositor lag, because both values come from the same main-thread frame. Lag~ is the scroll distance covered while the main thread missed frames during a scroll, counted while the 3D sheet shows.

  With 3D off it says why (`reduced motion`, `?nowebgl`, `save-data`, `no WebGL2`, `3D failed: …`).

### Before / after

Same machine, same session, old and new builds measured back to back with the same script. 4× CPU throttle, median of 3 per path; ranges in brackets. "Before" is `458a917`. The host was calm, except WizTree (about 5% CPU) and a game that was open but idle (0% CPU); Lighthouse benchmark index 1,490–1,770.

| | Before | After |
| --- | --- | --- |
| Lighthouse TBT (mobile, median of 3) | 50 ms | **26 ms** |
| Lighthouse LCP / CLS / Performance | 2.18 s / 0.000 / 98 | **2.10 s / 0.000 / 98** |
| Longest task during start-up, desktop: tap / flick / Tab / fallback | 201 / 180 / 229 / 207 ms | **63 / 54 / 58 / 62 ms** |
| Longest task during start-up, phone emulation: tap / flick / Tab / fallback | 219 / 213 / 203 / 201 ms | **60 / 63 / 68 / 51 ms** |
| Long-task time during start-up (sum), phone: tap / flick / Tab / fallback | 521 / 518 / 550 / 523 ms | **161 / 177 / 175 / 101 ms** |
| Input → 3D on screen, phone: tap / flick / Tab | 1.12 / 0.71 / 0.76 s | 1.88 / 1.57 / 1.09 s (slower, see below) |
| Fallback: load → 3D on screen, phone | 5.36 s | 5.54 s |
| Explore Projects tap, phone: click handled (event duration) | 96–152 ms | 96 ms |
| Lag~ max px, phone, tap path (start-up overlaps the scroll to #work) | 22–54 px | **0 px** |
| Glue max px | (no readout) | 0 px in all emulated runs |
| 3D chunks (gzip) | 246.5 kB (one chunk) | **247.9 kB** (three 186.7 + R3F 55.5 + scene 5.6 + stubs 0.2) |

Start paths in phone emulation (390×844 @3×, touch, 4×), from the overlay's own numbers:

| Path | Trigger | Scroll wait | Trigger → first 3D frame | Longest task |
| --- | --- | --- | --- | --- |
| First input = tap Explore Projects | `pointerdown:touch` | 788 ms (smooth scroll to #work) | 1.87 s | 57–63 ms |
| First input = fast flick (⚠ didn't actually scroll: see the Follow-up 2 correction) | `pointerdown:touch` | 503 ms | 1.58 s | 59–104 ms |
| Keyboard Tab | `keydown` | 0 | 1.15 s | 61–67 ms |
| No input | `fallback` (4 s) | 0 | 1.05 s | 51–55 ms |

**Tap navigation is immediate.** The hash changes 132–158 ms after the tap at 4× (phone), and the tap's own handler is short.

All fallback checks re-run on the final build: **PASS** for `?nowebgl`, WebGL disabled in the browser, OS reduced motion, the Motion toggle (0 frames while off), keyboard-only (skip link, focus rings, ≥ 24 px targets, CTA reaches #work), JS off, and 375 px with no horizontal scroll (3D and stand-in). Memory over 10 round trips: geometries 5 → 5, textures 3 → 3, 1 canvas mount, 1 canvas in the DOM, heap 8.3 → 10.4 MB (same warm-up shape as before).

### Not met, and what got worse

- **The target "no task over 50 ms on desktop at 4×" is not fully met.**
  - Typical worst task: 53–65 ms.
  - Busier moments: 80–130 ms.
  - What remains is mostly the **evaluation of the R3F chunk** (one module, 55 kB gzip, run as a single task: about 50–95 ms at 4×). It can't be split further while using R3F. Dropping R3F for plain three would remove most of it; that's the D4 trade-off, now with a number.
- **WebGL context creation sometimes spikes.** `getContext("webgl2")` usually takes about 6 ms, but 1 in 4–8 runs took 140–660 ms on this laptop (Intel UHD, headless). It's one synchronous call to the GPU process and can't be split. A worker/OffscreenCanvas probe didn't help: spikes were just as frequent with no probe at all. It also answered "yes" with WebGL disabled for the page, so it was dropped. The only way around this is rendering the scene in a worker (OffscreenCanvas), which is a big change. Watch the overlay's `LT start max` on the phone.
- **The 3D appears later**: +0.4 to +0.9 s after the first input, because the start now waits for scrolls to finish and the work is spread over more tasks (`compileAsync` also waits 50–450 ms for the GPU). The flat sheet is shown meanwhile, so nothing looks broken. It just turns 3D later.
- **Emulation can't reproduce the phone's 26 px trail**: glue and lag~ read 0 in every emulated run. The phone run with `?debug` is the real test of this fix.

### Phone test (this follow-up)

Production build on **http://192.168.1.5:4173/?debug** (same Wi-Fi; the laptop's address changed since the last run). Steps:

1. Load, wait 5 s without touching (fallback path).
2. Reload, first touch = tap Explore Projects.
3. Reload, first touch = a fast flick; then slow scroll + 3 hard flings.
4. Rotate, toggle Motion off/on, case study and back ×4, switch apps and back.
5. Screenshots: OS Reduce Motion, Data Saver, ?nowebgl.

After steps 1–3, pause for a second so the overlay is readable in the recording (trigger, `trig→3D`, `LT start max`, `glue`, `lag~`).

## What was built

| Part | Result |
| --- | --- |
| Step 0 | `reference/` committed (duplicate `Folio.tsx` removed). `--error` token `oklch(48% 0.17 27)` (≈ #A92321): 6.21:1 on paper, 6.83:1 on paper-raised; shadcn `destructive` + `aria-invalid` point at it, plus a `destructive` button variant. Node pinned (`engines >=22.22`, `.nvmrc` 22, host notes in README). |
| A. Hero | Real HTML per the v2 design at 1440 and 375: masthead nav, discipline badges (new shadcn-style `Badge` with swatch variants), `<h1>`, intro, CTAs, footer row. The `<h1>` is the LCP element (confirmed by Lighthouse). The sheet has its own lane: right column from `lg`, top-right above the headline on mobile. |
| A. Sheet | `app/three/scenes/FolioScene.tsx`: one PlaneGeometry sheet (22×30 segments), CanvasTexture cover ("ISSUE 01 · WEB DEVELOPER", "p. 01", rule, lime spot, ruled lines; decorative, canvas `aria-hidden`). Bent on the CPU: corner curl toward the pointer (desktop), slow idle breathe, scroll-driven bend on touch. Positioned from the DOM anchor's rect every frame. Everything is disposed through `dispose.ts`. |
| A. Stand-in | `SheetStandIn` (inline SVG) in the same anchor box. It shares its layout constants with the texture (`sheetLayout.ts`), so the crossfade lines up. It shows before the 3D, and permanently without WebGL or with motion off. The crossfade is an opacity change only (0 layout shift, measured). |
| A. Store | `app/lib/store.ts` ported from v1: anchors (document coords), pointer, `story` and `heroOut` progress. Read in `useFrame`, with no React renders per frame. |
| B. Transition | Desktop: ScrollTrigger (`scrub: true`, `ease: "none"`) tweens `store.story`. The sheet blends hero pose → K2 fan of four → each sheet tucked behind its spread, with an edge peeking into the gutter. Mobile: one sheet turns up and drifts out as the hero leaves. Nothing is pinned; scroll is native. Reduced motion or the toggle off: no 3D, no ScrollTrigger, stand-in only. |
| C. Loading/perf | The 3D loads after `load`, then first intent (pointer, wheel, scroll, touch, key) or 4 s, then an idle callback. It's skipped with Save-Data, no WebGL2, `?nowebgl`, or reduced motion. DPR is `[1, 1.5]`, and a governor drops it to 1 after 3 s under 45 fps. The frameloop runs only while the hero or Story is on screen, the tab is visible **and** something animates; otherwise it switches to `demand`, and scroll, pointer and resize request single frames. `?debug` overlay. |
| D. Lenis | `?lenis=1`, desktop + fine pointer + motion on only, on GSAP's ticker (`lagSmoothing(0)`), with `ScrollTrigger.update` on scroll. Lenis, its CSS and GSAP all load lazily. |

## Lighthouse (mobile preset, simulated throttling, 3 runs, median)

Production build. **How it's served matters a lot.** `npm run preview` (sirv) sends JS uncompressed over HTTP/1.1, which no real host does. I measured behind a local HTTP/2 + brotli server, the closest stand-in for Vercel/Cloudflare. The host's CPU benchmark index is listed because a game was running for part of the session and slowed the machine 3–4×.

| Run | Host benchmark | Performance | LCP | CLS | TBT | Targets met? |
| --- | --- | --- | --- | --- | --- | --- |
| **Final commit** (3D after intent), HTTP/2 + brotli | 654–1,123 | **96** | **2.26 s** | **0.000** | **83 ms** | ✅ all four |
| Same config at `1262ee7`, earlier calm-host run | 1,099–1,171 | 97 | 2.26 s | 0.001 | 58 ms | ✅ |
| Same, `?nowebgl` (no 3D at all) for comparison | 984–1,205 | 97 | 2.25 s | 0.001 | 23 ms | ✅ |
| `?eager3d`: 3D at first idle after `load` (the brief's literal rule) | 875–961 | 82 | 2.30 s | 0.001 | **579 ms** | ❌ TBT |
| Final commit while the game loaded the host | **365–442** | 77 | 2.18 s | 0.000 | 806 ms | ❌ TBT (hydration on a starved CPU; 3D not in the trace) |
| First attempt, sirv preview (uncompressed, HTTP/1.1) | 1,213–1,625 | 66 | 4.72 s | 0.001 | 274 ms | ❌ (artefact of the preview server) |

In every row with the 3D gated on intent, Lighthouse confirms the 3D chunk is not in the trace and the `<h1>` is the LCP element. One of the three final runs hit a load spike (benchmark 654, LCP 4.5 s); the median is unaffected. Under the game's load the same build kept LCP and CLS but lost TBT, from hydration alone. **Re-run on a Vercel/Cloudflare preview deploy (PageSpeed Insights) before signing off.** That is the real number.

What moved the numbers (all measured):

- **WebGL probe during hydration** (`getContext("webgl2")` in a `useEffect`) was a sync GPU round trip and cost about 300–700 ms TBT on its own. It now runs inside the deferred load callback.
- **3D boot inside the lab window** adds about 400–500 ms of blocking time at 4× CPU, in 4–6 tasks:
  - V8 compiling the 920 kB chunk
  - module evaluation
  - WebGL context creation
  - R3F mount
  - first program link

  Splitting the boot across idle callbacks made it worse (more tasks, each over 50 ms). Gating on intent keeps it off the load path, and is also better for real users: nothing heavy runs until the visitor does something.
- **Font swap shifts**: on desktop the intro paragraph re-wrapped when Inter arrived (CLS 0.046). Metric-matched local fallbacks (`size-adjust` / ascent / descent, measured in Chrome) fix it. With all web fonts blocked, the layout is now pixel-identical at 1440 and 375.

## Bundle

| Chunk | gzip | When |
| --- | --- | --- |
| Initial JS (entry, React, router, root, home, button/cn, …) | ≈ 137 kB | page load (same framework baseline as before the spike) |
| Root CSS | 11.1 kB | page load (render-blocking) |
| **`Scene` (three + R3F + scene code)** | **246.5 kB** (923 kB raw) | after intent + idle. **Budget 250 kB: met, with 3.5 kB to spare.** |
| `gsap` (core + ScrollTrigger) | 44.7 kB | after the scene mounts (and with Lenis) |
| `lenis` + CSS | 5.4 + 0.2 kB | only with `?lenis=1` |
| Drei | **0 kB**: not imported anywhere | |

## Desktop FPS while scrolling (wheel through hero → Story → spreads)

Headless Chrome on this laptop's GPU (Intel UHD, integrated). Calm host.

| Scenario | rAF fps | p95 frame | frames > 25 ms | sheet frames rendered | bend CPU / frame |
| --- | --- | --- | --- | --- | --- |
| Desktop 1440×900 | **60** | 16.8 ms | 0 / 379 | 344 / 379 (idles once settled) | 0.24 ms avg (4 sheets) |
| Desktop, 4× CPU throttle | 57.5 | 17.0 ms | 16 / 365 | 332 / 365 | 0.98 ms |
| Phone emulation 390×844 @3× (DPR capped 1.5), 4× CPU | 59.9 | 16.8 ms | 1 / 379 | 234 / 379 (demand after the sheet leaves) | 0.39 ms (1 sheet) |

Final commit, host at about 35% background load. Draw calls: **8** (4 sheets + 4 shadows); triangles **5,288**; 2 shader programs. While the game was loading the host earlier, unthrottled desktop still held 60 fps, but the 4×-throttled runs fell to 21–41 fps (the bend's CPU time rose 4.5× with the code unchanged). Read that as a sign the host was starved, not as a regression.

## Memory: `/` → `/work/aerosoft-studio` → `/`, ten times (client navigation, forced GC)

| | Before | Case-study page | After 10 trips |
| --- | --- | --- | --- |
| `renderer.info.memory.geometries` | 2 | 0 | **2** |
| `renderer.info.memory.textures` | 2 | 0 | **2** |
| Shader programs | 2 | 0 | 2 |
| Canvas mounts / canvases in DOM | 1 / 1 | 1 / 1 | **1 / 1** |
| JS heap | 8.01 MB | | 10.22 MB |

GPU resources are fully released when leaving the home page and recreated on return, with no growth. The JS heap grows about 2 MB of warm-up in the first trips, then plateaus. Over 30 trips: 8.05 → 10.30 (10) → 10.58 MB (30). The same shape without 3D: 3.11 → 4.42 → 4.55 MB. The residual (about 7 kB/trip on top of the baseline's ~6 kB/trip) is router history and scroll-restoration state. There is no leak.

(The debug overlay shows `geo 5 / tex 3` mid-transition. That's the 4 sheet geometries + the shared shadow quad, and cover + inner + shadow textures, uploaded once all four sheets are visible.)

## Fallbacks and accessibility (automated, production build)

| Check | Result |
| --- | --- |
| `?nowebgl`: no canvas, no 3D chunk requested, stand-in visible, links work | PASS |
| Browser with WebGL disabled (`--disable-webgl --disable-3d-apis`): same, no errors | PASS |
| Reduced motion (OS): no 3D requested, no scrub, stand-in static, no smooth anchor scroll | PASS |
| Motion toggle off at runtime: canvas hidden, stand-in back, **0 frames** rendered while scrolling; on again: 3D returns, still 1 canvas | PASS |
| Keyboard: skip link first, focus moves to `<main>`; every stop shows the 2px focus ring; targets ≥ 24 px; canvas never focused; CTAs reach their anchors | PASS |
| JS disabled: content, stand-in and plain links all present | PASS |
| 375 px: no horizontal scroll (with 3D at 5 scroll positions, and stand-in only) | PASS |
| Crossfade layout shift | 0 (only the `?debug` overlay itself shifts) |

## Lenis (D5): desktop, native vs `?lenis=1`

| Criterion | Native | Lenis |
| --- | --- | --- |
| Anchor: hero CTA `#work` | PASS | PASS |
| Anchor: CTA `#contact` | PASS | PASS |
| Anchor: nav link `/#work` (React Router) | PASS | PASS |
| Skip link → focus on `<main>`, main in view | PASS | PASS |
| Space / Shift+Space | PASS (0 → 787 → 0) | PASS (same) |
| PageDown / PageUp | PASS | PASS |
| ArrowDown / ArrowUp | PASS | PASS |
| Home / End | PASS (exact top / bottom) | PASS |
| Tab focus scrolls the focused element into view | PASS | PASS |
| ScrollTrigger progress = scroll position (max drift) | PASS (0.0002) | PASS (0.0002) |
| No jump at the start/end of the transition (max progress step / frame) | PASS (0.044) | PASS (0.012, smoother) |
| Sheet frame drawn with the current `scrollY` (stale frames) | PASS (0 / 185) | PASS (0 / 242) |
| Back restores position; next wheel continues from there; forward OK | PASS | PASS |

No failures, so D5 does not force dropping Lenis. Automation can't judge *feel* (trackpad momentum, mouse-wheel weight) and didn't cover find-in-page (Ctrl+F) jumps or middle-click autoscroll. Those are on your desktop checklist below.

## Compromises (and why)

1. **3D waits for intent, not just idle.** Idle-only loading puts about 0.4–0.5 s of boot work into the load window (TBT 579 ms median). Desktop visitors move the mouse almost immediately; on phones the 3D starts on the first touch or scroll, or after 4 s. The boot's own cost hasn't gone away: it's a short burst after the first interaction. Scrolling stays smooth during it (compositor), but a tap landing in that window could wait about 100–350 ms. Check this on the phone.
2. **Lighthouse is measured behind a local HTTP/2 + brotli server**, not `npm run preview`. The README now says so.
3. **Shading is baked into vertex colours on an unlit material**, from the bend's slope (no `computeVertexNormals`, no lights). The flat sheet shows the exact token colours, so the crossfade doesn't shift colour. This cut the bend from 1.9 to 0.3 ms per frame.
4. **The fan (K2) is posed in viewport coordinates** (as in v1), so for part of the scroll the moving sheets pass behind the hero footer row and the Story caption. At rest, no text sits on a sheet. In Story the sheets rest behind the opaque spreads, keep their 3:4 shape (stretching distorted the print) and show only an edge in the gutter.
5. **Stand-in vs 3D corner:** the stand-in has a static folded corner; the 3D sheet curls. The 3D pose adds the camera's line-of-sight angle so its turn matches the CSS perspective. Outline and print line up within about 15 px.
6. **Mobile nav:** links wrap to a second row instead of the design's MENU button, so navigation works without JS. The menu belongs to the core build.
7. **The canvas is fixed and sized to `lvh`** (no buffer resize when the URL bar moves). Native scroll is composited off the main thread, so on a phone the sheet *could* trail the text by a frame during a fling. Desktop measured 0 stale frames. This is the main thing to watch on the phone.
8. **Tablets under 1024 px** get the mobile (single-sheet) behaviour.
9. `THREE.Clock` deprecation warning in the console comes from R3F 9.8 itself. It's harmless.
10. Font fallbacks use `local()` Arial / Times New Roman / Courier New. Android has none of these, so there the preload (serif) and normal swap apply. Watch for a re-wrap on a slow connection.

## Recommendations

- **D4: keep React Three Fiber. Yes.** The scene fits the budget (246.5 kB gzip with zero Drei), the render loop is cheap (8 calls, 5.3k triangles, 0.3 ms CPU bend), and the persistent canvas plus route-scoped scenes dispose cleanly (memory flat). R3F's own cost is the reconciler work in the mount task. With the intent gate it no longer touches load metrics, and plain three.js would save perhaps 40–50 kB and part of one task while giving up the component model. Keep Drei out unless a specific piece earns its place.
- **D5: Lenis: yes, desktop-only, pending your two-minute feel check.** It passed every criterion, and it made progress steps smoother (0.012 vs 0.044 per frame). But native scroll is already perfectly in sync, so Lenis is pure polish: 5.4 kB plus a ticker, and nothing depends on it. If it doesn't feel clearly better on your mouse and trackpad, drop it.
- **O7: CPU bend, no shader.** After removing `computeVertexNormals` (1.9 → 0.3 ms) the bend costs 0.24 ms per frame for four sheets (about 1 ms at 4× CPU) and 0.39 ms for the single mobile sheet at 4×. Profiling shows the CPU path is not a bottleneck, so `onBeforeCompile` isn't needed (no new skill introduced).
- Before the core build:
  - Re-run Lighthouse on a deploy preview.
  - Decide whether the mobile hero needs the 3D at all if the phone test shows tap delay after the first touch. The stand-in plus a CSS scroll-driven animation would be the zero-JS fallback.

## Phone test checklist (for you)

Serve: the production build is on **http://192.168.1.126:4173/** (same Wi-Fi). If the phone can't reach it, allow Node through Windows Firewall for private networks. The preview server is uncompressed, which is fine for feel but not for load timing. Add `?debug` for the overlay. Note the phone model and browser (O15: a mid-range Android is the honest benchmark; also an iPhone if you have one).

1. **First paint:** headline and paper sheet appear at once; nothing jumps when fonts load.
2. **Crossfade:** after your first touch or scroll (or about 4 s), the flat sheet turns into the 3D sheet in place, with no jump, size change or colour change. Overlay shows `canvas×1`.
3. **Tap delay:** right after that first touch, tap "Explore Projects". Does it respond immediately, or does it hang noticeably? (This is the boot burst, compromise 1.)
4. **Idle:** hands off for 10 s. The sheet's corner breathes slowly, and nothing overlaps the text.
5. **Slow drag:** scroll the hero slowly. The sheet must stay glued to its spot above the headline (no swimming or trailing), bend and turn upward, then leave.
6. **Fling:** flick fast down and back up. Look for the sheet lagging behind the text or flickering. This is the key risk.
7. **Overlay while scrolling the hero:** fps ≥ 50, `dpr 1.5` (if it reads 1, the governor kicked in, so note it). After the sheet has left, `loop demand`.
8. **Rotate** to landscape and back: the sheet re-anchors to its lane.
9. **Motion toggle:** tap "Motion: On". The flat sheet is back instantly. Tap again and the 3D returns.
10. **Navigate:** Work → a case study → back to home, 3–4 times. No blank or white canvas, still `canvas×1`, scroll position restored.
11. **App switch:** go to another app for 10 s and come back. The sheet still renders and the phone isn't warm.
12. **Battery saver / Data Saver** (Android Chrome "Lite mode" / `saveData`): with Data Saver on, the 3D should never load.
13. **OS "Reduce motion" on:** flat sheet only, nothing animates.
14. **`?nowebgl`:** flat sheet only, and everything works.
15. **Desktop, for D5 (Lenis)**, on your own machine at `/?lenis=1`: mouse wheel and trackpad feel, Ctrl+F jump to a word far down, middle-click autoscroll. Keep or drop?

## Spike-only code (remove or keep on sign-off)

_Resolved 2026-10-19: see `SPIKE-SIGNOFF.md`, "Spike code at close"._

- `?debug` overlay (`DebugOverlay.tsx`, sticky via sessionStorage) + `window.__folio` / `window.__folioBoot`, the `boot` record, `longTasks`, step timing and the `now` step log (`boot.ts`), and `store.anchors.headline`. Keep the step/yield structure, the bounded waits, the watchdog and the canvas slot.
- `debugStats`
- `?nowebgl` / `?lenis` / `?eager3d` flags (`app/lib/flags.ts`)
- `performance.mark("folio:*")` boot timeline
- `SpikeLenis` (`app/lib/lenis.tsx`) and its `html.lenis` CSS rule
- The Story scaffold (`app/sections/Story.tsx`, placeholder text)
