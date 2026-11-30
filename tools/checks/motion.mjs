// D31 motion language after the Phase 2 moves (T-061, D47, D48): home is
// Hero → Work → Story (short About, Experience, Services) → Latest notes →
// Contact; Skills, How I work and Certificates are on /about.
// For home, /about and /work, three ways:
//   full    — motion on: zones below the fold wait at the start state, each
//             plays once when scrolled to (in page order) and ends at rest;
//             nothing in view at load blinks. A headings print in (60 ms a
//             word, ≤ 520 ms), B cards laid down (≤ 710 ms a row), C career
//             chart prints with scroll and reverses, D How I work steps at
//             0/105/184/266/373 ms, F cover lift and row band, G nav
//             current-section bar in the new order.
//   reduced — prefers-reduced-motion: no zone ever waits, everything at rest,
//             no --p, hovers answer without sliding.
//   off     — the Motion toggle's stored choice ("Reduce motion" pressed) with
//             the OS set to motion: the same end state. Plus: pressing the
//             toggle mid-page settles every zone that hadn't played yet.
// (D31 E's "Experience FLIP" went with the Story certificates block in D32;
// the /about certificates list opens without a height animation and its
// cards' rise-in is covered by certificates.mjs.) Run with `npm run check`.
import puppeteer from "puppeteer-core"
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
const b = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })
const DESK = { width: 1440, height: 900 }
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true }

async function open(path, mode = "full", vp = DESK) {
  const ctx = await b.createBrowserContext()
  const p = await ctx.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(String(e)))
  await p.setViewport(vp)
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: mode === "reduced" ? "reduce" : "no-preference" }])
  if (mode === "off") await p.evaluateOnNewDocument(() => localStorage.setItem("folio:motion", "reduced"))
  await p.goto(`${base}${path}`, { waitUntil: "load" })
  await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 })
  await sleep(600)
  return { p, ctx, errors }
}

// Everything the D31 entrances move, and whether each is at rest.
const MOVING = ".ph-word, .ph-rule, .st-card, .st-in, .hw-rule-x, .hw-rule-y, .hw-tick, .hw-step, .rise-in, .cc-month"
const state = (p) =>
  p.evaluate((MOVING) => {
    const vh = innerHeight
    const rest = (el) => {
      const cs = getComputedStyle(el)
      const t = cs.transform
      return Number(cs.opacity) > 0.99 && (t === "none" || t === "matrix(1, 0, 0, 1, 0, 0)")
    }
    const shown = (el) => el.getClientRects().length > 0
    const label = (el) => el.id || el.getAttribute("aria-labelledby") || el.querySelector("[id]")?.id || (el.getAttribute("class") ?? "").split(" ")[0]
    const zones = [...document.querySelectorAll("[data-inview]")].filter(shown).map((el) => {
      const r = el.getBoundingClientRect()
      const seen = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh)
      return { z: label(el), v: el.dataset.inview, top: Math.round(r.top), seen: Math.round(seen * 100) / 100 }
    })
    const moving = [...document.querySelectorAll(MOVING)].filter(shown)
    const unsettled = moving.filter((el) => !rest(el))
    // Unsettled things that are on screen and not inside a waiting zone (a blink).
    const blink = unsettled.filter((el) => {
      const r = el.getBoundingClientRect()
      return r.bottom > 0 && r.top < vh && !el.closest('[data-inview="false"]')
    })
    return {
      zones,
      moving: moving.length,
      unsettled: unsettled.length,
      blink: blink.map((el) => (el.getAttribute("class") ?? "").split(" ").find((c) => MOVING.includes(c))),
      p: [...document.querySelectorAll("*")].filter((el) => el.style?.getPropertyValue("--p")).length,
      motion: document.documentElement.dataset.motion,
    }
  }, MOVING)

// Scroll top to bottom in half screens, noting when each zone starts to play.
async function scrollThrough(p) {
  const played = []
  const seen = new Set()
  for (let i = 0; i < 80; i++) {
    const s = await state(p)
    for (const z of s.zones) if (z.v === "true" && !seen.has(z.z)) seen.add(z.z), played.push(z)
    const done = await p.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
    if (done) break
    await p.evaluate(() => scrollBy({ top: innerHeight / 2, behavior: "instant" }))
    await sleep(140)
  }
  await sleep(1200)
  return played
}

