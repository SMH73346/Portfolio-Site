// Image pipeline (T-029): private originals → AVIF + WebP at 640 / 1024 / 1600
// (or the source's own `widths`; never upscaled); covers composed in the
// browser frame (T-062) in public/images/<key>/, metadata stripped, and their sizes
// recorded in app/content/images.ts for width/height.
// Sources and alt text: tools/images/sources.mjs (an allowlist). A listed file
// that doesn't exist is skipped and keeps its placeholder on the site.
// PDFs: page 1 rendered with pdf.js in headless Chrome at ~2000px wide.
// Usage: node tools/images/build.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { execFileSync } from "node:child_process"
import os from "node:os"
import ffmpegPath from "ffmpeg-static"
import puppeteer from "puppeteer-core"
import sharp from "sharp"

import { sources, widths } from "./sources.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const privateDir = path.join(repo, "docs/project-memory/private")
const publicDir = path.join(repo, "public/images")
const recordFile = path.join(repo, "app/content/images.ts")
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const PDF_WIDTH = 2000

// Folio tokens (app/app.css) for the cover frame (T-062).
const PAPER = "#F2EFE6"
const RAISED = "#FBFAF5"
const SHADE = "#E2DFD4"
const INK = "#141414"
const RULE = "#D6D1C4"

/** A cover (T-062): the capture's top in a browser window on the paper ground.
 *  Square corners, ink border, an empty address bar (no text in images),
 *  the cards' hard paper-shade shadow; the window bleeds off the bottom. */
