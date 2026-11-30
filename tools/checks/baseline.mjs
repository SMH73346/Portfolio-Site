// Review Phase 0 baseline (T-048b, docs/project-memory/review-plan/phase-0-verify.md).
// Measures only; asserts nothing. Not part of `npm run check`.
//
//   npm run build          then  BASELINE_ONLY=fonts node tools/checks/run.mjs baseline.mjs
//   npm run build:qa       then  node tools/checks/run.mjs baseline.mjs
//
// BASELINE_ONLY: comma list of parts (fonts, globe, heights, workcard, small, headings, alt, shots).
// Default: every part except fonts (fonts are measured on the production build).
// Writes JSON to build/baseline/<part>.json and screenshots to
// docs/project-memory/review-plan/baseline/ (BASELINE_SHOTS to change it).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import puppeteer from "puppeteer-core"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const outDir = path.join(repo, "build/baseline")
const shotDir = process.env.BASELINE_SHOTS || path.join(repo, "docs/project-memory/review-plan/baseline")
const all = ["globe", "heights", "workcard", "small", "headings", "alt", "shots"]
const parts = process.env.BASELINE_ONLY ? process.env.BASELINE_ONLY.split(",") : all
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
fs.mkdirSync(outDir, { recursive: true })
const save = (name, data) => {
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(data, null, 2))
  console.log(`${name}: written build/baseline/${name}.json`)
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors", "--hide-scrollbars"] })

async function open(url, width, height, { js = true } = {}) {
  const p = await browser.newPage()
  await p.setJavaScriptEnabled(js)
  await p.setViewport({ width, height })
  await p.goto(url, { waitUntil: "networkidle0" })
  return p
}
// Scroll to the bottom and back so every once-only entrance has played and lazy images loaded.
async function settle(p) {
  await p.evaluate(async () => {
    const step = innerHeight * 0.6
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    scrollTo(0, 0)
  })
  await sleep(1500)
}
async function pages() {
  const p = await open(`${base}/sitemap.xml`, 800, 600)
  const xml = await p.evaluate(() => document.documentElement.textContent)
  await p.close()
  return [...xml.matchAll(/<loc>https?:\/\/[^/<\s]+(\/[^<\s]*)<\/loc>/g)].map((m) => m[1])
}

