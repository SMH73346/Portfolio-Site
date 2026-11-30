// Notes in the browser (T-019; D36): the index and every visible note, in
// whichever state the build is in (hidden or live). The index: rows on
// screen at load at rest, rows below the fold rise in and end at rest; with
// reduced motion everything is at rest. A note: the code block's Copy button
// copies and announces "Copied", its <pre> and any table region take
// keyboard focus with the 2px ring, "On this page" marks the section being
// read and its links land on their headings (lg) and opens as <details>
// (phone, 44px links); no horizontal page scroll at 375; no visible canvas;
// no console errors. Run with `npm run check`.
import path from "node:path"
import { fileURLToPath } from "node:url"
import puppeteer from "puppeteer-core"

import { visible } from "../../app/content/notesModel.ts"
import { readNotes } from "../notes/source.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)

const shown = visible(readNotes(path.resolve(here, "../../app/content/notes")))
const pages = ["/notes/", ...shown.map((n) => `/notes/${n.slug}/`)]
const b = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })
await b.defaultBrowserContext().overridePermissions(base, ["clipboard-read", "clipboard-write", "clipboard-sanitized-write"])

async function open(url, vp = { width: 1440, height: 900 }, reduced = false) {
  const p = await b.newPage()
  await p.setViewport(vp)
  if (reduced) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  await p.goto(`${base}${url}`, { waitUntil: "networkidle0" })
  await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 })
  await sleep(300)
  return { p, errors }
}

// 1. Every Notes page at 375: no horizontal scroll, no visible canvas, no console errors.
{
  const bad = []
  for (const url of pages) {
    const { p, errors } = await open(url, { width: 375, height: 812, isMobile: true, hasTouch: true })
    const s = await p.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      canvas: [...document.querySelectorAll("canvas")].filter((c) => getComputedStyle(c.closest("[data-canvas-host]") ?? c).visibility !== "hidden" && c.getBoundingClientRect().width > 0).length,
    }))
    if (s.overflow > 0 || s.canvas || errors.length) bad.push(`${url} ${JSON.stringify({ ...s, errors: errors.length })}`)
    await p.close()
  }
  ok("Notes at 375: no horizontal scroll, no visible canvas, no console errors", bad.length === 0, bad.join("; ") || `${pages.length} pages`)
}

// 2. Index motion: on-screen rows at rest at load, rows below the fold rise in and end at rest; reduced motion at rest.
{
  const { p } = await open("/notes/", { width: 1440, height: 700 })
  const atLoad = await p.evaluate(() => [...document.querySelectorAll("main ol > li")].map((li) => ({ inview: li.dataset.inview ?? null, below: li.getBoundingClientRect().top >= innerHeight })))
  const restOnScreen = atLoad.filter((r) => !r.below).every((r) => r.inview === null)
  const waitingBelow = atLoad.filter((r) => r.below).every((r) => r.inview === "false")
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 300) {
      window.scrollTo({ top: y, behavior: "instant" })
      await new Promise((r) => setTimeout(r, 120))
    }
  })
  await sleep(800)
  const after = await p.evaluate(() => [...document.querySelectorAll("main ol > li")].every((li) => getComputedStyle(li).opacity === "1" && ["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(getComputedStyle(li).transform)))
  ok("Notes index: rows on screen at rest, rows below the fold rise in and end at rest", restOnScreen && waitingBelow && after, `${atLoad.length} rows, ${atLoad.filter((r) => r.below).length} below the fold`)
  await p.close()
  const r = await open("/notes/", { width: 1440, height: 700 }, true)
  const rest = await r.p.evaluate(() => [...document.querySelectorAll("main ol > li")].every((li) => !li.dataset.inview && getComputedStyle(li).opacity === "1"))
  ok("Notes index, reduced motion: every row at rest", rest)
  await r.p.close()
}

// 3. A note with a code block: Copy copies and announces; <pre> and table regions take keyboard focus.
{
  let tested = null
  for (const url of pages.slice(1)) {
    const { p } = await open(url)
    if (!(await p.$("main pre"))) {
      await p.close()
      continue
    }
    tested = url
    const btn = await p.$('main button[aria-label^="Copy code"]')
    await btn?.click()
    await sleep(300)
    const s = await p.evaluate(async () => ({
      label: document.querySelector('main button[aria-label^="Copy code"]')?.textContent,
      status: [...document.querySelectorAll('main [role="status"]')].map((x) => x.textContent).find((t) => /^Copied/.test(t)) ?? "",
      clip: (await navigator.clipboard.readText().catch(() => "")).replace(/\r/g, ""),
      code: document.querySelector("main pre").textContent,
    }))
    ok(`Notes code block (${url}): Copy copies the code and announces "Copied"`, s.label === "Copied" && /^Copied/.test(s.status) && s.clip === s.code, `${s.label} / ${s.status}`)
    // Keyboard: Tab until the <pre> and any table region, each with the 2px ring.
    await p.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : null))
    await p.evaluate(() => window.scrollTo(0, 0))
    const rings = {}
    for (let i = 0; i < 80; i++) {
      await p.keyboard.press("Tab")
      const f = await p.evaluate(() => {
        const el = document.activeElement
        const kind = el.tagName === "PRE" ? "pre" : el.getAttribute("role") === "region" ? "table" : null
        return kind ? [kind, `${getComputedStyle(el).outlineStyle} ${getComputedStyle(el).outlineWidth}`] : el.textContent?.startsWith("Work with me") ? ["end", ""] : null
      })
      if (!f) continue
      if (f[0] === "end") break
      rings[f[0]] ??= f[1]
    }
    const tables = await p.evaluate(() => document.querySelectorAll('main [role="region"]:has(table)').length)
    ok(
      `Notes keyboard (${url}): code ${tables ? "and table regions take" : "takes"} focus with the 2px ring`,
      rings.pre === "solid 2px" && (!tables || rings.table === "solid 2px"),
      JSON.stringify(rings),
    )
    if (tables) {
      const t = await p.evaluate(() => { const r = document.querySelector('main [role="region"]:has(table)'); const id = r.getAttribute("aria-labelledby"); return { named: !!(id && document.getElementById(id)?.textContent) || !!r.getAttribute("aria-label"), caption: !!r.querySelector("caption"), scopes: [...r.querySelectorAll("thead th")].every((th) => th.getAttribute("scope") === "col") } })
      ok(`Notes table (${url}): a named region with caption and scope="col" headers`, t.named && t.caption && t.scopes, JSON.stringify(t))
    }
    await p.close()
    break
  }
  if (!tested) ok("Notes code block: no visible note has one yet", true, "skipped")
}

