// Cloudflare Pages `_headers` (T-017), written into build/client by the
// build (react-router.config.ts → buildEnd), and read back by the local
// check server (tools/checks/serve.mjs) so `npm run check` runs under the
// same headers as the host.
//
// - Every response: HSTS, nosniff, frame denial, Referrer-Policy,
//   Permissions-Policy, COOP, and a strict CSP with no inline script (it
//   covers the 404 page and anything else without a rule of its own).
// - Each prerendered page: its own CSP, allowing exactly the inline scripts
//   React Router put in that HTML (sha256 hashes), so script-src never needs
//   'unsafe-inline'. Styles do allow inline: React's style attributes and the
//   <noscript> style blocks.
// - Cache: HTML must revalidate; /assets/* (hashed names) a year, immutable;
//   /images/* (stable names, rebuilt in place) a week.
// Other origins: Formspree (O14; the form's fetch and its no-JS POST) and Umami Cloud (analytics).
// Previews (<version>.<project>.pages.dev) get X-Robots-Tag: noindex; production doesn't (D37).
// Pages served at "/work/x/index.html" get rules for "/work/x" and "/work/x/"
// (the host redirects one to the other).
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const FORMSPREE = "https://formspree.io"
// Umami Cloud analytics (app/lib/analytics.ts): the tracker script and its
// collection endpoints. Harmless when the build has no Umami ID (nothing loads).
const UMAMI_SCRIPT = "https://cloud.umami.is"
// Verified on the live site 2026-11-09: the tracker posts to gateway.umami.is/api/send.
const UMAMI_API = "https://gateway.umami.is"

/** CSP. `analytics`: allow Umami (prerendered pages only; the base CSP, which covers 404.html, stays strict). */
function csp(scriptHashes, { analytics = true } = {}) {
  return [
    "default-src 'self'",
    `script-src 'self'${analytics ? ` ${UMAMI_SCRIPT}` : ""}${scriptHashes.map((h) => ` '${h}'`).join("")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    // Vite inlines its smallest font files (under 4 kB) into the CSS as data: URIs.
    "font-src 'self' data:",
    `connect-src 'self' ${FORMSPREE}${analytics ? ` ${UMAMI_API}` : ""}`,
    `form-action 'self' ${FORMSPREE}`,
    "manifest-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ")
}

const always = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": csp([], { analytics: false }),
  "Cache-Control": "public, max-age=0, must-revalidate",
}

/** sha256 of every inline executable script in an HTML file (JSON-LD and src= scripts aren't executed inline). */
export function inlineScriptHashes(html) {
  const hashes = []
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1]
    if (/\bsrc=/.test(attrs)) continue
    const type = attrs.match(/\btype="([^"]*)"/)?.[1]
    if (type && type !== "module" && type !== "text/javascript") continue
    hashes.push(`sha256-${crypto.createHash("sha256").update(m[2], "utf8").digest("base64")}`)
  }
  return [...new Set(hashes)]
}

/** URL paths a prerendered HTML file is served at. */
function pathsFor(rel) {
  const p = "/" + rel.split(path.sep).join("/")
  if (p === "/index.html") return ["/", "/index.html"]
  if (p.endsWith("/index.html")) {
    const dir = p.slice(0, -"index.html".length - 1)
    return [dir, `${dir}/`, p]
  }
  return [p]
}

/** Build the _headers text for a build/client folder. */
export function headersFor(client) {
  const blocks = [["/*", Object.entries(always)]]
  // Preview deployments and branch aliases (<version>.<project>.pages.dev) stay
  // out of search. The production host <project>.pages.dev is the public
  // address (D37), so it is indexable.
  blocks.push(["https://:version.:project.pages.dev/*", [["X-Robots-Tag", "noindex"]]])
  blocks.push(["/assets/*", [["! Cache-Control"], ["Cache-Control", "public, max-age=31536000, immutable"]]])
  blocks.push(["/images/*", [["! Cache-Control"], ["Cache-Control", "public, max-age=604800"]]])
  // Notes RSS (D36), once it exists: served as a feed.
  blocks.push(["/notes/rss.xml", [["! Content-Type"], ["Content-Type", "application/rss+xml; charset=utf-8"]]])
  const pages = []
  ;(function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith(".html") && e.name !== "404.html") pages.push(p)
    }
  })(client)
  for (const file of pages.sort()) {
    const hashes = inlineScriptHashes(fs.readFileSync(file, "utf8"))
    if (!hashes.length) continue
    for (const url of pathsFor(path.relative(client, file))) {
      blocks.push([url, [["! Content-Security-Policy"], ["Content-Security-Policy", csp(hashes)]]])
    }
  }
  return (
    "# Generated by tools/deploy/headers.mjs at build time — do not edit.\n" +
    blocks.map(([url, lines]) => `${url}\n${lines.map(([k, v]) => (v === undefined ? `  ${k}` : `  ${k}: ${v}`)).join("\n")}`).join("\n\n") +
    "\n"
  )
}

export function writeHeaders(client) {
  const text = headersFor(client)
  fs.writeFileSync(path.join(client, "_headers"), text)
  return text
}

/** Parse a _headers file into rules: [{ pattern, set: [[name, value]], detach: [name] }]. */
export function parseHeaders(text) {
  const rules = []
  let rule = null
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue
    if (!/^\s/.test(raw)) {
      rule = { pattern: raw.trim(), set: [], detach: [] }
      rules.push(rule)
    } else if (rule) {
      const line = raw.trim()
      if (line.startsWith("!")) rule.detach.push(line.slice(1).trim().toLowerCase())
      else {
        const i = line.indexOf(":")
        rule.set.push([line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim()])
      }
    }
  }
  return rules
}

const matches = (pattern, url) =>
  pattern.endsWith("/*") ? url.startsWith(pattern.slice(0, -1)) || url === pattern.slice(0, -2) : pattern === url

/** Headers for a URL path under Cloudflare's rules: every matching rule in order; `!` detaches earlier values. */
export function headersForPath(rules, url) {
  const out = {}
  for (const r of rules) {
    if (!matches(r.pattern, url)) continue
    for (const name of r.detach) delete out[name]
    for (const [name, value] of r.set) out[name] = out[name] ? `${out[name]}, ${value}` : value
  }
  return out
}