const maxEnd = (p, sel) =>
  p.evaluate((sel) => {
    const ms = (v) => v.split(",").map((x) => parseFloat(x) * (x.trim().endsWith("ms") ? 1 : 1000))
    let max = 0
    for (const el of document.querySelectorAll(sel)) {
      const cs = getComputedStyle(el)
      const d = ms(cs.transitionDelay)
      const t = ms(cs.transitionDuration)
      t.forEach((x, i) => (max = Math.max(max, x + (d[i] ?? d[0]))))
    }
    return Math.round(max)
  }, sel)

// 1. Full motion: every page, desktop and phone.
for (const [path, vp, tag] of [
  ["/", DESK, "1440"],
  ["/", PHONE, "390"],
  ["/about/", DESK, "1440"],
  ["/about/", PHONE, "390"],
  ["/work/", DESK, "1440"],
]) {
  const { p, ctx, errors } = await open(path, "full", vp)
  const s0 = await state(p)
  const waiting = s0.zones.filter((z) => z.v === "false")
  ok(
    `${path} @${tag} full: zones below the fold wait, nothing on screen blinks at load`,
    s0.motion === "full" && waiting.every((z) => z.seen < 0.35) && s0.blink.length === 0 && (path === "/work/" || waiting.length > 0),
    `${waiting.length} of ${s0.zones.length} waiting; blink ${JSON.stringify(s0.blink.slice(0, 3))}`,
  )
  const played = await scrollThrough(p)
  const firstPlayed = played.filter((z) => !s0.zones.find((y) => y.z === z.z && y.v === "true"))
  ok(
    `${path} @${tag} full: each zone plays when scrolled to (on screen when it starts)`,
    firstPlayed.every((z) => z.top < (vp.height ?? 900)),
    firstPlayed.map((z) => `${z.z}@${z.top}`).slice(0, 12).join(" "),
  )
  const s1 = await state(p)
  ok(
    `${path} @${tag} full: after scrolling through, every zone played and everything is at rest`,
    s1.zones.every((z) => z.v === "true") && s1.unsettled === 0,
    `${s1.zones.length} zones, ${s1.moving} moving parts, ${s1.unsettled} not at rest`,
  )
  // A: heading words 60 ms apart, each heading done in ≤ 520 ms.
  const a = await p.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3")]
      .filter((h) => h.querySelector(".ph-word"))
      .map((h) => ({ id: h.id, delays: [...h.querySelectorAll(".ph-word")].map((w) => Math.round(parseFloat(getComputedStyle(w).transitionDelay) * 1000)) })),
  )
  const step = a.every((h) => h.delays.every((d, i) => d === i * 60))
  const aEnd = await maxEnd(p, ".ph-word")
  ok(`${path} @${tag} A: headings print in, words 60 ms apart, ≤ 520 ms`, (path === "/work/" || a.length > 0) && step && aEnd <= 520, `${a.map((h) => h.id).join(", ")}; ends ${aEnd} ms`)
  if (path === "/") {
    // B: Story cards (About, Experience, Services, How to work with me), each row done in ≤ 710 ms.
    const cards = await p.evaluate(() => [...document.querySelectorAll("#story .st-card")].map((c) => c.getAttribute("aria-labelledby") ?? c.querySelector("[id]")?.id))
    const bEnd = await maxEnd(p, "#story .st-card, #story .st-in")
    ok(`/ @${tag} B: Story cards laid down (short About, Experience, Services, How to work with me), ≤ 710 ms a row`, cards.length === 4 && bEnd <= 710, `${cards.join(", ")}; ends ${bEnd} ms`)
  }
  if (path === "/about/") {
    const d = await p.evaluate(() => [...document.querySelectorAll(".hw-tick")].filter((e) => e.getClientRects().length).map((e) => getComputedStyle(e).getPropertyValue("--t").trim()))
    ok(`/about/ @${tag} D: How I work steps at 0 / 105 / 184 / 266 / 373 ms`, d.join(" ") === "0ms 105ms 184ms 266ms 373ms" || (tag === "390" && d.length === 0), d.join(" ") || "no ticks at this size")
    const cards = await p.evaluate(() => [...document.querySelectorAll("main .st-card")].map((c) => c.getAttribute("aria-labelledby")))
    const bEnd = await maxEnd(p, "main .st-card, main .st-in")
    ok(`/about/ @${tag} B: Skills card laid down, ≤ 710 ms`, cards.length >= 1 && bEnd <= 710, `${cards.join(", ")}; ends ${bEnd} ms`)
  }
  ok(`${path} @${tag} full: no script errors`, !errors.length, errors.slice(0, 2).join(" | "))
  await ctx.close()
}