async function framed(input, { width: W, height: H, inset, topInset }) {
  const s = W / 1600 // strokes and chrome scale with the output
  const pad = Math.round(W * inset)
  const top = Math.round(H * topInset)
  const border = Math.round(5 * s)
  const bar = Math.round(52 * s)
  const winW = W - pad * 2
  const innerW = winW - border * 2
  const innerH = H - top - border - bar
  const shot = await sharp(input).resize({ width: innerW }).toBuffer()
  const m = await sharp(shot).metadata()
  const visible = await sharp(shot).extract({ left: 0, top: 0, width: innerW, height: Math.min(innerH, m.height) }).toBuffer()
  const line = Math.max(1, 2 * s)
  const dot = Math.round(13 * s)
  const gap = Math.round(10 * s)
  const dx = Math.round(22 * s)
  const dots = [0, 1, 2]
    .map((i) => `<rect x="${pad + border + dx + i * (dot + gap)}" y="${top + border + (bar - dot) / 2}" width="${dot}" height="${dot}" fill="none" stroke="${INK}" stroke-width="${Math.max(1.5, 2.5 * s)}"/>`)
    .join("")
  const addrX = pad + border + dx + 3 * (dot + gap) + Math.round(24 * s)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${PAPER}"/>
    <rect x="${pad + Math.round(18 * s)}" y="${top + Math.round(24 * s)}" width="${winW}" height="${H}" fill="${SHADE}"/>
    <rect x="${pad}" y="${top}" width="${winW}" height="${H}" fill="${INK}"/>
    <rect x="${pad + border}" y="${top + border}" width="${innerW}" height="${bar}" fill="${RAISED}"/>
    <line x1="${pad + border}" x2="${pad + border + innerW}" y1="${top + border + bar - 1}" y2="${top + border + bar - 1}" stroke="${RULE}" stroke-width="${line}"/>
    ${dots}
    <rect x="${addrX}" y="${top + border + bar * 0.27}" width="${Math.round(winW * 0.42)}" height="${bar * 0.46}" fill="${PAPER}" stroke="${RULE}" stroke-width="${line}"/>
  </svg>`
  return sharp(Buffer.from(svg))
    .composite([{ input: visible, left: pad + border, top: top + border + bar }])
    .png()
    .toBuffer()
}

let browser
async function renderPdf(file, pageNumber) {
  browser ??= await puppeteer.launch({ executablePath: CHROME, headless: "new" })
  const page = await browser.newPage()
  const lib = fs.readFileSync(path.join(repo, "node_modules/pdfjs-dist/build/pdf.min.mjs"), "utf8")
  const worker = fs.readFileSync(path.join(repo, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"), "utf8")
  const data = fs.readFileSync(file).toString("base64")
  const png = await page.evaluate(
    async (lib, worker, data, pageNumber, target) => {
      const url = (code) => URL.createObjectURL(new Blob([code], { type: "text/javascript" }))
      const pdfjs = await import(url(lib))
      pdfjs.GlobalWorkerOptions.workerSrc = url(worker)
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
      const doc = await pdfjs.getDocument({ data: bytes }).promise
      const p = await doc.getPage(pageNumber)
      const base = p.getViewport({ scale: 1 })
      const viewport = p.getViewport({ scale: target / base.width })
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      await p.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise
      return canvas.toDataURL("image/png").split(",")[1]
    },
    lib,
    worker,
    data,
    pageNumber,
    PDF_WIDTH,
  )
  await page.close()
  return Buffer.from(png, "base64")
}

const records = {}
const videoRecords = {}
const report = []
const videoFile = path.join(repo, "app/content/videos.ts")

/**
 * Full-page scroll video (T-078, owner 2026-11-27): the prepared capture
 * (blur boxes and `top` already applied) scaled to the video width, then a
 * steady top-to-bottom pan of a `width` × `height` window: a 0.6 s hold at
 * each end, length 5 s + 1 s per 1,000 px of travel, 5–12 s (~12 s for the
 * long pages, ~6 s for Sterlington). H.264 MP4 (+faststart) and VP9 WebM, no
 * audio, each kept under ~2 MB by raising the CRF if needed. The poster is
 * the figure's own still (the same first frame), served by <Picture>.
 */
const VIDEO_MAX = 2 * 1024 * 1024
function encode(args, out) {
  execFileSync(ffmpegPath, ["-y", "-hide_banner", "-loglevel", "error", ...args, out])
  return fs.statSync(out).size
}
// Phone videos: the phone screen (`phone`: its width × height) panned the same
// way, inside a thin ink border, centred on the paper ground of the W × H
// frame, so every figure keeps one shape (16:10). The still is the same
// composition (`phoneStill` below).
const BORDER = 4
async function makeVideo(s, input) {
  const { width: W, height: H, phone, maxSeconds = 12 } = s.video
  const vw = phone ? phone.width : W
  const vh = phone ? phone.height : H
  const scaled = await sharp(input).resize({ width: vw }).flatten({ background: "#ffffff" }).png().toBuffer()
  const m = await sharp(scaled).metadata()
  const travel = Math.max(0, m.height - vh)
  const hold = 0.6
  const total = +Math.min(maxSeconds, Math.max(5, 5 + travel / 1000)).toFixed(2)
  const speed = travel / (total - 2 * hold)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "folio-video-"))
  const src = path.join(tmp, "page.png")
  fs.writeFileSync(src, scaled)
  // Whole-pixel steps keep the motion a pure shift, which compresses well.
  const pan = `crop=${vw}:${vh}:0:'floor(min(max(0,(t-${hold})*${speed.toFixed(3)}),${travel}))'`
  const vf = phone
    ? `${pan},pad=${vw + 2 * BORDER}:${vh + 2 * BORDER}:${BORDER}:${BORDER}:color=0x141414,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0xF2EFE6`
    : pan
  const input_ = ["-loop", "1", "-framerate", "30", "-i", src, "-t", String(total), "-vf", vf, "-an"]
  const outDir = path.join(publicDir, s.key)
  fs.rmSync(outDir, { recursive: true, force: true })
  fs.mkdirSync(outDir, { recursive: true })
  const mp4 = path.join(outDir, "scroll.mp4")
  const webm = path.join(outDir, "scroll.webm")
  // The page moves ~20 px a frame: widen x264's motion search (default 16 px)
  // so it finds the shift instead of re-encoding every frame.
  const x264 = (q) => [...input_, "-c:v", "libx264", "-preset", "slow", "-crf", String(q), "-x264-params", "me=umh:merange=48", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
  let crf = 24
  let mp4Bytes = encode(x264(crf), mp4)
  while (mp4Bytes > VIDEO_MAX && crf < 40) mp4Bytes = encode(x264((crf += 2)), mp4)
  let vcrf = 38
  const vp9 = (q) => [...input_, "-c:v", "libvpx-vp9", "-crf", String(q), "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", "-pix_fmt", "yuv420p"]
  let webmBytes = encode(vp9(vcrf), webm)
  while (webmBytes > VIDEO_MAX && vcrf < 52) webmBytes = encode(vp9((vcrf += 3)), webm)
  fs.rmSync(tmp, { recursive: true, force: true })
  videoRecords[s.key] = { width: W, height: H, duration: total, mp4: `/images/${s.key}/scroll.mp4`, webm: `/images/${s.key}/scroll.webm` }
  report.push(`video    ${s.key}  ${W}×${H}  ${total}s  mp4 ${(mp4Bytes / 1024).toFixed(0)} kB (crf ${crf})  webm ${(webmBytes / 1024).toFixed(0)} kB (crf ${vcrf})`)
}
for (const s of sources) {
  const file = path.join(privateDir, s.src)
  if (!fs.existsSync(file)) {
    report.push(`skip     ${s.key}  (missing: ${s.src})`)
    continue
  }
  const raw = file.toLowerCase().endsWith(".pdf") ? await renderPdf(file, s.page ?? 1) : fs.readFileSync(file)
  // .rotate() applies EXIF orientation; sharp drops all metadata on output by default.
  let input = await sharp(raw).rotate().toBuffer()
  // `blur`: boxes (original pixels) blurred first, e.g. names in an admin capture.
  if (s.blur?.length) {
    const patches = await Promise.all(
      s.blur.map(async (b) => ({ input: await sharp(input).extract(b).blur(28).toBuffer(), left: b.left, top: b.top })),
    )
    input = await sharp(input).composite(patches).toBuffer()
  }
  // `square` (the headshot): cut to a square, keeping the top of a tall photo
  // and the middle of a wide one; `minSide`: skipped when it's smaller.
  if (s.square) {
    const m = await sharp(input).metadata()
    const side = Math.min(m.width, m.height)
    if (s.minSide && side < s.minSide) {
      report.push(`skip     ${s.key}  (too small: ${m.width}×${m.height}, needs ${s.minSide} px or more on its short side)`)
      continue
    }
    input = await sharp(input).resize({ width: side, height: side, fit: "cover", position: "north" }).toBuffer()
  }
  // `top`: px removed from the top first (e.g. a logged-in admin bar).
  if (s.top) {
    const m = await sharp(input).metadata()
    input = await sharp(input).extract({ left: 0, top: s.top, width: m.width, height: m.height - s.top }).toBuffer()
  }
  if (s.video) {
    await makeVideo(s, input)
    continue
  }
  // `crop` (width / height): full-page captures are cut to their top at that
  // ratio, so a 12,000 px tall screenshot doesn't ship; the slot shows the top anyway.
  const full = await sharp(input).metadata()
  if (s.crop && full.height > Math.round(full.width / s.crop)) {
    input = await sharp(input).extract({ left: 0, top: 0, width: full.width, height: Math.round(full.width / s.crop) }).toBuffer()
  }
  if (s.frame) input = await framed(input, s.frame)
  // A phone video's still: its first frame, composed as in makeVideo.
  if (s.phoneStill) {
    const { width: W, height: H, phone } = s.phoneStill
    const screen = await sharp(input).resize({ width: phone.width }).flatten({ background: "#ffffff" }).png().toBuffer()
    const sm = await sharp(screen).metadata()
    const top = await sharp(screen).extract({ left: 0, top: 0, width: phone.width, height: Math.min(phone.height, sm.height) }).toBuffer()
    const bw = phone.width + 2 * BORDER
    const bh = phone.height + 2 * BORDER
    const boxed = await sharp({ create: { width: bw, height: bh, channels: 3, background: "#141414" } }).composite([{ input: top, left: BORDER, top: BORDER }]).png().toBuffer()
    input = await sharp({ create: { width: W, height: H, channels: 3, background: "#F2EFE6" } })
      .composite([{ input: boxed, left: Math.round((W - bw) / 2), top: Math.round((H - bh) / 2) }])
      .png()
      .toBuffer()
  }
  const meta = await sharp(input).metadata()
  const usable = (s.widths ?? widths).filter((w) => w <= meta.width)
  const sizes = usable.length ? usable : [meta.width]
  const outDir = path.join(publicDir, s.key)
  fs.rmSync(outDir, { recursive: true, force: true })
  fs.mkdirSync(outDir, { recursive: true })
  let bytes = 0
  let largest = { width: 0, height: 0 }
  for (const w of sizes) {
    const resized = sharp(input).resize({ width: w, withoutEnlargement: true })
    const avif = await resized.clone().avif({ quality: 55, effort: 5 }).toBuffer({ resolveWithObject: true })
    const webp = await resized.clone().webp({ quality: 78, effort: 5 }).toBuffer({ resolveWithObject: true })
    fs.writeFileSync(path.join(outDir, `${w}.avif`), avif.data)
    fs.writeFileSync(path.join(outDir, `${w}.webp`), webp.data)
    bytes += avif.data.length + webp.data.length
    if (avif.info.width >= largest.width) largest = { width: avif.info.width, height: avif.info.height }
  }
  records[s.key] = { alt: s.alt, width: largest.width, height: largest.height, widths: sizes, base: `/images/${s.key}/` }
  report.push(`built    ${s.key}  ${sizes.join("/")}  ${largest.width}×${largest.height}  ${(bytes / 1024).toFixed(0)} kB`)
}
await browser?.close()

// Keep records of images whose source isn't on this machine but whose files are committed.
const previous = fs.existsSync(recordFile) ? fs.readFileSync(recordFile, "utf8").match(/^export const images = (\{[\s\S]*?\n\}) as const/m) : null
if (previous) {
  const old = JSON.parse(previous[1])
  for (const [k, v] of Object.entries(old)) if (!records[k] && fs.existsSync(path.join(publicDir, k))) records[k] = v
}

const sorted = Object.fromEntries(Object.entries(records).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync(
  recordFile,
  `// Generated by tools/images/build.mjs from tools/images/sources.mjs — do not edit.
// Published images: the sizes on disk (public/images/<key>/<width>.avif|webp),
// their intrinsic width/height (for layout without shift) and alt text.

export type ImageRecord = {
  alt: string
  width: number
  height: number
  widths: readonly number[]
  base: string
}

export const images = ${JSON.stringify(sorted, null, 2)} as const satisfies Record<string, ImageRecord>

export type ImageKey = keyof typeof images
`,
)
// Videos (T-078): same rule, keep records whose source is absent but whose files are committed.
const prevVideos = fs.existsSync(videoFile) ? fs.readFileSync(videoFile, "utf8").match(/^export const videos = (\{[\s\S]*?\n?\}) as const/m) : null
if (prevVideos) {
  const old = JSON.parse(prevVideos[1])
  for (const [k, v] of Object.entries(old)) if (!videoRecords[k] && fs.existsSync(path.join(publicDir, k, "scroll.mp4"))) videoRecords[k] = v
}
fs.writeFileSync(
  videoFile,
  `// Generated by tools/images/build.mjs from tools/images/sources.mjs — do not edit.
// Full-page scroll videos (T-078): MP4 + WebM per key, 30 fps, no audio. The
// poster is the figure's still image (app/content/images.ts, same key without "-video").

export type VideoRecord = {
  width: number
  height: number
  duration: number
  mp4: string
  webm: string
}

export const videos = ${JSON.stringify(Object.fromEntries(Object.entries(videoRecords).sort(([a], [b]) => a.localeCompare(b))), null, 2)} as const satisfies Record<string, VideoRecord>

export type VideoKey = keyof typeof videos
`,
)
console.log(report.join("\n"))
console.log(`\n${Object.keys(sorted).length} images recorded in app/content/images.ts`)
