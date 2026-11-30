// The static /404.html (T-032). It ships without React's scripts (a page
// served at any unknown URL can't hydrate), so this small same-origin script
// (allowed by the site's `script-src 'self'`; no inline script, no hash) does
// what NotFound.tsx does after mount:
//   1. the Motion preference (as app/lib/motion.tsx: stored choice, else the
//      OS setting) on html[data-motion], before first paint, and the Motion
//      toggle (the build prerenders its labels; see react-router.config.ts);
//   2. the entrance: html[data-nf="enter"] before first paint, then
//      data-state="enter" → "in" on the section;
//   3. the "Requested: <path>" row (text only) and the report link's body.
// Keep 3 in sync with app/lib/requestedPath.ts.
;(function () {
  var root = document.documentElement
  var stored = null
  try {
    stored = window.localStorage.getItem("folio:motion")
  } catch (e) {
    // storage unavailable: follow the OS setting
  }
  var mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  var reduced = stored === "reduced" ? true : stored === "full" ? false : mq.matches
  root.setAttribute("data-motion", reduced ? "reduced" : "full")
  root.setAttribute("data-nf", "enter")

  // The "Reduce motion" toggle (as app/lib/motion.tsx + MotionToggle.tsx):
  // same storage key and values, html[data-motion], and aria-pressed true
  // while motion is reduced (T-055). One label, prerendered by the build.
  function setMotion(next, store) {
    reduced = next
    root.setAttribute("data-motion", reduced ? "reduced" : "full")
    var button = document.querySelector("[data-motion-toggle]")
    if (button) button.setAttribute("aria-pressed", String(reduced))
    if (!store) return
    try {
      window.localStorage.setItem("folio:motion", reduced ? "reduced" : "full")
    } catch (e) {
      // storage unavailable: the choice lasts for this page view
    }
  }

  function motionToggle() {
    var button = document.querySelector("[data-motion-toggle]")
    if (!button) return
    button.disabled = false
    button.setAttribute("aria-pressed", String(reduced))
    button.addEventListener("click", function () {
      setMotion(!reduced, true)
    })
    // Follow the OS setting until the visitor makes an explicit choice.
    mq.addEventListener("change", function (e) {
      var choice = null
      try {
        choice = window.localStorage.getItem("folio:motion")
      } catch (err) {
        // storage unavailable
      }
      if (choice !== "reduced" && choice !== "full") setMotion(e.matches, false)
    })
  }

  var MAX_PATH_CHARS = 48

  function requestedPath(pathname) {
    var path = pathname
    try {
      path = decodeURIComponent(pathname)
    } catch (e) {
      // malformed %-escape: show it as it came
    }
    return /^\/404(\.html|\/)?$/.test(path) ? null : path
  }

  function shortPath(path) {
    var chars = Array.from(path)
    if (chars.length <= MAX_PATH_CHARS) return path
    var head = Math.ceil((MAX_PATH_CHARS - 1) / 2)
    var tail = MAX_PATH_CHARS - 1 - head
    return chars.slice(0, head).join("") + "…" + chars.slice(-tail).join("")
  }

  function ready() {
    var page = document.querySelector("[data-nf-page]")
    motionToggle()
    try {
      var path = requestedPath(window.location.pathname)
      if (path) {
        var shown = shortPath(path)
        var value = document.querySelector("[data-nf-path-value]")
        if (value) {
          value.textContent = shown
          if (shown !== path) value.setAttribute("title", path)
          value.closest("[data-nf-path]").hidden = false
        }
        // The prerendered href carries the subject only.
        document.querySelectorAll("a[data-nf-report]").forEach(function (a) {
          a.setAttribute("href", a.getAttribute("href") + "&body=" + encodeURIComponent("Requested: " + path))
        })
      }
    } finally {
      // Whatever happens above, the page ends up finished.
      if (!page) return root.removeAttribute("data-nf")
      page.setAttribute("data-state", "enter")
      root.removeAttribute("data-nf")
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          page.setAttribute("data-state", "in")
        })
      })
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready)
  else ready()
})()
