// Certificates section checks (T-030; on /about since D48, T-060): the image
// dialog's focus (Close first, Tab cycles Close → Verify, Esc returns focus
// to the image), keyboard and modified clicks, the cards' entrance (fade +
// rise 12px, 60 ms apart, once) and its reduced-motion end state, the
// collapsed list of the 4 WordPress projects (aria-expanded, keyboard, JS
// off), the no-JS image link, and the phone layout (no overflow, 44px Verify
// targets). Run with `npm run check`.
import puppeteer from "puppeteer-core"
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const base = process.argv[2] || "https://localhost:4443"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const ok = (name, pass, detail = "") => results.push(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
const b = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--ignore-certificate-errors"] })

const GOOGLE = 'a[href^="/images/certificates/google-it-automation/"]'
const PCAP = 'a[href^="/images/certificates/pcap-programming-essentials/"]'
const focused = (p) =>
  p.evaluate(() => {
    const a = document.activeElement
    return { tag: a?.tagName ?? "", text: (a?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40), href: a?.getAttribute("href") ?? "", inDialog: !!a?.closest('[role="dialog"]') }
  })
const dialogOpen = (p) => p.evaluate(() => !!document.querySelector('[role="dialog"]'))

async function page(vp = { width: 1440, height: 900 }, reduced = false) {
  const ctx = await b.createBrowserContext()
  const p = await ctx.newPage()
  await p.setViewport(vp)
  if (reduced) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await p.goto(`${base}/about/`, { waitUntil: "load" })
  await p.waitForFunction(() => document.documentElement.dataset.motion, { timeout: 10000 })
  await sleep(500)
  return { p, ctx }
}

// 1. Dialog focus: Close first, Tab cycles Close → Verify → Close, Esc returns to the image.
{
  const { p, ctx } = await page()
  await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), GOOGLE)
  await sleep(900)
  await p.click(GOOGLE)
  await p.waitForSelector('[role="dialog"]')
  await sleep(300)
  const first = await focused(p)
  await p.keyboard.press("Tab")
  const second = await focused(p)
  await p.keyboard.press("Tab")
  const third = await focused(p)
  const title = await p.evaluate(() => document.getElementById(document.querySelector('[role="dialog"]').getAttribute("aria-labelledby"))?.textContent)
  ok("dialog opens on click, focus on Close", first.inDialog && /^Close/.test(first.text), JSON.stringify(first))
  ok("dialog: Tab cycles Close → Verify → Close", second.inDialog && /^Verify credential/.test(second.text) && /^https:\/\/coursera\.org\/verify\//.test(second.href) && /^Close/.test(third.text), `${second.text} → ${third.text}`)
  ok("dialog is labelled by the certificate title", /Google IT Automation with Python/.test(title ?? ""), title ?? "none")
  await p.keyboard.press("Escape")
  await sleep(400)
  const back = await focused(p)
  ok("Esc closes the dialog and returns focus to the image", !(await dialogOpen(p)) && back.href.startsWith("/images/certificates/google-it-automation/"), JSON.stringify(back))
  // Keyboard: Enter on the focused image opens it too; PCAP (no Verify yet, C-008): Tab stays on Close.
  await p.focus(PCAP)
  await p.keyboard.press("Enter")
  await p.waitForSelector('[role="dialog"]')
  await sleep(300)
  await p.keyboard.press("Tab")
  const pcapTab = await focused(p)
  ok("Enter on an image opens the dialog; PCAP has only Close to Tab to", /^Close/.test(pcapTab.text) && pcapTab.inDialog, JSON.stringify(pcapTab))
  await p.keyboard.press("Escape")
  await sleep(400)
  // A modified click (open in new tab) opens the file, not the dialog.
  await p.keyboard.down("Control")
  await p.click(GOOGLE)
  await p.keyboard.up("Control")
  await sleep(500)
  ok("Ctrl+click on an image opens no dialog (the browser opens the file)", !(await dialogOpen(p)))
  await ctx.close()
}

