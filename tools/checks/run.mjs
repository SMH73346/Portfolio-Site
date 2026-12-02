// Serves build/client like a static host (HTTP/2 + brotli, 404.html → 404)
// and runs the static, headers, fallback, globe, 3D (three.mjs), certificates, notes, motion and accessibility checks against it. Exit code 1 on any FAIL.
// Usage: npm run build:qa && npm run check (the checks need the QA hooks)
import { spawn } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, "../../build/client")
const port = process.env.PORT || "4443"
const base = `https://localhost:${port}`

const server = spawn(process.execPath, [path.join(here, "serve.mjs"), root, port], { stdio: ["ignore", "pipe", "inherit"] })
await new Promise((resolve, reject) => {
  server.stdout.on("data", (d) => /h2 https/.test(String(d)) && resolve())
  server.on("exit", (code) => reject(new Error(`server exited (${code})`)))
})

let failed = 0
// `node run.mjs browsers.mjs` runs just the named suites (npm run check:browsers / check:webkit).
const named = process.argv.slice(2)
const suites = named.length ? named : ["static.mjs", "headers.mjs", "fallbacks.mjs", "globe.mjs", "three.mjs", "certificates.mjs", "notes.mjs", "motion.mjs", "a11y.mjs"]
for (const suite of suites) {
  console.log(`\n== ${suite}`)
  const out = await new Promise((resolve) => {
    let text = ""
    const child = spawn(process.execPath, [path.join(here, suite), base], { stdio: ["ignore", "pipe", "inherit"] })
    child.stdout.on("data", (d) => (text += d))
    child.on("exit", (code) => resolve(code === 0 ? text : `${text}\nFAIL  ${suite} exited with code ${code}`))
  })
  console.log(out.trim())
  failed += (out.match(/^FAIL/gm) || []).length
}
server.kill()
console.log(failed ? `\n${failed} FAILED` : "\nall checks passed")
process.exit(failed ? 1 : 0)
