// Accessibility (Stage 7 area 4): axe-core (WCAG 2.0 / 2.1 / 2.2 A + AA and
// best practices) on every prerendered route and the 404, at 1440 and 375,
// after scrolling through so entrances have settled; reduced motion at 1440;
// home with Motion off, the certificate dialog open, the phone menu
// open and JS off; a note on a phone with "On this page" open. Reflow:
// no horizontal page scroll at 320 px and at 640 px (200% zoom on 1280).
// axe is injected with the page CSP bypassed (the injection only). Run with
// `npm run check`.
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import puppeteer from "puppeteer-core"

const here = path.dirname(fileURLToPath(import.meta.url))
const client = path.resolve(here, "../../build/client")
const axeSource = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8")
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)

// Every prerendered page (dir/index.html → /dir/), plus a URL that 404s.
function routes(dir = client, prefix = "/") {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isFile() && e.name === "index.html") out.push(prefix)
    if (e.isDirectory() && !["assets", "images", "brand", "cv"].includes(e.name)) out.push(...routes(path.join(dir, e.name), `${prefix}${e.name}/`))
  }
  return out
}
const pages = [...routes().sort(), "/no-such-page/"]

const b = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })

async function open(url, { width = 1440, height = 900, reduced = false, js = true } = {}) {
  const p = await b.newPage()
  await p.setBypassCSP(true)
  await p.setViewport({ width, height, isMobile: width < 768, hasTouch: width < 768 })
  if (reduced) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  if (!js) {
    // "JS off" as the visitor gets it: the HTML without its scripts. (Disabling
    // JS in the browser would also stop axe, which needs timers.)
    await p.setRequestInterception(true)
    p.on("request", (r) => {
      if (r.resourceType() === "script") return r.abort()
      if (r.resourceType() !== "document") return r.continue()
      // The same file the server sends (it speaks HTTP/2 only, so no fetch() here).
      const file = path.join(client, new URL(r.url()).pathname, "index.html")
      const html = fs.readFileSync(file, "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<link rel="modulepreload"[^>]*>/g, "")
      r.respond({ status: 200, contentType: "text/html; charset=utf-8", body: html })
    })
  }
  if (process.env.A11Y_VERBOSE) process.stderr.write(`  a11y: ${url} @${width}${reduced ? " reduced" : ""}${js ? "" : " no-js"}\n`)
  await p.goto(`${base}${url}`, { waitUntil: "networkidle0" })
  // 404.html ships without scripts (react-router.config.ts), so there's nothing to wait for.
  if (js && (await p.$("script[type=module]"))) await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 })
  return p
}

// Scroll to the end and back in steps so every rise-in / print-in has run and settled.
async function settle(p) {
  await p.evaluate(async () => {
    const step = innerHeight * 0.6
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" })
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo({ top: 0, behavior: "instant" })
  })
  await sleep(1200)
}

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]

async function axe(p, context = null) {
  // With JS off the page can't run scripts, so evaluate in an isolated world instead.
  return p.evaluate(
    async (src, tags, context) => {
      if (!window.axe) (0, eval)(src)
      const r = await window.axe.run(context ?? document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations", "incomplete"] })
      const node = (n) => `${n.target.join(" ")}${n.any?.[0]?.message ? ` (${n.any[0].message.slice(0, 120)})` : ""}`
      return {
        violations: r.violations.map((v) => `${v.id} [${v.impact}] ×${v.nodes.length}: ${v.nodes.slice(0, 3).map(node).join(" | ")}`),
        incomplete: r.incomplete.map((v) => `${v.id} ×${v.nodes.length}: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`),
      }
    },
    axeSource,
    tags,
    context
  )
}

const incompleteSeen = new Map()
function report(name, r) {
  ok(`axe ${name}`, r.violations.length === 0, r.violations.length ? r.violations.join(" ;; ") : "")
  for (const i of r.incomplete) {
    const id = i.split(" ×")[0]
    const seen = incompleteSeen.get(id) ?? { runs: 0, example: i }
    incompleteSeen.set(id, { runs: seen.runs + 1, example: seen.example })
  }
}

// 1. Every route at 1440 and 375, settled; reduced motion at 1440.
for (const url of pages) {
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const p = await open(url, vp)
    await settle(p)
    report(`${url} @${vp.width}`, await axe(p))
    await p.close()
  }
  const p = await open(url, { reduced: true })
  report(`${url} @1440 reduced motion`, await axe(p))
  await p.close()
}

