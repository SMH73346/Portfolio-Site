import * as React from "react"

/**
 * G — which home-page section is being read (index into `ids`, or -1 above
 * the first one): the last section whose top has passed 35% of the viewport.
 * One passive, rAF-throttled scroll listener; off when `enabled` is false.
 * Visual only (the nav's current-section bar); aria-current stays for pages.
 * `endIsLast`: at the very bottom of the page the last section counts, even
 * if it's too short to reach the line ("On this page" in Notes).
 */
export function useCurrentSection(ids: readonly string[], enabled: boolean, { endIsLast = false }: { endIsLast?: boolean } = {}) {
  const [current, setCurrent] = React.useState(-1)
  const key = ids.join(",")

  React.useEffect(() => {
    if (!enabled) {
      setCurrent(-1)
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight * 0.35
      let idx = -1
      ids.forEach((id, i) => {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) idx = i
      })
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      setCurrent(endIsLast && atEnd && ids.length ? ids.length - 1 : idx)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
    // `key` stands for `ids`.
  }, [key, enabled, endIsLast])

  return current
}