// 4. "On this page": lg marks the section being read and its links land on the headings; phone <details> with 44px links.
{
  const url = pages.slice(1).find(() => true)
  if (url) {
    const { p } = await open(url)
    const ids = await p.evaluate(() => [...document.querySelectorAll('nav[aria-label="On this page"] a')].slice(0, 99).map((a) => a.getAttribute("href").slice(1)).filter((v, i, a) => a.indexOf(v) === i))
    let marks = 0
    for (const id of ids) {
      await p.evaluate((id) => window.scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY - 100, behavior: "instant" }), id)
      await sleep(400)
      if ((await p.evaluate(() => document.querySelector('nav[aria-label="On this page"] a[aria-current]')?.getAttribute("href"))) === `#${id}`) marks++
    }
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    let landed = null
    if (ids.length) {
      await p.click(`nav[aria-label="On this page"] a[href="#${ids[ids.length - 1]}"]`)
      // Smooth scroll: wait until scrollY holds still (a long note takes more than a fixed delay).
      for (let last = -1, t = 0; t < 40; t++) {
        await sleep(150)
        const y = await p.evaluate(() => scrollY)
        if (y === last) break
        last = y
      }
      // The last heading may sit low when the page can't scroll further; then it must at least be in view.
      landed = await p.evaluate((id) => {
        const top = document.getElementById(id).getBoundingClientRect().top
        const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
        return { top: Math.round(top), ok: top >= 0 && (top < 120 || (atEnd && top < innerHeight)) }
      }, ids[ids.length - 1])
    }
    ok(`Notes On this page (${url}): marks each section while reading; links land on the heading`, ids.length === 0 || (marks === ids.length && landed?.ok), `${marks}/${ids.length} marked, last link landed at ${landed?.top}px`)
    await p.close()
    const m = await open(url, { width: 375, height: 812, isMobile: true, hasTouch: true })
    if (ids.length) {
      const closed = await m.p.evaluate(() => !document.querySelector("main details").open)
      await m.p.tap("main details summary")
      await sleep(300)
      const s = await m.p.evaluate(() => ({ open: document.querySelector("main details").open, heights: [...document.querySelectorAll("main details a")].map((a) => Math.round(a.getBoundingClientRect().height)) }))
      ok(`Notes On this page, phone (${url}): a closed <details> that opens, 44px links`, closed && s.open && s.heights.every((h) => h >= 44), JSON.stringify(s))
    }
    await m.p.close()
  }
}

await b.close()
console.log(results.join("\n"))
