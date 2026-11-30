// Host headers (T-017), served by serve.mjs from build/client/_headers as
// Cloudflare Pages would: each page gets the security headers, its own CSP
// and the right cache rule; nothing on any page breaks the CSP (no
// violations while it hydrates, starts the globe, opens the certificate dialog (on /about),
// navigates client-side and submits the form); unknown URLs return 404.
// Run with `npm run check`.
import puppeteer from "puppeteer-core"
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
const b = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })

const required = ["strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy", "content-security-policy"]

async function visit(path, act) {
  const ctx = await b.createBrowserContext()
  const p = await ctx.newPage()
  await p.setViewport({ width: 1440, height: 900 })
  await p.evaluateOnNewDocument(() => {
    window.__csp = []
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI || "inline"}`))
  })
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  const res = await p.goto(`${base}${path}`, { waitUntil: "load" })
  await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 }).catch(() => {})
  await sleep(600)
  if (act) await act(p)
  const violations = await p.evaluate(() => window.__csp)
  await ctx.close()
  return { res, violations, errors }
}

// 1. Every page: headers present, page CSP has hashes, HTML revalidates; no violations, no errors.
for (const path of ["/", "/work/", "/about/", "/work/zarrar-cooling-services/", "/work/aerosoft-studio/", "/work/sterlington-law/"]) {
  const interact = {
    // Let the globe start, then navigate client-side to a case study.
    "/": async (p) => {
      await p.mouse.move(400, 400)
      await sleep(1500)
      await p.evaluate(() => document.querySelector('a[href="/work/aerosoft-studio/"]').click())
      await p.waitForFunction(() => location.pathname === "/work/aerosoft-studio/", { timeout: 5000 }).catch(() => {})
      await sleep(500)
    },
    // Certificates live here since D48: open a certificate dialog and the guided-projects list.
    "/about/": async (p) => {
      await p.evaluate(() => document.querySelector('a[href^="/images/certificates/"]').scrollIntoView({ block: "center", behavior: "instant" }))
      await sleep(500)
      await p.click('a[href^="/images/certificates/"]')
      await p.waitForSelector('[role="dialog"]', { timeout: 5000 }).catch(() => {})
      await p.keyboard.press("Escape")
      await p.evaluate(() => document.querySelector("[data-cert-toggle]").click())
      await sleep(300)
    },
  }
  const { res, violations, errors } = await visit(path, interact[path])
  const h = res.headers()
  const missing = required.filter((k) => !h[k])
  const hashes = (h["content-security-policy"]?.match(/'sha256-/g) ?? []).length
  const problems = [
    res.status() !== 200 && `status ${res.status()}`,
    missing.length && `missing ${missing.join(", ")}`,
    !hashes && "CSP without script hashes",
    /'unsafe-inline'[^;]*;/.test(h["content-security-policy"]?.match(/script-src[^;]*;/)?.[0] ?? "") && "script-src allows unsafe-inline",
    !/must-revalidate/.test(h["cache-control"] ?? "") && `cache ${h["cache-control"]}`,
    violations.length && `CSP violations: ${violations.join(" | ")}`,
    errors.length && `errors: ${errors.join(" | ")}`,
  ].filter(Boolean)
  ok(`headers ${path}${path === "/" ? " (+ globe, client navigation)" : path === "/about/" ? " (+ certificate dialog, guided list)" : ""}`, problems.length === 0, problems.join("; ") || `${hashes} script hashes, 0 violations`)
}

// 2. The contact form under the CSP: the request to Formspree isn't blocked (the endpoint may be unset locally).
{
  const { violations } = await visit("/", async (p) => {
    // Answered here: nothing leaves the machine (the CSP decides before any request is sent).
    await p.setRequestInterception(true)
    p.on("request", (r) => (r.url().startsWith("https://formspree.io/") ? r.respond({ status: 200, contentType: "application/json", body: '{"ok":true}' }) : r.continue()))
    await p.evaluate(() => document.getElementById("contact").scrollIntoView({ behavior: "instant" }))
    await sleep(400)
    await p.evaluate(() => {
      // A request to Formspree from the page, as the form makes it; only the CSP is under test.
      return fetch("https://formspree.io/f/csp-probe", { method: "POST", headers: { Accept: "application/json" }, body: new FormData() }).catch(() => {})
    })
    await sleep(800)
  })
  const blocked = violations.filter((v) => /formspree/.test(v))
  ok("CSP allows the form's request to Formspree", blocked.length === 0, blocked.join(" | ") || "connect-src formspree.io")
}

// 3. URLs: a page without its trailing slash 308s to it (Cloudflare Pages); no
// internal link on any page points at such a redirect; and the HTML as served
// carries nothing the host injected (Cloudflare's Email Address Obfuscation,
// Rocket Loader, /cdn-cgi/ scripts) and no script from another origin. Check
// this again once the personal domain is on Cloudflare (O12).
{
  const ctx = await b.createBrowserContext()
  const p = await ctx.newPage()
  // The browser follows the redirect; its first hop is the 308 (the check server speaks HTTP/2 only, so no Node fetch).
  const landed = await p.goto(`${base}/work/aerosoft-studio`, { waitUntil: "domcontentloaded" })
  const first = landed.request().redirectChain()[0]?.response()
  const hop = first ? { status: first.status(), location: first.headers()["location"] ?? "" } : null
  const pages = ["/", "/work/", "/about/", "/work/zarrar-cooling-services/", "/work/aerosoft-studio/", "/work/sterlington-law/", "/no-such-page"]
  const redirecting = []
  const injected = []
  for (const path of pages) {
    const res = await p.goto(`${base}${path}`, { waitUntil: "load" })
    const html = await res.text()
    const links = await p.evaluate(() => [...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href")))
    for (const href of links) {
      const bare = href.split(/[?#]/)[0]
      if (bare !== "/" && !bare.endsWith("/") && !/\.[a-z0-9]+$/i.test(bare)) redirecting.push(`${path} → ${href}`)
    }
    const foreign = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]).filter((src) => /^(https?:)?\/\//.test(src) || src.startsWith("/cdn-cgi/"))
    const marks = [/data-cfemail/, /\/cdn-cgi\//, /rocket-loader|data-cf-settings/, /cloudflareinsights|beacon\.min\.js/].filter((re) => re.test(html)).map(String)
    if (foreign.length || marks.length) injected.push(`${path}: ${[...foreign, ...marks].join(", ")}`)
  }
  ok("a page without its trailing slash 308s to it", hop?.status === 308 && hop.location.endsWith("/work/aerosoft-studio/") && landed.url().endsWith("/work/aerosoft-studio/"), `${hop?.status} → ${hop?.location}`)
  ok("no internal link points at a redirect (pages end in /)", redirecting.length === 0, redirecting.slice(0, 5).join(" | ") || `${pages.length} pages`)
  ok("nothing injected into the HTML (email obfuscation, Rocket Loader, /cdn-cgi/, foreign scripts)", injected.length === 0, injected.join(" | ") || `${pages.length} pages`)
  await ctx.close()
}

// 4. Assets cached for a year; images a week; unknown URL → 404 with the strict base CSP.
{
  const ctx = await b.createBrowserContext()
  const p = await ctx.newPage()
  const assets = []
  p.on("response", (r) => {
    if (r.url().includes("/assets/")) assets.push(r.headers()["cache-control"])
  })
  await p.goto(`${base}/`, { waitUntil: "load" })
  const img = await p.goto(`${base}/images/certificates/google-it-automation/640.webp`)
  const nf = await p.goto(`${base}/no-such-page`)
  ok("cache: /assets/* immutable for a year", assets.length > 0 && assets.every((c) => c === "public, max-age=31536000, immutable"), `${assets.length} assets`)
  ok("cache: /images/* one week", img.headers()["cache-control"] === "public, max-age=604800", img.headers()["cache-control"])
  ok(
    "unknown URL: 404 status, 404 page, strict CSP",
    nf.status() === 404 && /Page not found/.test(await p.title()) && /script-src 'self';/.test(nf.headers()["content-security-policy"] ?? ""),
    `${nf.status()}`,
  )
  // D37: <project>.pages.dev (production) is indexable; <version>.<project>.pages.dev previews aren't.
  const host = new URL(base).hostname
  if (host.endsWith(".pages.dev")) {
    const preview = host.split(".").length > 3
    const robots = (await p.goto(`${base}/`)).headers()["x-robots-tag"] ?? ""
    ok(`${preview ? "preview" : "production"} host ${preview ? "noindex" : "indexable"} (D37)`, preview ? /noindex/.test(robots) : !/noindex/.test(robots), robots || "no X-Robots-Tag")
  }
  await ctx.close()
}

await b.close()
console.log(results.join("\n"))
