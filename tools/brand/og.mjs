// Share image (T-016): public/og.png, 1200 × 630, for Open Graph and
// Twitter cards. Built from the tokens in app/app.css (the hex value noted
// beside each OKLCH token), the site's fonts and the coloured mark
// (tools/brand/smh-mark-lime.svg: a metadata-free copy of
// brand/smh-logo/avatar-smh-lime.svg, O8). Name and role come from
// app/content/site.ts. Rendered in headless Chrome; no metadata in the PNG.
// Usage: node tools/brand/og.mjs   (writes public/og.png)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import puppeteer from "puppeteer-core"

import { disciplines, site } from "../../app/content/site.ts"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const W = 1200
const H = 630

// Token hex values from the comments in app.css (":root { --paper: oklch(…); /* #F2EFE6 …").
const css = fs.readFileSync(path.join(repo, "app/app.css"), "utf8")
const token = (name) => {
  const m = css.match(new RegExp(`--${name}: oklch\\([^)]*\\); /\\* (#[0-9A-Fa-f]{6})`))
  if (!m) throw new Error(`token --${name} has no hex comment in app/app.css`)
  return m[1]
}
const t = { paper: token("paper"), ink: token("ink"), caption: token("caption"), lime: token("lime"), cyan: token("cyan"), amber: token("amber") }

// The mark's own colours are the lime and ink tokens; swap in the token values.
const mark = fs
  .readFileSync(path.join(here, "smh-mark-lime.svg"), "utf8")
  .replace(/#B8FF60/gi, t.lime)
  .replace(/#141414/g, t.ink)
  .replace("<svg ", '<svg width="300" height="300" ')

const font = (file) => `data:font/woff2;base64,${fs.readFileSync(path.join(repo, "node_modules", file)).toString("base64")}`
const fonts = `
@font-face { font-family: "Instrument Serif"; src: url(${font("@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2")}); }
@font-face { font-family: "Instrument Serif"; font-style: italic; src: url(${font("@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2")}); }
@font-face { font-family: "Inter"; font-weight: 100 900; src: url(${font("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")}); }
@font-face { font-family: "JetBrains Mono"; font-weight: 100 900; src: url(${font("@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2")}); }`

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const chips = disciplines.map((d) => `<span class="chip" style="background:${t[d.swatch]}">${esc(d.label)}</span>`).join("")
const html = `<!doctype html><meta charset="utf-8"><style>${fonts}
html, body { margin: 0; }
body { width: ${W}px; height: ${H}px; background: ${t.paper}; color: ${t.ink}; font-family: Inter; box-sizing: border-box;
  padding: 72px 80px; display: grid; grid-template-columns: 1fr 300px; gap: 64px; align-items: center; }
.text { display: flex; flex-direction: column; gap: 28px; }
h1 { margin: 0; font: 400 96px/0.95 "Instrument Serif"; letter-spacing: -0.02em; }
h1 em { font-style: italic; }
p { margin: 0; font-size: 30px; line-height: 1.35; max-width: 640px; }
.rule { height: 2px; background: ${t.ink}; }
.chips { display: flex; gap: 12px; }
.chip { font: 500 20px/1 "JetBrains Mono"; letter-spacing: 0.06em; text-transform: uppercase; padding: 8px 12px; color: ${t.ink}; }
svg { display: block; }
</style>
<div class="text">
  <h1>${esc(site.name).replace(/ (\S+)$/, " <em>$1</em>")}</h1>
  <p>${esc(site.role)}</p>
  <div class="rule"></div>
  <div class="chips">${chips}</div>
</div>
${mark}`

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" })
const page = await browser.newPage()
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 })
await page.setContent(html, { waitUntil: "load" })
await page.evaluate(() => document.fonts.ready)
const png = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: W, height: H } })
await browser.close()
fs.writeFileSync(path.join(repo, "public/og.png"), png)
console.log(`public/og.png  ${W}×${H}  ${png.length} bytes`)
