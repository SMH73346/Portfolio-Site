// Globe overlap (T-051): what the hero globe actually paints, not a re-computation.
// 1. Frame sweep: the QA hook `window.__globeFrame(yaw, pitch)` paints one settled
//    orientation through the component's own paint(); the tags' boxes are read
//    from the DOM. A full turn (2° yaw steps) at 7 pitches (−40° … 40°).
// 2. Entrance: every animation frame from the moment the live globe takes over
//    from the prerendered static one until 3 s after it starts moving (tags fly
//    in in the back style and fade to full once landed). The static prerendered
//    frame shown before that (and for good with JS off) is checked the same way:
//    it can't measure, so it takes the stored yield list (heroStaticYield.json).
// 3. Live: after the entrance has finished, the spinning globe sampled every 100 ms.
// 4. The stored list is current: at every width it lists, the live globe's
//    measured start-frame yield, unioned per layout, equals the JSON.
// All fail on any overlap between two full-style tags (li data-tag-style="full":
// front or middle band, landed, not yielded), measured on the tag (button) boxes.
// Run with `npm run check` (QA build).
import puppeteer from "puppeteer-core"
import { measureStaticYield, readStored } from "./globe-yield.mjs"
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
const TOLERANCE = 0.5 // px: sub-pixel rounding between offsetWidth and the painted box

