// CV PDF (D35): docs/project-memory/private/cv/cv-source.html (git-ignored,
// owner's machine) → public/cv/syed-muhammad-hussain-cv.pdf, printed to A4 in
// headless Chrome with the page size and margins from the source's @page rule.
// The source loads its fonts from this repo's node_modules (relative paths),
// so they're embedded and the text stays real text. Those are the STATIC
// packages, devDependencies @fontsource/inter and @fontsource/jetbrains-mono
// (exact 5.3.0; Chrome writes the variable fonts the site uses into PDFs as
// Type 3). Nothing in app/ imports them: don't remove them as unused (they
// were on 2026-11-22, which broke this script until 2026-11-27).
// Usage: npm run cv
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import puppeteer from "puppeteer-core"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const source = path.join(repo, "docs/project-memory/private/cv/cv-source.html")
const out = path.join(repo, "public/cv/syed-muhammad-hussain-cv.pdf")
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"

if (!fs.existsSync(source)) {
  console.error(`No CV source at ${path.relative(repo, source)} (it lives on the owner's machine only).`)
  process.exit(2)
}
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--allow-file-access-from-files"] })
const page = await browser.newPage()
const failed = []
page.on("requestfailed", (r) => failed.push(r.url()))
await page.goto(pathToFileURL(source).href, { waitUntil: "load" })
await page.evaluate(() => document.fonts.ready)
const missing = await page.evaluate(() => [...document.fonts].filter((f) => f.status !== "loaded").map((f) => `${f.family} ${f.weight} ${f.style}`))
if (failed.length || missing.length) {
  console.error(`Fonts didn't load:\n${[...failed, ...missing].join("\n")}`)
  await browser.close()
  process.exit(1)
}
const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true })
await browser.close()
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, pdf)
console.log(`${path.relative(repo, out)}  ${(pdf.length / 1024).toFixed(0)} kB`)
