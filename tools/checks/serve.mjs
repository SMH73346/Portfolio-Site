// Local stand-in for a static host (Vercel / Cloudflare Pages):
// HTTP/2 + TLS + brotli, /path -> path/index.html, 404.html with status 404.
import http2 from "node:http2"
import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"

import { headersForPath, parseHeaders } from "../deploy/headers.mjs"

const [rootArg, port = "4443"] = process.argv.slice(2)
const root = path.resolve(rootArg)
const here = path.dirname(fileURLToPath(import.meta.url))
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".data": "text/x-script",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
}
const headersFile = path.join(root, "_headers")
const hostRules = fs.existsSync(headersFile) ? parseHeaders(fs.readFileSync(headersFile, "utf8")) : []
const cache = new Map()

// Self-signed localhost certificate, made on first run and git-ignored (.cert/).
const certDir = path.join(here, ".cert")
const keyFile = path.join(certDir, "key.pem")
const certFile = path.join(certDir, "cert.pem")
if (!fs.existsSync(keyFile) || !fs.existsSync(certFile)) {
  fs.mkdirSync(certDir, { recursive: true })
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365", "-subj", "/CN=localhost",
    "-keyout", keyFile, "-out", certFile], { stdio: "ignore" })
}

function resolve(url) {
  const rel = decodeURIComponent(url.split("?")[0].split("#")[0])
  for (const candidate of [rel, path.posix.join(rel, "index.html")]) {
    const file = path.resolve(root, "." + candidate)
    if (!file.startsWith(root)) continue
    try {
      if (fs.statSync(file).isFile()) return file
    } catch {}
  }
  return null
}

http2
  .createSecureServer(
    { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) },
    (req, res) => {
      // Cloudflare Pages: a folder page (work/index.html) lives at /work/, and /work 308s there.
      const [pathOnly, query = ""] = req.url.split("?")
      if (!pathOnly.endsWith("/") && !path.extname(pathOnly) && fs.existsSync(path.join(root, "." + decodeURIComponent(pathOnly), "index.html"))) {
        res.writeHead(308, { ...headersForPath(hostRules, pathOnly), location: `${pathOnly}/${query ? `?${query}` : ""}` })
        res.end()
        return
      }
      let file = resolve(req.url)
      let status = 200
      if (!file) {
        file = path.join(root, "404.html")
        status = 404
      }
      const type = types[path.extname(file)] || "application/octet-stream"
      // The host's headers (build/client/_headers, T-017), so the checks run under the real CSP.
      // Unknown URLs get the 404 page under the URL's own rules, as on Cloudflare Pages.
      const headers = { "content-type": type, ...headersForPath(hostRules, req.url.split("?")[0]) }
      let body = fs.readFileSync(file)
      if (/text|javascript|json|svg/.test(type) && /br/.test(req.headers["accept-encoding"] || "")) {
        const key = file + fs.statSync(file).mtimeMs
        if (!cache.has(key)) cache.set(key, zlib.brotliCompressSync(body))
        body = cache.get(key)
        headers["content-encoding"] = "br"
      }
      res.writeHead(status, headers)
      res.end(body)
    }
  )
  .listen(Number(port), "0.0.0.0", () => console.log(`h2 https://localhost:${port} -> ${root}`))