// In the page: the worst overlap between full-style tags on screen right now.
const worstOverlap = () => {
  const box = [...document.querySelectorAll(".bg-globe-dots")].find((e) => e.offsetParent !== null)
  const tags = [...box.querySelectorAll("li")]
    .filter((li) => li.style.visibility !== "hidden")
    .map((li) => {
      const btn = li.querySelector("button")
      const r = btn.getBoundingClientRect()
      return { label: btn.textContent.trim(), full: li.dataset.tagStyle === "full", l: r.left, r: r.right, t: r.top, b: r.bottom }
    })
    .filter((t) => t.full)
  let worst = 0
  let pair = "none"
  for (let i = 0; i < tags.length; i++)
    for (let j = i + 1; j < tags.length; j++) {
      const a = tags[i]
      const c = tags[j]
      const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l)
      const oy = Math.min(a.b, c.b) - Math.max(a.t, c.t)
      const pen = ox > 0 && oy > 0 ? Math.min(ox, oy) : 0
      if (pen > worst) [worst, pair] = [pen, `${a.label} / ${c.label}`]
    }
  return { worst: +worst.toFixed(2), pair, full: tags.length }
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })
const sizes = [
  [1280, 800, "laptop", true],
  [1440, 900, "laptop", true],
  [1920, 1080, "laptop", true],
  [1024, 768, "tablet", false],
  [390, 844, "phone", false],
]
for (const [w, h, mode, live] of sizes) {
  const p = await browser.newPage()
  try {
    await p.setViewport({ width: w, height: h })
    // 2. Entrance: a per-frame sampler installed before the page's own scripts.
    await p.evaluateOnNewDocument((src) => {
      const measure = new Function(`return (${src})()`)
      const rec = { frames: 0, worst: 0, pair: "none", firstMove: null, done: false, staticFrames: 0, staticWorst: 0, staticPair: "none" }
      window.__entrance = rec
      let t0 = null
      let first = null
      const tick = (now) => {
        const box = [...document.querySelectorAll(".bg-globe-dots")].find((e) => e.offsetParent !== null)
        const li = box?.querySelector("li")
        if (li && li.style.transform) {
          if (first === null) first = li.style.transform
          else if (rec.firstMove === null && li.style.transform !== first) rec.firstMove = now
          const s = measure()
          // One globe box left = the live globe has taken over (before: three static ones).
          if (document.querySelectorAll(".bg-globe-dots").length === 1) {
            rec.frames++
            if (s.worst > rec.worst) Object.assign(rec, { worst: s.worst, pair: s.pair })
          } else {
            rec.staticFrames++
            if (s.worst > rec.staticWorst) Object.assign(rec, { staticWorst: s.worst, staticPair: s.pair })
          }
        }
        if (t0 === null) t0 = now
        if ((rec.firstMove !== null && now - rec.firstMove > 3000) || now - t0 > 12000) rec.done = true
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }, worstOverlap.toString())
    await p.goto(`${base}/`, { waitUntil: "load" })
    await p.waitForFunction(() => window.__entrance?.done, { timeout: 20000, polling: 200 })
    const ent = await p.evaluate(() => window.__entrance)
    ok(`globe ${w}×${h} (${mode}): entrance, every live frame (${ent.frames}) until 3 s after it starts, no full-style overlap`, ent.firstMove !== null && ent.frames > 0 && ent.worst <= TOLERANCE, ent.firstMove === null ? "the globe never started moving" : `max ${ent.worst}px ${ent.pair}`)
    ok(`globe ${w}×${h} (${mode}): static prerendered frame before the live globe (${ent.staticFrames} frames), no full-style overlap`, ent.staticFrames > 0 && ent.staticWorst <= TOLERANCE, ent.staticFrames ? `max ${ent.staticWorst}px ${ent.staticPair}` : "no static frame sampled")
    await p.waitForFunction(() => typeof window.__globeFrame === "function", { timeout: 10000 })
    await p.evaluate(() => document.fonts.ready)

    // 3 before 1 (the sweep stops the globe and leaves it turned).
    if (live) {
      // The entrance (≈ 2.3 s) ended at least 3 s after the globe started moving (2).
      let worst = { worst: 0, pair: "none" }
      let samples = 0
      for (let k = 0; k < 40; k++) {
        const s = await p.evaluate(worstOverlap)
        samples++
        if (s.worst > worst.worst) worst = s
        await sleep(100)
      }
      ok(`globe ${w}×${h}: live, after the entrance, no full-style overlap (${samples} samples over 4 s)`, worst.worst <= TOLERANCE, `max ${worst.worst}px ${worst.pair}`)
    }

    // 1. Frame sweep through the real paint().
    const sweep = await p.evaluate((src) => {
      const measure = new Function(`return (${src})()`)
      const out = { frames: 0, worst: 0, pair: "none", at: "" }
      for (let pi = 0; pi < 7; pi++) {
        const pitch = ((pi / 6 - 0.5) * 80 * Math.PI) / 180
        for (let yi = 0; yi < 180; yi++) {
          const yaw = (yi * 2 * Math.PI) / 180
          window.__globeFrame(yaw, pitch)
          const s = measure()
          out.frames++
          if (s.worst > out.worst) Object.assign(out, { worst: s.worst, pair: s.pair, at: `yaw ${yi * 2}°, pitch ${Math.round((pitch * 180) / Math.PI)}°` })
        }
      }
      return out
    }, worstOverlap.toString())
    ok(`globe ${w}×${h} (${mode}): ${sweep.frames} painted frames over a full turn, no full-style overlap`, sweep.worst <= TOLERANCE, `max ${sweep.worst}px ${sweep.pair}${sweep.at ? " at " + sweep.at : ""}`)
  } catch (e) {
    // A timeout or script error is a failure of this size, with its reason.
    ok(`globe ${w}×${h} (${mode}): ran to the end`, false, String(e.message || e).split("\n")[0])
  }
  await p.close()
}
// 4. The stored static yield list matches what the globe measures today.
try {
  const stored = readStored()
  const now = await measureStaticYield(browser, base, stored.widths)
  for (const mode of Object.keys(stored.widths)) {
    const want = now.yield[mode].join(", ") || "none"
    const have = stored.yield[mode].join(", ") || "none"
    ok(`globe static yield list (${mode}, widths ${stored.widths[mode].join(" / ")}) is current`, want === have, want === have ? have : `stored: ${have}; measured: ${want} — run npm run globe:yield, then build again`)
  }
} catch (e) {
  ok("globe static yield list: measured", false, String(e.message || e).split("\n")[0])
}
await browser.close()
console.log(results.join("\n"))
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0)
