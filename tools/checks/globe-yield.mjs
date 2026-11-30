// The static globe's yield (T-051). The prerendered start frame can't measure
// its tags, so it takes a stored list: for each layout, every tag the measured
// yield demotes in the start frame at any width in that layout's range
// (app/content/heroStaticYield.json). This reads the live answer from a QA
// build (window.__globeStaticYield) at those widths.
//   generate: npm run build:qa, then npm run globe:yield (writes the JSON),
//             then build again so the prerender picks it up
//   check:    tools/checks/globe.mjs fails when the JSON differs from this
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
export const yieldFile = path.resolve(here, "../../app/content/heroStaticYield.json")
export const readStored = () => JSON.parse(fs.readFileSync(yieldFile, "utf8"))

/** Union of the start-frame yield per layout, at every stored width. */
export async function measureStaticYield(browser, base, widths) {
  const union = {}
  const perWidth = []
  for (const [mode, list] of Object.entries(widths)) {
    union[mode] = new Set()
    for (const w of list) {
      const p = await browser.newPage()
      await p.setViewport({ width: w, height: mode === "phone" ? 844 : 900 })
      await p.goto(`${base}/`, { waitUntil: "networkidle0" })
      await p.evaluate(() => document.fonts.ready)
      // The live globe has taken over (one globe box left) and has measured.
      await p.waitForFunction(() => document.querySelectorAll(".bg-globe-dots").length === 1 && typeof window.__globeStaticYield === "function", { timeout: 15000 })
      const r = await p.evaluate(() => window.__globeStaticYield())
      if (r.mode !== mode) throw new Error(`width ${w}: the globe is in ${r.mode} mode, the list says ${mode}`)
      r.labels.forEach((l) => union[mode].add(l))
      perWidth.push({ mode, width: w, labels: r.labels })
      await p.close()
    }
  }
  return { yield: Object.fromEntries(Object.entries(union).map(([m, s]) => [m, [...s].sort()])), perWidth }
}

// `node tools/checks/globe-yield.mjs <base>` (via run.mjs): write the JSON.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const puppeteer = (await import("puppeteer-core")).default
  const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
  const base = process.argv[2] || "https://localhost:4443"
  const stored = readStored()
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })
  const m = await measureStaticYield(browser, base, stored.widths)
  await browser.close()
  fs.writeFileSync(yieldFile, JSON.stringify({ widths: stored.widths, yield: m.yield }, null, 2) + "\n")
  for (const r of m.perWidth) console.log(`INFO  ${r.mode} ${r.width}: ${r.labels.join(", ") || "none"}`)
  console.log(`PASS  wrote ${path.relative(process.cwd(), yieldFile)}: ${JSON.stringify(m.yield)}`)
}