// 2. Fonts the page requests (run on the production build).
if (parts.includes("fonts")) {
  const out = {}
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await browser.newPage()
    await p.setViewport({ width: w, height: h })
    const fonts = []
    p.on("response", async (r) => {
      if (r.request().resourceType() === "font") fonts.push({ url: r.url().replace(base, ""), status: r.status(), bytes: Number(r.headers()["content-length"] || 0) || (await r.buffer().catch(() => Buffer.alloc(0))).length })
    })
    await p.goto(`${base}/`, { waitUntil: "networkidle0" })
    await settle(p)
    const faces = await p.evaluate(() => {
      const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family} ${f.weight} ${f.style}`)
      const declared = [...new Set([...document.fonts].map((f) => f.family.replace(/"/g, "")))]
      const preloads = [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => l.getAttribute("href"))
      const used = [...new Set([...document.querySelectorAll("body *")].map((e) => getComputedStyle(e).fontFamily.split(",")[0].trim().replace(/"/g, "")))]
      return { declared, loaded, preloads, firstFamilyInUse: used }
    })
    out[`${w}x${h}`] = { requests: fonts, ...faces }
    await p.close()
  }
  save("fonts", out)
}

// 3. Globe overlap: __globeCheck() (the rotation sweep) at the start and after 30 s,
// plus the live DOM: every 250 ms, the worst overlap between full-style tags
// (layer opacity 1: front band, not yielded) and between any two visible tags.
if (parts.includes("globe")) {
  const out = {}
  for (const [w, h] of [[1280, 800], [1440, 900], [1920, 1080]]) {
    const p = await open(`${base}/`, w, h)
    await sleep(4000) // idle start + entrance
    const before = await p.evaluate(() => (window.__globeCheck ? window.__globeCheck() : "no __globeCheck (not a QA build?)"))
    const live = { samples: 0, worstFullPx: 0, worstFullPair: "none", worstAnyPx: 0, worstAnyPair: "none", framesWithFullOverlap: 0, moved: false }
    let firstT = null
    let worstShot = 0
    let worstAnyShot = 0
    const globeClip = () =>
      p.evaluate(() => {
        const r = [...document.querySelectorAll(".bg-globe-dots")].find((e) => e.offsetParent !== null).getBoundingClientRect()
        return { x: r.left, y: r.top, width: r.width, height: r.height }
      })
    for (let t = 0; t < 30000; t += 250) {
      const s = await p.evaluate(() => {
        const box = [...document.querySelectorAll(".bg-globe-dots")].find((e) => e.offsetParent !== null)
        if (!box) return null
        const tags = [...box.querySelectorAll("li")]
          .filter((li) => li.style.visibility !== "hidden")
          .map((li) => {
            const btn = li.querySelector("button")
            const layer = [...li.querySelectorAll("*")].find((e) => e.style.opacity !== "")
            const r = btn.getBoundingClientRect()
            return { label: btn.textContent.trim(), full: layer ? Number(layer.style.opacity) >= 0.99 : true, l: r.left, r: r.right, t: r.top, b: r.bottom }
          })
        let full = [0, ""], any = [0, ""]
        for (let i = 0; i < tags.length; i++)
          for (let j = i + 1; j < tags.length; j++) {
            const a = tags[i], c = tags[j]
            const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l)
            const oy = Math.min(a.b, c.b) - Math.max(a.t, c.t)
            const pen = ox > 0 && oy > 0 ? Math.min(ox, oy) : 0
            const pair = `${a.label} / ${c.label}`
            if (pen > any[0]) any = [pen, pair]
            if (a.full && c.full && pen > full[0]) full = [pen, pair]
          }
        return { full, any, transforms: [...box.querySelectorAll("li")].map((li) => li.style.transform).join("|") }
      })
      if (!s) break
      live.samples++
      if (firstT === null) firstT = s.transforms
      else if (s.transforms !== firstT) live.moved = true
      if (s.full[0] > 0.5) live.framesWithFullOverlap++
      if (s.full[0] > live.worstFullPx) [live.worstFullPx, live.worstFullPair] = [+s.full[0].toFixed(1), s.full[1]]
      if (s.any[0] > live.worstAnyPx) [live.worstAnyPx, live.worstAnyPair] = [+s.any[0].toFixed(1), s.any[1]]
      if (s.full[0] > 0.5 && s.full[0] > worstShot) {
        worstShot = s.full[0]
        fs.mkdirSync(shotDir, { recursive: true })
        await p.screenshot({ path: path.join(shotDir, `globe-overlap-${w}.png`) })
      }
      // The worst overlap between any two visible tags (one of them back-style or yielded).
      if (s.any[0] > 20 && s.any[0] > worstAnyShot) {
        worstAnyShot = s.any[0]
        fs.mkdirSync(shotDir, { recursive: true })
        await p.screenshot({ path: path.join(shotDir, `globe-any-overlap-${w}.png`), clip: await globeClip() })
      }
      await sleep(250)
    }
    const after = await p.evaluate(() => (window.__globeCheck ? window.__globeCheck() : null))
    const strip = (r) => (r && typeof r === "object" ? { mode: r.mode, tags: r.tags, rotationsSampled: r.rotationsSampled, maxOverlapPx: r.maxOverlapPx, worstPair: r.worstPair } : r)
    out[`${w}x${h}`] = { globeCheckAtStart: strip(before), globeCheckAfter30s: strip(after), live }
    await p.close()
  }
  save("globe", out)
}

// 4. Section heights at 390 px.
if (parts.includes("heights")) {
  const p = await open(`${base}/`, 390, 844)
  await settle(p)
  const out = await p.evaluate(() => {
    const h = (el) => (el ? Math.round(el.getBoundingClientRect().height) : null)
    const rows = {
      "Header": h(document.querySelector("header")),
      "Hero (#hero)": h(document.getElementById("hero")),
      "Story (#story)": h(document.getElementById("story")),
    }
    for (const a of document.querySelectorAll("#story article[aria-labelledby]")) rows[`  Story spread: ${document.getElementById(a.getAttribute("aria-labelledby"))?.textContent.trim()}`] = h(a)
    rows["  Story: How I work"] = h(document.querySelector('#story section[aria-labelledby="how-title"]'))
    rows["Work (#work)"] = h(document.getElementById("work"))
    rows["Certificates (#certificates)"] = h(document.getElementById("certificates"))
    rows["Latest notes (#notes)"] = h(document.getElementById("notes"))
    rows["Contact (#contact)"] = h(document.getElementById("contact"))
    rows["Footer"] = h(document.querySelector("footer"))
    rows["Full page (scrollHeight)"] = document.documentElement.scrollHeight
    rows["Viewport height"] = innerHeight
    return rows
  })
  await p.close()
  // Phase 2 (D47): Skills, How I work and Certificates moved to /about (the
  // home rows above read null for them now); /about's own length at 390.
  const a = await open(`${base}/about/`, 390, 844)
  await settle(a)
  out["/about/ full page (scrollHeight)"] = await a.evaluate(() => document.documentElement.scrollHeight)
  await a.close()
  save("heights", out)
}

// 5. First Work card at 1440×900.
if (parts.includes("workcard")) {
  const p = await open(`${base}/`, 1440, 900)
  await sleep(1500)
  const out = await p.evaluate(() => {
    const work = document.getElementById("work")
    const card = work?.querySelector("article")
    const top = (el) => Math.round(el.getBoundingClientRect().top + scrollY)
    return {
      workSectionTop: work ? top(work) : null,
      workHeadingTop: work ? top(work.querySelector("h2")) : null,
      firstCardTop: card ? top(card) : null,
      firstCardTitle: card?.querySelector("h3,h4")?.textContent.trim() ?? null,
      viewportHeight: innerHeight,
      firstCardBelowFoldPx: card ? top(card) - innerHeight : null,
      // Phase 2 acceptance (owner, 2026-11-25): the "Selected work" heading within 150 px of the fold.
      workHeadingBelowFoldPx: work ? top(work.querySelector("h2")) - innerHeight : null,
    }
  })
  save("workcard", out)
  await p.close()
}

// 6. Text under 12 px and interactive targets under 24 × 24 px, every page, 1440 and 390.
if (parts.includes("small")) {
  const out = {}
  for (const route of await pages()) {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const p = await open(`${base}${route}`, w, h)
      await settle(p)
      out[`${route} @${w}`] = await p.evaluate(() => {
        const sel = (el) => {
          const bits = []
          for (let e = el, n = 0; e && e !== document.body && n < 4; e = e.parentElement, n++) {
            if (e.id) { bits.unshift(`#${e.id}`); break }
            const cls = [...e.classList].filter((c) => !/[:[\]/]/.test(c)).slice(0, 2)
            bits.unshift(e.tagName.toLowerCase() + (cls.length ? "." + cls.join(".") : ""))
          }
          return bits.join(" > ")
        }
        const shown = (el) => {
          const r = el.getBoundingClientRect()
          if (r.width < 2 || r.height < 2) return false // sr-only and collapsed
          for (let e = el; e; e = e.parentElement) {
            const cs = getComputedStyle(e)
            if (cs.display === "none" || cs.visibility === "hidden" || e.hidden) return false
          }
          return true
        }
        const small = new Map()
        for (const el of document.querySelectorAll("body *")) {
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
          if (!own || !shown(el)) continue
          const fs = parseFloat(getComputedStyle(el).fontSize)
          if (fs >= 12) continue
          const k = `${sel(el)} (${fs}px)`
          const v = small.get(k) || { selector: sel(el), fontSize: fs, count: 0, sample: el.textContent.trim().slice(0, 40), ariaHidden: !!el.closest("[aria-hidden=true]") }
          v.count++
          small.set(k, v)
        }
        const targets = new Map()
        for (const el of document.querySelectorAll('a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])')) {
          if (!shown(el)) continue
          const r = el.getBoundingClientRect()
          if (r.width >= 24 && r.height >= 24) continue
          const inline = getComputedStyle(el).display === "inline" && (el.parentElement?.textContent.trim().length ?? 0) > el.textContent.trim().length + 10
          const k = sel(el)
          const v = targets.get(k) || { selector: k, w: Math.round(r.width), h: Math.round(r.height), count: 0, sample: (el.textContent.trim() || el.getAttribute("aria-label") || "").slice(0, 40), inlineInSentence: inline }
          v.count++
          targets.set(k, v)
        }
        const s = [...small.values()]
        return { smallTextElements: s.reduce((a, v) => a + v.count, 0), smallText: s, smallTargets: [...targets.values()] }
      })
      await p.close()
    }
  }
  save("small", out)
}

