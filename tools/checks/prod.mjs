// Production build check: `npm run check:prod` after `npm run build`.
// The QA hooks (the globe's `window.__globeCheck` and `__globeFrame`, the 3D covers' `__cover3d`; before D44 also the 3D
// `?debug` overlay and `window.__folio`) are compiled out of the production
// build (`__QA__`, vite.config.ts); this fails if any of them is still in
// build/client. `npm run check` needs them, so it runs on `npm run build:qa`.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const client = path.resolve(process.argv[2] || path.join(here, "../../build/client"))
if (!fs.existsSync(path.join(client, "index.html"))) {
  console.error("No build in build/client. Run `npm run build` first.")
  process.exit(2)
}

// Strings that survive minification: property names, globals, chunk names.
const markers = ["__globeCheck", "__globeFrame", "__globeStaticYield", "__cover3d", "canvasMounts", "__folio", "longtask", "canvas mounted", "DebugOverlay", "debugStats"]

const files = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (/\.(js|html)$/.test(e.name)) files.push(p)
  }
})(client)

let failed = 0
for (const file of files.sort()) {
  const rel = path.relative(client, file).split(path.sep).join("/")
  const text = fs.readFileSync(file, "utf8")
  const found = markers.filter((m) => rel.includes(m) || text.includes(m))
  if (found.length) {
    failed++
    console.log(`FAIL  ${rel}: ${found.join(", ")}`)
  }
}
if (failed) {
  console.log(`\nQA code in ${failed} of ${files.length} files: this is a QA build (build:qa) or a hook isn't behind __QA__`)
  process.exit(1)
}
console.log(`PASS  production build: no QA hooks in ${files.length} files`)
