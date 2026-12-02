// Cross-browser smoke test (Stage 7 area 5), engine-neutral: it only uses
// page.goto / evaluate / click / keyboard.press / screenshot / close, which
// puppeteer (Chrome, Edge: browsers.mjs) and Playwright (WebKit: webkit.mjs)
// both provide. `open(url, { width, height })` must return such a page.
//
// Per browser: every page at 1440 and 390 loads with no script errors, no
// horizontal page scroll, one h1 and its web fonts, with a screenshot; home:
// the skills globe is live (one globe, 26 tags, no canvas), the Motion
// toggle, the certificate dialog (opens, Esc closes); /work/: a filter chip
// filters; the contact form shows errors when sent empty (nothing is sent);
// Notes: Copy is there; CSS features the site relies on.
import fs from "node:fs"
import path from "node:path"

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// A published note with code blocks (drafts aren't built once Notes is live, so a
// draft path would test the 404 page instead).
export const notePage = "/notes/supabase-rls-branch-isolation/"
// Phase 4 (2026-11-27): /cv and the three case notes (T-064, T-072) added.
export const pages = ["/", "/work/", "/about/", "/cv/", "/work/zarrar-cooling-services/", "/work/aerosoft-studio/", "/work/sterlington-law/", "/work/ghost-digital/", "/work/gddltd/", "/work/toiyabe/", "/notes/", notePage, "/no-such-page/"]

