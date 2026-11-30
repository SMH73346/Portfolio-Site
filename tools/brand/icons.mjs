// Favicons and app icons from public/favicon.svg (the cleaned copy of
// brand/smh-logo/favicon-s.svg, O8). Renders each size in headless Chrome
// (no metadata in the output) and packs favicon.ico from the 16/32/48 PNGs.
// The apple-touch icon is square and full-bleed: iOS rounds its corners.
// Usage: node tools/brand/icons.mjs   (writes into public/)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import puppeteer from "puppeteer-core"

const here = path.dirname(fileURLToPath(import.meta.url))
const pub = path.resolve(here, "../../public")
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const svg = fs.readFileSync(path.join(pub, "favicon.svg"), "utf8")
const square = svg.replace(/ rx="\d+"/, "")

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" })
async function render(source, size) {
  const page = await browser.newPage()
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 })
  const sized = source.replace("<svg ", `<svg width="${size}" height="${size}" `)
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${sized}`)
  const png = await page.screenshot({ type: "png", omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
  await page.close()
  return Buffer.from(png)
}

const out = {
  "apple-touch-icon.png": await render(square, 180),
  "icon-192.png": await render(svg, 192),
  "icon-512.png": await render(svg, 512),
}
const ico = [16, 32, 48]
const icoPngs = await Promise.all(ico.map((s) => render(svg, s)))
await browser.close()

// ICO with PNG entries: 6-byte header, a 16-byte entry per image, then the PNGs.
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(ico.length, 4)
let offset = 6 + 16 * ico.length
const entries = icoPngs.map((png, i) => {
  const e = Buffer.alloc(16)
  e.writeUInt8(ico[i] % 256, 0)
  e.writeUInt8(ico[i] % 256, 1)
  e.writeUInt16LE(1, 4) // planes
  e.writeUInt16LE(32, 6) // bits per pixel
  e.writeUInt32LE(png.length, 8)
  e.writeUInt32LE(offset, 12)
  offset += png.length
  return e
})
out["favicon.ico"] = Buffer.concat([header, ...entries, ...icoPngs])

for (const [name, buf] of Object.entries(out)) {
  fs.writeFileSync(path.join(pub, name), buf)
  console.log(`${name}  ${buf.length} bytes`)
}