// 2. C: the career chart prints with scroll (85% → 35%) and reverses.
{
  const { p, ctx } = await open("/")
  // The chart is the nearest ancestor of a month column that carries --p
  // (useScrollPrint sets it at once when motion is on); marked once.
  await p.evaluate(() => {
    let el = document.querySelector(".cc-month")
    while (el && !el.style?.getPropertyValue("--p")) el = el.parentElement
    el?.setAttribute("data-check-chart", "")
  })
  const at = async (frac) => {
    await p.evaluate((frac) => {
      const el = document.querySelector("[data-check-chart]")
      scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * frac, behavior: "instant" })
    }, frac)
    await sleep(120)
    return p.evaluate(() => {
      const el = document.querySelector("[data-check-chart]")
      return el ? Number(el.style.getPropertyValue("--p")) : null
    })
  }
  const p0 = await at(0.95)
  const pMid = await at(0.6)
  const p1 = await at(0.3)
  const pBack = await at(0.9)
  ok("/ C: career chart --p 0 below 85%, ~0.5 at 60%, 1 past 35%, back to 0 scrolling up", p0 === 0 && Math.abs(pMid - 0.5) < 0.05 && p1 === 1 && pBack === 0, `${p0} / ${pMid} / ${p1} / ${pBack}`)
  await ctx.close()
}