// 2. Home in other states.
{
  let p = await open("/")
  await p.click('button[aria-pressed]') // Motion toggle → off
  await sleep(300)
  const off = await p.evaluate(() => document.documentElement.dataset.motion)
  await settle(p)
  report(`/ Motion off (data-motion=${off}) @1440`, await axe(p))
  await p.close()

  p = await open("/about/")
  await p.evaluate(() => document.querySelector("#certificates")?.scrollIntoView({ block: "center", behavior: "instant" }))
  await sleep(800)
  await p.click("#certificates a[href$='.webp']")
  await p.waitForSelector('[role="dialog"]', { visible: true, timeout: 5000 })
  await sleep(500)
  report("/about/ certificate dialog open @1440", await axe(p))
  await p.close()

  p = await open("/", { width: 375, height: 812 })
  const toggle = await p.$("header button[aria-expanded]")
  await toggle?.tap()
  await sleep(600)
  const expanded = await p.evaluate(() => document.querySelector("header button[aria-expanded]")?.getAttribute("aria-expanded"))
  report(`/ phone menu open (aria-expanded=${expanded}) @375`, await axe(p))
  await p.close()

  p = await open("/", { js: false })
  report("/ JS off @1440", await axe(p))
  await p.close()
}

// 3. A note on a phone with "On this page" open.
{
  const note = pages.find((u) => /^\/notes\/[^/]+\/$/.test(u))
  if (note) {
    const p = await open(note, { width: 375, height: 812 })
    await p.tap("main details summary").catch(() => {})
    await sleep(300)
    report(`${note} @375, On this page open`, await axe(p))
    await p.close()
  }
}

// 4. Keyboard on every page (1440 and 375): the skip link is first; every Tab
// stop shows a focus indicator, isn't entirely hidden behind the sticky
// header (2.4.11) and is at least 24 px (2.5.8; inline links in a sentence are exempt).
for (const url of pages) {
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const p = await open(url, vp)
    await settle(p)
    await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
    const stops = []
    for (let i = 0; i < 200; i++) {
      await p.keyboard.press("Tab")
      await sleep(40)
      const s = await p.evaluate(() => {
        const el = document.activeElement
        if (!el || el === document.body) return null
        const hasRing = (n) => {
          const s = getComputedStyle(n)
          return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== "none"
        }
        // A stretched link (::after absolute, inset 0) is as big as its positioned ancestor,
        // and that card / row draws the ring (cv-link-ring, wr-row: `:has(a:focus-visible)`).
        let target = el
        const after = getComputedStyle(el, "::after")
        if (after.position === "absolute" && after.content !== "none" && after.top === "0px" && after.left === "0px") {
          let a = el.parentElement
          while (a && getComputedStyle(a).position === "static") a = a.parentElement
          if (a) target = a
        }
        let ringed = hasRing(el)
        for (let a = el.parentElement, n = 0; !ringed && a && n < 5; a = a.parentElement, n++) ringed = a.matches(":has(a:focus-visible)") && hasRing(a)
        const r = target.getBoundingClientRect()
        const header = document.querySelector("header")
        const hb = header && getComputedStyle(header).position.match(/sticky|fixed/) ? header.getBoundingClientRect().bottom : 0
        const inline = el.tagName === "A" && getComputedStyle(el).display === "inline" && el.closest("p, li")
        return {
          key: el.outerHTML.slice(0, 80),
          label: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30),
          ring: ringed,
          hidden: r.bottom <= hb && r.top >= 0,
          small: !inline && (r.width < 23.99 || r.height < 23.99) && !(el.tagName === "A" && el.classList.contains("sr-only")),
          w: +r.width.toFixed(1),
          h: +r.height.toFixed(1),
        }
      })
      if (!s) continue
      if (stops.length && s.key === stops[0].key) break // wrapped
      stops.push(s)
    }
    const first = stops[0]?.label ?? ""
    const noRing = stops.filter((s) => !s.ring).map((s) => s.label)
    const hidden = stops.filter((s) => s.hidden).map((s) => s.label)
    const small = stops.filter((s) => s.small).map((s) => `${s.label} ${s.w}×${s.h}`)
    ok(
      `Keyboard ${url} @${vp.width}: skip link first, ${stops.length} stops with a focus ring, none hidden under the header, targets ≥ 24 px`,
      /skip/i.test(first) && !noRing.length && !hidden.length && !small.length,
      [`first: ${first}`, noRing.length && `no ring: ${noRing.join(", ")}`, hidden.length && `under header: ${hidden.join(", ")}`, small.length && `small: ${small.join(", ")}`].filter(Boolean).join(" · ")
    )
    await p.close()
  }
}

// 5. Reflow (WCAG 1.4.10): no horizontal page scroll at 320 px, or at 640 px (200% zoom on a 1280 px window).
for (const width of [320, 640]) {
  const wide = []
  for (const url of pages) {
    const p = await open(url, { width, height: 800 })
    await settle(p)
    const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (o > 0) wide.push(`${url} +${o}px`)
    await p.close()
  }
  ok(`Reflow at ${width} px: no horizontal page scroll on ${pages.length} pages`, wide.length === 0, wide.join(", "))
}

await b.close()
if (incompleteSeen.size)
  results.push(`INFO  axe "needs review" (not failures): ${[...incompleteSeen].map(([id, s]) => `${s.runs} runs, e.g. ${s.example}`).join(" ;; ")}`)
console.log(results.join("\n"))
