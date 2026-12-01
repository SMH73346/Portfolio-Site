// Fallback / accessibility checks for the home page and its skills-globe hero
// (D43, D44): no WebGL anywhere, reduced motion, the Motion toggle, keyboard
// (skip link, focus ring, 24 px targets, the globe's tags and arrow keys),
// JS disabled, 375 px overflow, and the 404 title after in-app navigation
// (T-034). Run with `npm run check` (see README.md here).
import puppeteer from "puppeteer-core"
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const shots = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)

async function launch(args = []) {
  return puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors", ...args] })
}
// The globe on screen (the prerender carries one per layout and CSS shows one;
// after hydration only the live one is left) and its tags' transforms.
const globe = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll(".bg-globe-dots")].find((e) => e.offsetParent !== null)
    if (!box) return null
    const tags = [...box.querySelectorAll("li")]
    return { tags: tags.length, transforms: tags.map((li) => li.style.transform).join("|") }
  })
const underline = (p) => p.evaluate(() => document.querySelector("h1 [data-hero-underline]")?.style.width ?? null)
const webglRequested = (reqs) => reqs.some((u) => /three|react-three|Scene-|FolioScene/i.test(u))

// 1. No WebGL anywhere (D44): with WebGL disabled the home page is complete.
{
  const b = await launch(["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"])
  const p = await b.newPage()
  const reqs = []
  const errors = []
  p.on("request", (r) => reqs.push(r.url()))
  p.on("pageerror", (e) => errors.push(e.message))
  await p.setViewport({ width: 1440, height: 900 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  await p.mouse.move(300, 300)
  await p.mouse.wheel({ deltaY: 600 })
  await sleep(3000)
  const canvases = await p.evaluate(() => document.querySelectorAll("canvas").length)
  const g = await globe(p)
  ok("WebGL disabled: home complete (globe, 26 tags), no canvas, no 3D chunk, no errors", canvases === 0 && !webglRequested(reqs) && errors.length === 0 && g?.tags === 26, `canvases ${canvases}, tags ${g?.tags}, errors ${errors.length}`)
  await b.close()
}

// 2. Reduced motion (OS setting): a static sphere, the underline already drawn.
{
  const b = await launch()
  const p = await b.newPage()
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await p.setViewport({ width: 1440, height: 900 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  await sleep(2500)
  const a = await globe(p)
  await sleep(1500)
  const c = await globe(p)
  const s = await p.evaluate(() => ({ motion: document.documentElement.dataset.motion, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior }))
  const u = await underline(p)
  ok("reduced motion: static sphere, underline already drawn", s.motion === "reduced" && a?.tags === 26 && a.transforms === c?.transforms && u === "100%", JSON.stringify({ ...s, underline: u, still: a?.transforms === c?.transforms }))
  ok("reduced motion: native scroll-behavior auto (no smooth anchor scroll)", s.scrollBehavior === "auto", s.scrollBehavior)
  await b.close()
}

// 3. Motion: the globe turns; the Motion toggle stops it.
{
  const b = await launch()
  const p = await b.newPage()
  await p.setViewport({ width: 1440, height: 900 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  await sleep(4500) // entrance settled, underline drawn, idle rotation running
  const a = await globe(p)
  await sleep(1000)
  const c = await globe(p)
  const u = await underline(p)
  ok("motion on: entrance done (underline drawn) and the globe turns", u === "100%" && a?.transforms !== c?.transforms, `underline ${u}`)
  await p.click("header button[aria-pressed]") // Reduce motion: off → on
  await sleep(800)
  const d = await globe(p)
  await sleep(1000)
  const e = await globe(p)
  const s = await p.evaluate(() => ({ motion: document.documentElement.dataset.motion, pressed: document.querySelector("header button[aria-pressed]")?.getAttribute("aria-pressed") }))
  ok("Reduce motion pressed: the globe stops, the toggle reports pressed", d?.transforms === e?.transforms && s.motion === "reduced" && s.pressed === "true", JSON.stringify(s))
  await b.close()
}

// 4. Keyboard only
{
  const b = await launch()
  const p = await b.newPage()
  await p.setViewport({ width: 1440, height: 900 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  // After hydration: the Motion toggle is disabled (out of the tab order) until then.
  await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 })
  const stops = []
  for (let i = 0; i < 9; i++) {
    await p.keyboard.press("Tab")
    stops.push(
      await p.evaluate(() => {
        const el = document.activeElement
        // A stretched card link (D34) draws its ring round the whole card (cv-link-ring).
        const ring = el.closest(".cv-link-ring") ?? el
        const cs = getComputedStyle(ring)
        const r = el.getBoundingClientRect()
        return { tag: el.tagName, text: (el.textContent || "").trim().slice(0, 24), outline: `${cs.outlineStyle} ${cs.outlineWidth}`, inView: r.top >= 0 && r.bottom <= innerHeight, size: `${Math.round(r.width)}x${Math.round(r.height)}` }
      })
    )
  }
  const first = stops[0]
  ok("keyboard: skip link is first tab stop", first.text === "Skip to content", JSON.stringify(first))
  ok("keyboard: every stop shows a 2px focus outline", stops.every((s) => s.outline === "solid 2px"), stops.map((s) => `${s.text}|${s.outline}`).join(", "))
  ok("keyboard: every target ≥ 24px tall", stops.every((s) => Number(s.size.split("x")[1]) >= 24), stops.map((s) => s.size).join(" "))
  // The globe: Tab reaches its front tags (focus shows the description), arrow
  // keys turn the sphere without moving focus, and Tab leaves it (no trap).
  await p.goto(`${base}/`, { waitUntil: "load" })
  await p.waitForFunction(() => document.querySelectorAll(".bg-globe-dots").length === 1, { timeout: 10000 })
  await sleep(3000)
  let inGlobe = false
  for (let i = 0; i < 40 && !inGlobe; i++) {
    await p.keyboard.press("Tab")
    inGlobe = await p.evaluate(() => !!document.activeElement?.closest('ul[aria-label="Skills"]'))
  }
  const t0 = await p.evaluate(() => document.activeElement.parentElement.style.transform)
  for (let i = 0; i < 6; i++) await p.keyboard.press("ArrowRight")
  await sleep(600)
  const k = await p.evaluate((t0) => ({ turned: document.activeElement.parentElement.style.transform !== t0, kept: !!document.activeElement.closest('ul[aria-label="Skills"]') }), t0)
  let left = false
  for (let i = 0; i < 40 && !left; i++) {
    await p.keyboard.press("Tab")
    left = await p.evaluate(() => !document.activeElement?.closest('ul[aria-label="Skills"]'))
  }
  ok("keyboard: Tab reaches the globe's tags, arrow keys turn it with focus kept, Tab leaves it", inGlobe && k.turned && k.kept && left, JSON.stringify({ inGlobe, ...k, left }))
  // skip link → main
  await p.goto(`${base}/`, { waitUntil: "load" })
  await p.keyboard.press("Tab")
  await p.keyboard.press("Enter")
  await sleep(300)
  const active = await p.evaluate(() => document.activeElement?.id)
  ok("keyboard: skip link moves focus to <main>", active === "main", `activeElement #${active}`)
  // CTA "Start a project" (T-068) via keyboard → the contact form (#start-project),
  // clear of the sticky header (scroll-mt-24), asking for the project.
  await p.goto(`${base}/`, { waitUntil: "load" })
  await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 })
  await p.focus('a[href="#start-project"]')
  await p.keyboard.press("Enter")
  await sleep(1500)
  const w = await p.evaluate(() => {
    const form = document.getElementById("start-project")
    // As a11y.mjs: the site header counts only when it's sticky or fixed.
    const h = document.querySelector("header")
    const header = h && getComputedStyle(h).position.match(/sticky|fixed/) ? h.getBoundingClientRect().bottom : 0
    return { top: Math.round(form.getBoundingClientRect().top), header: Math.round(header), atEnd: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1, hash: location.hash, prompt: !!form.querySelector("textarea")?.placeholder, enquiry: form.querySelector('input[name="enquiry"]')?.value ?? null }
  })
  ok("keyboard: Start a project scrolls to the form below the header and asks for the project", w.hash === "#start-project" && w.top >= w.header && (w.top < 200 || w.atEnd) && w.prompt && w.enquiry === "project", JSON.stringify(w))
  await b.close()
}

// 5. JS disabled: the prerendered hero is complete — headline, a readable
//    globe list for this width (12 tags on a phone) and plain links.
{
  const b = await launch()
  const p = await b.newPage()
  await p.setJavaScriptEnabled(false)
  await p.setViewport({ width: 375, height: 812 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  const s = await p.evaluate(() => ({
    h1: document.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim(),
    links: [...document.querySelectorAll("a")].map((a) => a.getAttribute("href")).join(" "),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }))
  const g = await globe(p)
  ok("JS disabled: headline, the phone globe (12 tags) and plain links present", !!s.h1 && g?.tags === 12 && s.links.includes("#start-project") && s.links.includes("/cv/") && s.links.includes("/work/") && s.overflow <= 0, JSON.stringify({ ...s, links: undefined, tags: g?.tags }).slice(0, 220))
  if (shots) await p.screenshot({ path: `${shots}/nojs-375.png`, fullPage: false })
  await b.close()
}

// 6. 375px: no horizontal scroll at several scroll positions.
{
  const b = await launch()
  const p = await b.newPage()
  await p.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  await sleep(2000)
  const worst = []
  for (const y of [0, 300, 900, 2000, 99999]) {
    await p.evaluate((y) => window.scrollTo(0, y), y)
    await sleep(300)
    worst.push(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
  }
  ok("375px: no horizontal overflow", worst.every((w) => w === 0), worst.join(","))
  await b.close()
}

// 7. 404 after in-app navigation (T-034): an unknown path, case study or note
//    reached without a page load gets the 404 title and noindex, like 404.html.
{
  const b = await launch()
  const p = await b.newPage()
  await p.setViewport({ width: 1440, height: 900 })
  await p.goto(`${base}/`, { waitUntil: "load" })
  await sleep(1500)
  const want = await p.evaluate(async () => (await (await fetch("/404.html")).text()).match(/<title>([^<]*)<\/title>/)?.[1])
  for (const to of ["/no-such-page/", "/work/no-such-case/", "/notes/no-such-note/"]) {
    await p.evaluate((to) => window.__reactRouterDataRouter.navigate(to), to)
    await p.waitForFunction(() => document.querySelector("h1")?.textContent.includes("torn out"), { timeout: 5000 }).catch(() => {})
    await sleep(300)
    const got = await p.evaluate(() => ({ title: document.title, robots: document.querySelector('meta[name="robots"]')?.content ?? null }))
    ok(`404 by in-app navigation to ${to}: 404 title and noindex`, !!want && got.title === want && got.robots === "noindex", JSON.stringify(got))
    await p.evaluate(() => window.__reactRouterDataRouter.navigate("/"))
    await sleep(800)
  }
  await b.close()
}

console.log(results.join("\n"))