// 7. Repeated heading text: rendered innerText vs the prerendered HTML (JS off).
if (parts.includes("headings")) {
  const read = async (js) => {
    const p = await open(`${base}/`, 1440, 900, { js })
    if (js) await settle(p)
    const r = await p.evaluate(() => ({
      headings: [...document.querySelectorAll("h1,h2,h3")].map((h) => ({ tag: h.tagName, id: h.id, name: h.querySelector(".sr-only")?.textContent ?? h.textContent.trim(), textContent: h.textContent.replace(/\s+/g, " ").trim(), innerText: h.innerText.replace(/\s+/g, " ").trim() })),
      bodyInnerTextHas: { "The story so far": document.body.innerText.includes("The story so far"), TheTheThe: /TheTheThe|The\s*The\s*The\s/.test(document.body.innerText) },
    }))
    await p.close()
    return r
  }
  const raw = fs.existsSync(path.join(repo, "build/client/index.html")) ? fs.readFileSync(path.join(repo, "build/client/index.html"), "utf8") : ""
  const htmlText = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ")
  save("headings", {
    hydrated: await read(true),
    prerenderedJsOff: await read(false),
    prerenderedHtmlFile: { storyHeadingCopies: (htmlText.match(/story/g) || []).length, sample: (htmlText.match(/.{0,40}story so far.{0,40}/) || [""])[0] },
  })
}

