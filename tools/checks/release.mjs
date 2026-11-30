// Release gate (T-031): `npm run check:release` after `npm run build`.
// Fails while the built site still carries anything that isn't ready to
// publish, and lists each one with its file and route:
//   [VERIFY …]          an unconfirmed fact (C-002)
//   placeholder email   "[PLACEHOLDER: …]" or a mailto: to one
//   screenshot          "[ Screenshot to come ]" (C-004: a figure with no file yet)
//   "[ " placeholder    any other "[ … ]" slot
//   placeholder domain  an .invalid URL (site.origin is the pages.dev address since D37)
// It reads what a visitor or crawler gets: text and attribute values of the
// built HTML (scripts and styles left out; the inert copies of index rows
// count once), plus sitemap.xml and robots.txt for the domain.
// Not part of `npm run check` yet (owner, 2026-10-23): it fails until the
// owner's items are done.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
// Optional: another build folder (used to test the gate itself).
const client = path.resolve(process.argv[2] || path.join(here, "../../build/client"))
if (!fs.existsSync(path.join(client, "index.html"))) {
  console.error("No build in build/client. Run `npm run build` first.")
  process.exit(2)
}

const kinds = [
  { kind: "[VERIFY]", re: /\[VERIFY[^\]]*\]/g },
  { kind: "placeholder email", re: /\[PLACEHOLDER[^\]]*\]/g },
  { kind: "screenshot", re: /\[ Screenshot[^\]]*\]/g },
  { kind: '"[ " placeholder', re: /\[ (?!Screenshot)[^\]]*\]/g },
  { kind: "placeholder domain", re: /https?:\/\/[^\s"'<>]*\.invalid[^\s"'<>]*/g },
]

const decode = (s) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")

function routeOf(rel) {
  const p = rel.split(path.sep).join("/")
  if (p === "404.html") return "404"
  if (p === "__spa-fallback.html") return "SPA fallback"
  if (p === "index.html") return "/"
  if (p.endsWith("/index.html")) return `/${p.slice(0, -"/index.html".length)}`
  return `/${p}`
}

/** Where a crawler or visitor meets the text: "text", or the attribute name. */
function pieces(html) {
  const body = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    // React's text separators: join "a<!-- -->b" back into one text run.
    .replace(/<!--[\s\S]*?-->/g, "")
  const out = []
  for (const m of body.matchAll(/>([^<]+)</g)) out.push({ where: "text", value: decode(m[1]) })
  for (const m of body.matchAll(/\s(alt|title|aria-label|content|href|placeholder|value|src)="([^"]*)"/g)) out.push({ where: m[1], value: decode(m[2]) })
  return out
}

/** Inert copies (the index rows' hover band) repeat the visible text; drop each inert element with its subtree. */
function withoutInert(html) {
  let out = html
  for (let at = out.indexOf(' inert=""'); at !== -1; at = out.indexOf(' inert=""')) {
    const start = out.lastIndexOf("<", at)
    const tag = out.slice(start + 1).match(/^[a-z0-9]+/i)[0]
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi")
    re.lastIndex = start
    let depth = 0
    let end = out.length
    for (let m; (m = re.exec(out)); ) {
      depth += m[1] ? -1 : 1
      if (depth === 0) {
        end = re.lastIndex
        break
      }
    }
    out = out.slice(0, start) + out.slice(end)
  }
  return out
}

const files = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith(".html") || e.name === "sitemap.xml" || e.name === "robots.txt") files.push(p)
  }
})(client)

const findings = [] // { route, file, kind, text, where, count }
for (const file of files.sort()) {
  const rel = path.relative(client, file)
  const raw = fs.readFileSync(file, "utf8")
  const isHtml = file.endsWith(".html")
  const list = isHtml ? pieces(withoutInert(raw)) : [{ where: path.basename(file), value: raw }]
  const seen = new Map()
  for (const { where, value } of list) {
    for (const { kind, re } of kinds) {
      if (!isHtml && kind !== "placeholder domain") continue
      for (const m of value.matchAll(re)) {
        const text = kind === "placeholder domain" ? new URL(m[0]).host : m[0]
        const key = `${kind}|${text}|${where}`
        const f = seen.get(key) ?? { route: routeOf(rel), file: rel.split(path.sep).join("/"), kind, text, where, count: 0 }
        f.count++
        seen.set(key, f)
      }
    }
  }
  findings.push(...seen.values())
}

if (!findings.length) {
  console.log(`PASS  release check: no [VERIFY], placeholder email, placeholder screenshot, "[ " slot or placeholder domain in ${files.length} files`)
  process.exit(0)
}

const byFile = Map.groupBy(findings, (f) => f.file)
for (const [file, list] of byFile) {
  const shown = path.relative(process.cwd(), path.join(client, file)).split(path.sep).join("/")
  console.log(`\nFAIL  ${list[0].route}  (${shown})`)
  for (const f of list.sort((a, b) => a.kind.localeCompare(b.kind) || a.text.localeCompare(b.text))) {
    const where = f.where === "text" ? "" : `  [${f.where}]`
    console.log(`  ${f.kind.padEnd(19)} ${f.text}${f.count > 1 ? `  ×${f.count}` : ""}${where}`)
  }
}
const totals = Map.groupBy(findings, (f) => f.kind)
const summary = [...totals].map(([k, l]) => `${k} ${l.reduce((n, f) => n + f.count, 0)}`).join(", ")
const distinctVerify = new Set(findings.filter((f) => f.kind === "[VERIFY]").map((f) => f.text)).size
console.log(`\n${findings.reduce((n, f) => n + f.count, 0)} items in ${byFile.size} of ${files.length} files — ${summary} (${distinctVerify} different [VERIFY] markers)`)
console.log("release check FAILED: not ready to publish")
process.exit(1)