// 3. F (cover lift, row band) and G (nav bar), full and Motion off.
const coverAndBand = async (p) => {
  await p.evaluate(() => document.querySelector(".cv").scrollIntoView({ block: "center", behavior: "instant" }))
  await sleep(200)
  const restCv = await p.evaluate(() => getComputedStyle(document.querySelector(".cv-sheet")).transform)
  const cv = await p.$(".cv")
  await cv.hover()
  await sleep(400)
  const liftCv = await p.evaluate(() => getComputedStyle(document.querySelector(".cv-sheet")).transform)
  await p.evaluate(() => document.querySelector(".wr-row a")?.closest(".wr-row").scrollIntoView({ block: "center", behavior: "instant" }))
  await p.mouse.move(0, 0)
  await sleep(300)
  const row = await p.evaluateHandle(() => document.querySelector(".wr-row a").closest(".wr-row"))
  const restBand = await p.evaluate((r) => getComputedStyle(r.querySelector(".wr-band")).transform, row)
  await row.hover()
  await sleep(400)
  const band = await p.evaluate((r) => {
    const cs = getComputedStyle(r.querySelector(".wr-band"))
    return { t: cs.transform, dur: cs.transitionDuration }
  }, row)
  await p.mouse.move(0, 0)
  return { restCv, liftCv, restBand, band }
}
for (const mode of ["full", "off"]) {
  for (const path of ["/", "/work/"]) {
    const { p, ctx } = await open(path, mode)
    const r = await coverAndBand(p)
    const lifted = r.liftCv === "matrix(1, 0, 0, 1, -4, -6)"
    const bandIn = r.band.t === "none" || r.band.t === "matrix(1, 0, 0, 1, 0, 0)"
    if (mode === "full")
      ok(`${path} F full: cover lifts 4/6 px on hover, row band wipes in`, r.restCv === "none" && lifted && /matrix\(1, 0, 0, 1, -\d/.test(r.restBand) && bandIn && r.band.dur !== "0s", JSON.stringify(r))
    else ok(`${path} F Motion off: cover stays put, row band shows without sliding`, r.liftCv === "none" && bandIn && r.band.dur === "0s", JSON.stringify(r))
    await ctx.close()
  }
}
{
  const { p, ctx } = await open("/")
  const bar = async (id) => {
    await p.evaluate((id) => scrollTo({ top: document.getElementById(id).getBoundingClientRect().top + scrollY - innerHeight * 0.2, behavior: "instant" }), id)
    await sleep(500)
    return p.evaluate(() => {
      const ul = document.querySelector("[data-nav-links]")
      const nb = ul.querySelector(".nav-bar")
      const links = [...ul.querySelectorAll("a")]
      const x = parseFloat(nb.style.getPropertyValue("--x"))
      const under = links.find((a) => Math.abs(a.getBoundingClientRect().left - ul.getBoundingClientRect().left - x) < 1)
      return nb.hasAttribute("data-on") ? under?.textContent.trim() ?? "?" : "off"
    })
  }
  const seq = []
  for (const id of ["work", "story", "notes", "contact"]) if (await p.$(`#${id}`)) seq.push(`${id}:${await bar(id)}`)
  ok("/ G: nav bar under Work over #work, off over Story and Latest notes, under Contact over #contact", seq.join(" ") === ["work:Work", "story:off", ...(seq.some((s) => s.startsWith("notes")) ? ["notes:off"] : []), "contact:Contact"].join(" "), seq.join(" "))
  await ctx.close()
  const a = await open("/about/")
  const g = await a.p.evaluate(() => ({ current: document.querySelector('[data-nav-links] a[aria-current="page"]')?.textContent.trim(), bar: document.querySelector(".nav-bar").hasAttribute("data-on") }))
  ok("/about/ G: About marked current, no section bar", g.current === "About" && !g.bar, JSON.stringify(g))
  await a.ctx.close()
}

// 4. Reduced motion (OS) and Motion off (toggle): the end state, no movement.
for (const mode of ["reduced", "off"]) {
  for (const [path, vp, tag] of [
    ["/", DESK, "1440"],
    ["/", PHONE, "390"],
    ["/about/", DESK, "1440"],
    ["/work/", DESK, "1440"],
  ]) {
    const { p, ctx, errors } = await open(path, mode, vp)
    const s0 = await state(p)
    const pressed = await p.evaluate(() => document.querySelector("header button[aria-pressed]")?.getAttribute("aria-pressed"))
    await scrollThrough(p)
    const s1 = await state(p)
    ok(
      `${path} @${tag} ${mode}: no zone waits or plays, everything at rest top to bottom, no --p`,
      s0.motion === "reduced" && pressed === "true" && s0.zones.length === 0 && s1.zones.length === 0 && s0.unsettled === 0 && s1.unsettled === 0 && s1.p === 0,
      `motion ${s0.motion}, pressed ${pressed}, zones ${s0.zones.length}/${s1.zones.length}, not at rest ${s0.unsettled}/${s1.unsettled}, --p ${s1.p}`,
    )
    ok(`${path} @${tag} ${mode}: no script errors`, !errors.length, errors.slice(0, 2).join(" | "))
    await ctx.close()
  }
}

// 5. Motion switched off mid-page: whatever hadn't played settles at once.
// (An entrance already playing when the toggle is pressed runs out its
// ≤ 710 ms; the wait below lets the ones started by this scroll finish.)
for (const path of ["/", "/about/"]) {
  const { p, ctx } = await open(path)
  await p.evaluate(() => scrollTo({ top: innerHeight * 1.5, behavior: "instant" }))
  await sleep(1200)
  const before = await state(p)
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }))
  await p.click("header button[aria-pressed]")
  await sleep(80)
  const after = await state(p)
  ok(
    `${path} Motion off mid-page: waiting zones settle at once, nothing left to play`,
    before.zones.some((z) => z.v === "false") && after.motion === "reduced" && after.zones.length === 0 && after.unsettled === 0,
    `waiting before ${before.zones.filter((z) => z.v === "false").length}; after: zones ${after.zones.length}, not at rest ${after.unsettled}`,
  )
  await ctx.close()
}

await b.close()
console.log(results.join("\n"))
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0)