// 2. Entrance: cards below the fold wait at the start state, then rise in 60 ms apart.
{
  const { p, ctx } = await page()
  const cards = () =>
    p.evaluate(() =>
      [...document.querySelectorAll("[aria-labelledby=\"certificates-python\"] .rise-in")].map((el) => {
        const cs = getComputedStyle(el)
        return { inview: el.dataset.inview ?? null, opacity: cs.opacity, transform: cs.transform, delay: cs.transitionDelay }
      }),
    )
  const before = await cards()
  await p.evaluate(() => document.querySelector("#certificates-python").scrollIntoView({ block: "start", behavior: "instant" }))
  await sleep(1000)
  const after = await cards()
  ok("cards wait out of view (opacity 0, 12px down)", before.length === 2 && before.every((c) => c.inview === "false" && c.opacity === "0" && /matrix\(1, 0, 0, 1, 0, 12\)/.test(c.transform)), JSON.stringify(before[0]))
  ok(
    "cards rise in once in view, 60 ms apart, and end at rest",
    after.every((c) => c.inview === "true" && c.opacity === "1" && c.transform === "none") && after.map((c) => c.delay.split(",")[0]).join(" ") === "0s 0.06s",
    after.map((c) => c.delay.split(",")[0]).join(" "),
  )
  // 3. The 4 WordPress projects: a collapsed list (D48) the button opens and closes.
  const state = () =>
    p.evaluate(() => {
      const btn = document.querySelector("[data-cert-toggle]")
      const list = document.getElementById(btn.getAttribute("aria-controls"))
      return { expanded: btn.getAttribute("aria-expanded"), hidden: getComputedStyle(list).display === "none", rows: list.querySelectorAll("li").length, verify: [...list.querySelectorAll('a[target="_blank"]')].filter((a) => a.getBoundingClientRect().height > 0).length, focus: document.activeElement === btn }
    })
  const closed0 = await state()
  await p.evaluate(() => document.querySelector("[data-cert-toggle]").scrollIntoView({ block: "center", behavior: "instant" }))
  await p.click("[data-cert-toggle]")
  const opened = await state()
  await p.keyboard.press("Enter")
  const closedAgain = await state()
  ok("guided projects: collapsed at first (aria-expanded=false, list hidden)", closed0.expanded === "false" && closed0.hidden && closed0.rows === 4, JSON.stringify(closed0))
  ok("guided projects: the button opens the list (4 rows, 4 Verify links), focus stays on it", opened.expanded === "true" && !opened.hidden && opened.verify === 4 && opened.focus, JSON.stringify(opened))
  ok("guided projects: Enter closes it again", closedAgain.expanded === "false" && closedAgain.hidden, JSON.stringify(closedAgain))
  await ctx.close()
}

// 4. Reduced motion: cards at rest with no entrance; the dialog opens without animation.
{
  const { p, ctx } = await page({ width: 1440, height: 900 }, true)
  // Scoped to the section: the home "Latest notes" rows share the rise-in entrance (D38).
  const s = await p.evaluate(() => [...document.querySelectorAll("#certificates .rise-in")].map((el) => [el.dataset.inview ?? null, getComputedStyle(el).opacity]))
  ok("reduced motion: every card at rest (no data-inview, opacity 1)", s.length === 2 && s.every(([v, o]) => v === null && o === "1"), JSON.stringify(s[0]))
  await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), GOOGLE)
  await p.click(GOOGLE)
  await p.waitForSelector('[role="dialog"]')
  const anim = await p.evaluate(() => getComputedStyle(document.querySelector('[data-slot="dialog-content"]')).animationName)
  ok("reduced motion: the dialog opens without animation", anim === "none", anim)
  await ctx.close()
}

// 5. Without JS the image is a link to the full-size file.
{
  const ctx = await b.createBrowserContext()
  const p = await ctx.newPage()
  await p.setJavaScriptEnabled(false)
  await p.setViewport({ width: 1440, height: 900 })
  await p.goto(`${base}/about/`, { waitUntil: "load" })
  const noJs = await p.evaluate(() => ({ button: getComputedStyle(document.querySelector("[data-cert-toggle]")).display, list: getComputedStyle(document.getElementById("certificates-web-list")).display }))
  ok("JS off: the guided projects list shows, its button is hidden", noJs.button === "none" && noJs.list !== "none", JSON.stringify(noJs))
  // Instant: without JS the page keeps scroll-behavior: smooth, and a click during the scroll misses.
  await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), GOOGLE)
  let res = null
  p.on("response", (r) => r.request().isNavigationRequest() && (res = r))
  // Wait for the navigation itself (a fixed sleep was too short when the whole suite runs).
  await Promise.all([p.waitForNavigation({ timeout: 15000 }).catch(() => null), p.click(GOOGLE)])
  ok("JS off: the image opens the full-size file", res?.status() === 200 && /\/images\/certificates\/google-it-automation\/1600\.webp$/.test(p.url()) && /image\/webp/.test(res.headers()["content-type"] ?? ""), `${res?.status()} ${p.url().replace(base, "")}`)
  await ctx.close()
}

// 6. Phone (375): no horizontal overflow; Verify links are 44px tall.
{
  const { p, ctx } = await page({ width: 375, height: 812, isMobile: true, hasTouch: true })
  await p.evaluate(() => document.querySelector("[data-cert-toggle]").click())
  await sleep(200)
  const s = await p.evaluate(() => {
    const sec = document.getElementById("certificates")
    const wide = [...sec.querySelectorAll("*")].filter((el) => el.getBoundingClientRect().right > innerWidth + 0.5 && !el.closest(".cv-under")).length
    const small = [...sec.querySelectorAll('a[target="_blank"]')].filter((a) => a.getBoundingClientRect().height < 44).length
    return { overflow: document.documentElement.scrollWidth - innerWidth, wide, small }
  })
  ok("375: no horizontal overflow in Certificates; Verify targets ≥ 44px", s.overflow === 0 && s.small === 0, JSON.stringify(s))
  await ctx.close()
}

await b.close()
console.log(results.join("\n"))