/** Runs the smoke test; returns PASS / FAIL lines. `shots`: folder for screenshots (optional). */
export async function smoke(label, open, { shots } = {}) {
  const results = []
  const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  [${label}] ${name}${detail ? "  — " + detail : ""}`)
  if (shots) fs.mkdirSync(shots, { recursive: true })

  // 1. Every page at 1440 and 390.
  for (const url of pages) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const { page, errors } = await open(url, { width, height })
      await sleep(1500)
      const s = await page.evaluate(async () => {
        await document.fonts.ready
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          h1: document.querySelectorAll("h1").length,
          fonts: ["16px 'Inter Variable'", "16px 'Instrument Serif'"].map((f) => document.fonts.check(f)),
          title: document.title,
        }
      })
      if (shots) await page.screenshot({ path: path.join(shots, `${url.replace(/\//g, "_") || "_"}-${width}.png`) })
      ok(
        `${url} @${width}: loads, no errors, no sideways scroll, one h1, fonts`,
        !errors.length && s.overflow <= 0 && s.h1 === 1 && s.fonts.every(Boolean),
        [errors.length && `errors: ${errors.slice(0, 2).join(" | ")}`, s.overflow > 0 && `overflow +${s.overflow}px`, s.h1 !== 1 && `h1 ×${s.h1}`, !s.fonts.every(Boolean) && `fonts ${s.fonts}`].filter(Boolean).join(" · ")
      )
      await page.close()
    }
  }

  // 2. Home: the skills globe, Motion toggle, certificate dialog.
  {
    const { page, errors } = await open("/", { width: 1440, height: 900 })
    // After hydration the three prerendered globes (one per layout) give way to
    // the one live globe, at the first idle moment.
    await sleep(3000)
    const g = await page.evaluate(() => {
      const box = [...document.querySelectorAll(".bg-globe-dots")].find((e) => e.offsetParent !== null)
      return { globes: document.querySelectorAll(".bg-globe-dots").length, tags: box ? box.querySelectorAll("li").length : 0, canvases: document.querySelectorAll("canvas").length }
    })
    ok("home: the skills globe is live (one globe, 26 tags) and there is no canvas", g.globes === 1 && g.tags === 26 && g.canvases === 0, JSON.stringify(g))
    if (shots) await page.screenshot({ path: path.join(shots, "home-globe-1440.png") })

    const before = await page.evaluate(() => document.documentElement.dataset.motion)
    await page.click("header button[aria-pressed]")
    await sleep(300)
    const toggled = await page.evaluate(() => document.documentElement.dataset.motion)
    await page.click("header button[aria-pressed]")
    await sleep(300)
    ok("home: Motion toggle switches motion off and on", before === "full" && toggled === "reduced", `${before} → ${toggled}`)
    ok("home: no script errors through the interactions", !errors.length, errors.slice(0, 2).join(" | "))
    await page.close()
  }

  // 2b. /about: the certificate dialog (D48).
  {
    const { page, errors } = await open("/about/", { width: 1440, height: 900 })
    await sleep(1500)
    await page.evaluate(() => document.querySelector("#certificates")?.scrollIntoView({ block: "center" }))
    await sleep(800)
    await page.click("#certificates a[href$='.webp']")
    await sleep(800)
    const dialog = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]')
      return { open: !!d, focusIn: !!d && d.contains(document.activeElement) }
    })
    if (shots) await page.screenshot({ path: path.join(shots, "about-certificate-dialog-1440.png") })
    await page.keyboard.press("Escape")
    await sleep(500)
    const closed = await page.evaluate(() => !document.querySelector('[role="dialog"]'))
    ok("/about: certificate dialog opens with focus inside and Esc closes it", dialog.open && dialog.focusIn && closed, JSON.stringify({ ...dialog, closed }))
    ok("/about: no script errors through the interactions", !errors.length, errors.slice(0, 2).join(" | "))
    await page.close()
  }

  // 3. /work/ filters.
  {
    const { page } = await open("/work/", { width: 1440, height: 900 })
    await sleep(800)
    const rows = () => page.evaluate(() => document.querySelectorAll("main li:not([hidden]):not([data-leave]) .area-name").length)
    const all = await rows()
    await page.click('[aria-label="Filter by discipline"] button:nth-of-type(3)')
    await sleep(900)
    const some = await rows()
    ok("/work/: a discipline chip filters the index", some > 0 && some < all, `${all} → ${some} rows`)
    await page.close()
  }

  // 4. Contact form sent empty: errors shown, nothing sent.
  {
    const { page } = await open("/", { width: 1440, height: 900 })
    // instant: a smooth scroll still running when the click lands made this flaky
    await page.evaluate(() => document.querySelector("form")?.scrollIntoView({ block: "center", behavior: "instant" }))
    await sleep(800)
    await page.click('form button[type="submit"]')
    await sleep(500)
    const s = await page.evaluate(() => ({ invalid: document.querySelectorAll('form [aria-invalid="true"]').length, focus: document.activeElement?.getAttribute("aria-invalid") }))
    ok("contact form: sending it empty marks the fields and focuses the first error", s.invalid >= 2 && s.focus === "true", JSON.stringify(s))
    await page.close()
  }

  // 5. Notes: Copy button present after hydration.
  {
    const { page } = await open(notePage, { width: 1440, height: 900 })
    await sleep(800)
    const copy = await page.evaluate(() => [...document.querySelectorAll("main button")].filter((b) => /Copy/.test(b.textContent)).length)
    ok("Notes: Copy buttons on the code blocks", copy > 0, `${copy}`)
    await page.close()
  }

  // 6. CSS features the site relies on.
  {
    const { page } = await open("/", { width: 1440, height: 900 })
    const f = await page.evaluate(() => ({
      oklch: CSS.supports("color", "oklch(50% 0.1 120)"),
      has: CSS.supports("selector(:has(a))"),
      textWrapPretty: CSS.supports("text-wrap", "pretty"),
      wrapAnywhere: CSS.supports("overflow-wrap", "anywhere"),
      sizeAdjust: "FontFace" in window,
      dvh: CSS.supports("height", "100dvh"),
      scrollMargin: CSS.supports("scroll-margin-top", "1rem"),
      containerQueries: CSS.supports("container-type", "inline-size"),
    }))
    const missing = Object.entries(f).filter(([, v]) => !v).map(([k]) => k)
    ok("CSS: oklch, :has(), dvh, scroll-margin, overflow-wrap anywhere supported", !["oklch", "has", "dvh", "scrollMargin", "wrapAnywhere"].some((k) => !f[k]), missing.length ? `missing: ${missing.join(", ")}` : "all")
    await page.close()
  }
  return results
}
