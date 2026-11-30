// Cross-browser smoke test (smoke.mjs) in Chrome and Edge, headless, against
// the production build served by serve.mjs. Edge is skipped if not installed.
// Usage: npm run build:qa, then (server running) node tools/checks/browsers.mjs <base> [shots dir]
import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import puppeteer from "puppeteer-core"

import { smoke } from "./smoke.mjs"

const base = process.argv[2] || "https://localhost:4443"
const shots = process.argv[3] || process.env.SHOTS
if (shots) console.log(`INFO  screenshots: ${shots}`)

// Edge's top-level msedge.exe only hands off and exits
// while an update is staged (new_msedge.exe beside it), so use the versioned
// binary: the active one is the older folder when an update is waiting.
function edgePath() {
  const dir = "C:/Program Files (x86)/Microsoft/Edge/Application"
  if (!fs.existsSync(dir)) return ""
  const versions = fs.readdirSync(dir).filter((d) => /^\d+\.\d+\.\d+\.\d+$/.test(d) && fs.existsSync(`${dir}/${d}/msedge.exe`))
  versions.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const pick = fs.existsSync(`${dir}/new_msedge.exe`) ? versions[0] : versions.at(-1)
  return pick ? `${dir}/${pick}/msedge.exe` : `${dir}/msedge.exe`
}

const browsers = [
  { label: "Chrome", path: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" },
  { label: "Edge", path: process.env.EDGE || edgePath() },
]

for (const { label, path } of browsers) {
  if (!path || !fs.existsSync(path)) {
    console.log(`INFO  [${label}] not installed, skipped`)
    continue
  }
  let b
  let child
  try {
    b = await puppeteer.launch({ executablePath: path, headless: "new", args: ["--ignore-certificate-errors"] })
  } catch (e) {
    // Edge on this machine exits at once under puppeteer.launch ("Code: 0") but
    // runs when started directly: start it with a debugging port and connect
    // (--hide-scrollbars, as puppeteer.launch does, so screenshots compare).
    try {
      const profile = fs.mkdtempSync(`${os.tmpdir()}/${label.toLowerCase()}-smoke-`)
      child = spawn(path, ["--headless=new", "--remote-debugging-port=9339", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--ignore-certificate-errors", "about:blank"], { stdio: "ignore" })
      let url = ""
      for (let i = 0; i < 40 && !url; i++) {
        await new Promise((r) => setTimeout(r, 250))
        url = await fetch("http://127.0.0.1:9339/json/version").then((r) => r.json()).then((j) => j.webSocketDebuggerUrl).catch(() => "")
      }
      b = await puppeteer.connect({ browserWSEndpoint: url, acceptInsecureCerts: true })
    } catch (e2) {
      child?.kill()
      console.log(`FAIL  [${label}] could not start ${path}: ${e.message.split("\n")[0]} / ${e2.message.split("\n")[0]}`)
      continue
    }
  }
  console.log(`INFO  [${label}] ${await b.version()}`)
  const open = async (url, { width, height }) => {
    const page = await b.newPage()
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    page.on("console", (m) => m.type() === "error" && !/status of 404/.test(m.text()) && errors.push(m.text()))
    await page.setViewport({ width, height })
    await page.goto(`${base}${url}`, { waitUntil: "networkidle0" })
    return { page, errors }
  }
  console.log((await smoke(label, open, { shots: shots && `${shots}/${label.toLowerCase()}` })).join("\n"))
  if (child) await b.disconnect() // a browser we started ourselves: close() can wait forever
  else await b.close()
  child?.kill()
}