// 8. Images on / and their alt text.
if (parts.includes("alt")) {
  const p = await open(`${base}/`, 1440, 900)
  await settle(p)
  const imgs = await p.evaluate(() =>
    [...document.querySelectorAll("img")].map((i) => ({
      src: (i.currentSrc || i.src).replace(location.origin, "").slice(0, 80),
      alt: i.getAttribute("alt"),
      ariaHidden: !!i.closest("[aria-hidden=true]"),
      inLink: i.closest("a,button") ? (i.closest("a,button").getAttribute("aria-label") || i.closest("a,button").textContent.trim()).slice(0, 80) : null,
    })),
  )
  const weak = (a) => a === null || a.trim() === "" || /^(image|img|photo|picture|certificate|screenshot)$/i.test(a.trim()) || /\.(png|jpe?g|webp|avif)$/i.test(a)
  save("alt", { total: imgs.length, withoutUsefulAlt: imgs.filter((i) => weak(i.alt)), all: imgs })
  await p.close()
}

// 9. Full-page screenshots of / at 390, 768, 1440.
if (parts.includes("shots")) {
  fs.mkdirSync(shotDir, { recursive: true })
  const out = {}
  for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
    const p = await open(`${base}/`, w, h)
    await settle(p)
    const file = path.join(shotDir, `home-${w}.png`)
    await p.screenshot({ path: file, fullPage: true })
    out[w] = { file: path.relative(repo, file).replace(/\\/g, "/"), bytes: fs.statSync(file).size }
    await p.close()
  }
  save("shots", out)
}

await browser.close()
