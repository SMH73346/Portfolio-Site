// The one 3D moment (D56, T-080): the case-study covers settle and lean in
// WebGL (app/three/cover3d.ts, loaded by useCover3d). Checks the D4 / D21 /
// D23 rules it must keep: the chunk is ≤ 250 kB gzip; nothing 3D is fetched
// before `load` or while the covers are far away; nothing at all with reduced
// motion, Motion off, Save-Data or no WebGL; covers settle as they scroll in
// and the HTML image is back afterwards; no frames once nothing moves; no
// layout shift; the canvas takes no input (a click on a cover opens its case
// study). Run with `npm run check` (see README.md here).
import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import puppeteer from "puppeteer-core"

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const client = path.resolve(import.meta.dirname, "../../build/client")
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
const is3d = (u) => /\/assets\/cover3d-/.test(u)
// The local server (serve.mjs) brotli-compresses on the fly at maximum quality,
// which takes ~1.5 s for this chunk; Cloudflare serves it pre-compressed. So
// once "nothing before input" has been checked, the chunk is fetched into the
// browser cache first, and the timing tests see a real host's speed.
const chunkPath = () => "/assets/" + fs.readdirSync(path.join(client, "assets")).find((f) => f.startsWith("cover3d-"))
const warm = (p) => p.evaluate((u) => fetch(u).then((r) => r.arrayBuffer()).then(() => true), chunkPath())
const launch = (args = []) => puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors", ...args] })

// 1. Budget (D4): the lazy chunk, three included, ≤ 250 kB gzip; nothing else carries three.
{
  const dir = path.join(client, "assets")
  const js = fs.readdirSync(dir).filter((f) => f.endsWith(".js"))
  const chunk = js.find((f) => f.startsWith("cover3d-"))
  const kb = chunk ? zlib.gzipSync(fs.readFileSync(path.join(dir, chunk))).length / 1024 : Infinity
  const others = js.filter((f) => f !== chunk && /WebGLRenderer\b[^"'`]*\(|new WebGLRenderer/.test(fs.readFileSync(path.join(dir, f), "utf8")))
  ok("3D chunk (three + cover3d) ≤ 250 kB gzip, and no other chunk carries a renderer", !!chunk && kb <= 250 && others.length === 0, `${chunk ?? "no chunk"}: ${kb.toFixed(1)} kB${others.length ? "; also in " + others.join(", ") : ""}`)
}

async function page(b, { width = 1440, height = 900, motion = "full", saveData = false, reducedOS = false } = {}) {
  const p = await b.newPage()
  await p.setViewport({ width, height })
  if (reducedOS) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await p.evaluateOnNewDocument(
    (motion, saveData) => {
      if (motion) localStorage.setItem("folio:motion", motion)
      if (saveData) Object.defineProperty(navigator, "connection", { value: { saveData: true } })
      window.__cls = 0
      window.__shifts = []
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (e.hadRecentInput) continue
          window.__cls += e.value
          window.__shifts.push(`${e.value.toFixed(4)}@${Math.round(e.startTime)}: ${e.sources.map((s) => (s.node?.nodeName ?? "?") + "." + String(s.node?.className ?? "").slice(0, 30)).join(", ")}`)
        }
      }).observe({ type: "layout-shift", buffered: true })
      window.__loadAt = 0
      addEventListener("load", () => (window.__loadAt = performance.now()))
    },
    reducedOS ? null : motion,
    saveData,
  )
  const reqs = []
  p.on("request", (r) => reqs.push({ url: r.url(), at: Date.now() }))
  return { p, reqs }
}
const scrollTo = (p, sel) => p.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "center", behavior: "instant" }), sel)
const stats = (p) => p.evaluate(() => (window.__cover3d ? { ...window.__cover3d } : null))
const hidden = (p) => p.evaluate(() => document.querySelectorAll("[data-cover-3d]").length)

// 2. Home: nothing 3D on load without input; the first wheel scroll fetches
//    it, the covers settle as they scroll in (scrolled like a person: a wheel
//    tick every 100 ms), then the HTML is back and no frame is drawn.
{
  const b = await launch()
  const { p, reqs } = await page(b)
  await p.goto(`${base}/`, { waitUntil: "load" })
  await sleep(2500)
  const early = reqs.filter((r) => is3d(r.url)).length
  await warm(p)
  // The layout shift the 3D could cause is measured from here (before it: page load, not the 3D's).
  const cls0 = await p.evaluate(() => window.__cls)
  await p.mouse.move(700, 450)
  let maxHidden = 0
  for (let i = 0; i < 40; i++) {
    await p.mouse.wheel({ deltaY: 120 })
    await sleep(100)
    maxHidden = Math.max(maxHidden, await hidden(p))
    if (await p.evaluate(() => document.querySelector("[data-cover-slot]").getBoundingClientRect().top < innerHeight * 0.4)) break
  }
  for (let i = 0; i < 8; i++) {
    await sleep(100)
    maxHidden = Math.max(maxHidden, await hidden(p))
  }
  await sleep(600)
  const after = await stats(p)
  await sleep(1000)
  const later = await stats(p)
  const visible = await p.evaluate(() => [...document.querySelectorAll("[data-cover-slot] img")].every((i) => getComputedStyle(i).opacity === "1"))
  const cls = (await p.evaluate(() => window.__cls)) - cls0
  const shifts = await p.evaluate(() => window.__shifts.join(" | "))
  ok("home: no 3D fetched on load without input (2.5 s at the top)", early === 0, `${early} requests`)
  ok("home: the first scroll fetches the 3D; covers settle as they scroll in", reqs.some((r) => is3d(r.url)) && (after?.settles ?? 0) >= 1, JSON.stringify(after))
  ok("home: while settling the HTML cover is hidden under the WebGL copy", maxHidden >= 1, `up to ${maxHidden} hidden at once`)
  ok("home: after the settle the HTML covers are back and no frame is drawn", visible && (await hidden(p)) === 0 && later?.frames === after?.frames, JSON.stringify({ visible, after: after?.frames, later: later?.frames }))
  ok("home: no layout shift from the scroll and the settle", cls === 0, cls.toFixed(4) + (shifts ? ` (all shifts: ${shifts})` : ""))
  await b.close()
}

