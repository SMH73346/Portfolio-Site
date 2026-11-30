// The cross-browser smoke test (smoke.mjs) in Playwright's WebKit: Safari's
// engine on Windows. Not iOS Safari itself, but the same layout, CSS and JS
// engine family. Playwright isn't a project dependency; install it first
// (steps in STAGE7-REPORT.md, Area 5), then with the server running:
//   node tools/checks/webkit.mjs https://localhost:4443 [shots dir]
const base = process.argv[2] || "https://localhost:4443"
const shots = process.argv[3] || process.env.SHOTS

let webkit
try {
  ;({ webkit } = await import("playwright"))
} catch {
  console.log("FAIL  [WebKit] Playwright isn't installed: npm install --no-save playwright@1.64.0, then npx playwright install webkit")
  process.exit(1)
}
const { smoke } = await import("./smoke.mjs")

const b = await webkit.launch()
console.log(`INFO  [WebKit] ${b.version()}`)
const open = async (url, { width, height }) => {
  // One context per page: its own viewport, the local server's self-signed cert accepted.
  const ctx = await b.newContext({ viewport: { width, height }, ignoreHTTPSErrors: true })
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => m.type() === "error" && !/status of 404|404 \(Not Found\)/.test(m.text()) && errors.push(m.text()))
  await page.goto(`${base}${url}`, { waitUntil: "networkidle" })
  const close = page.close.bind(page)
  page.close = async () => {
    await close()
    await ctx.close()
  }
  return { page, errors }
}
console.log((await smoke("WebKit", open, { shots: shots && `${shots}/webkit` })).join("\n"))
await b.close()