// 3. /work: covers on screen at load stay flat (no settle); a desktop hover leans
//    the cover and it hands back when the pointer leaves; a click opens the case study.
{
  const b = await launch()
  const { p } = await page(b)
  await p.goto(`${base}/`, { waitUntil: "load" })
  await warm(p)
  await p.goto(`${base}/work/`, { waitUntil: "load" })
  // a visitor's mouse keeps moving; the first move may come before hydration
  for (const xy of [5, 15, 25]) {
    await p.mouse.move(xy, xy)
    await sleep(400)
  }
  await sleep(1500)
  const s0 = await stats(p)
  const box = await p.evaluate(() => {
    const s = document.querySelector("[data-cover-slot]")
    s.scrollIntoView({ block: "center", behavior: "instant" })
    const r = s.getBoundingClientRect()
    return { x: r.x, y: r.y, w: r.width, h: r.height }
  })
  await sleep(600)
  const s1 = await stats(p)
  for (let i = 0; i <= 10; i++) {
    await p.mouse.move(box.x + box.w * (0.5 + i * 0.04), box.y + box.h * (0.5 + i * 0.03))
    await sleep(30)
  }
  const leaning = await hidden(p)
  await p.mouse.move(5, 5)
  await sleep(1200)
  const s2 = await stats(p)
  await sleep(600)
  const s3 = await stats(p)
  ok("/work: the 3D loads; covers already on screen don't settle", !!s0 && s1.settles === s0.settles, JSON.stringify({ s0, s1 }))
  ok("/work: hover leans the cover in WebGL; leaving hands back to HTML, frames stop", leaning === 1 && (await hidden(p)) === 0 && s3.frames === s2.frames, JSON.stringify({ leaning, s2: s2.frames, s3: s3.frames }))
  await p.mouse.click(box.x + box.w / 2, box.y + box.h / 2)
  await sleep(1500)
  const at = await p.evaluate(() => location.pathname)
  ok("/work: a click on a cover goes through the canvas to the case study", /^\/work\/[a-z-]+\/$/.test(at), at)
  await b.close()
}

// 4. Off cases: nothing 3D is fetched, the covers stay HTML.
for (const [name, opts, args] of [
  ["reduced motion (OS)", { reducedOS: true }, []],
  ["Motion off (toggle)", { motion: "reduced" }, []],
  ["Save-Data", { saveData: true }, []],
  ["no WebGL", {}, ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"]],
]) {
  const b = await launch(args)
  const { p, reqs } = await page(b, opts)
  await p.goto(`${base}/`, { waitUntil: "load" })
  await sleep(800)
  await scrollTo(p, "[data-cover-slot]")
  await sleep(2500)
  const fetched = reqs.filter((r) => is3d(r.url)).length
  const canvases = await p.evaluate(() => document.querySelectorAll("canvas").length)
  ok(`${name}: no 3D fetched, no canvas, covers stay HTML`, fetched === 0 && canvases === 0 && (await hidden(p)) === 0, `${fetched} requests, ${canvases} canvases`)
  await b.close()
}

// 5. Phone (390): covers settle on scroll; no hover lean (no fine pointer).
{
  const b = await launch()
  const { p } = await page(b, { width: 390, height: 844 })
  await p.emulate({ viewport: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, userAgent: "Mozilla/5.0 (Linux; Android 14) Mobile" })
  await p.goto(`${base}/`, { waitUntil: "load" })
  await warm(p)
  const target = await p.evaluate(() => document.querySelector("[data-cover-slot]").getBoundingClientRect().top + scrollY)
  for (let y = 0; y < target - 844; y += 300) {
    await p.evaluate((y) => scrollTo(0, y), y)
    await sleep(120)
  }
  await sleep(1500)
  await scrollTo(p, "[data-cover-slot]")
  await sleep(1500)
  const s = await stats(p)
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  ok("390: covers settle on scroll, then hand back; no overflow", (s?.settles ?? 0) >= 1 && (await hidden(p)) === 0 && !overflow, JSON.stringify({ s, overflow }))
  await b.close()
}

console.log(results.join("\n"))
