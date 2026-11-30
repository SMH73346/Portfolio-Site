import * as React from "react"
import { useMotion } from "~/lib/motion"

/**
 * Rise-in for a list (Notes rows, T-019; the motion is the `rise-in` CSS
 * utility): items already on screen at hydration stay at rest (no flash —
 * the page is painted before JS runs, as for /work's h1, D31); items below
 * the fold wait at the start state and rise in once as they scroll into
 * view, 60 ms apart within each batch that arrives together (--k).
 * Reduced motion: nothing moves. `key` re-arms it when the list changes.
 */
export function useRiseIn<T extends HTMLElement>(key: string, selector = "[data-rise]") {
  const ref = React.useRef<T>(null)
  const { reduced, ready } = useMotion()

  React.useEffect(() => {
    const root = ref.current
    if (!root || !ready) return
    const items = [...root.querySelectorAll<HTMLElement>(selector)]
    if (reduced) {
      for (const el of items) delete el.dataset.inview
      return
    }
    const waiting = items.filter((el) => el.dataset.inview !== "true" && el.getBoundingClientRect().top >= window.innerHeight)
    for (const el of waiting) el.dataset.inview = "false"
    const io = new IntersectionObserver(
      (entries) => {
        let k = 0
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const el = e.target as HTMLElement
          el.style.setProperty("--k", String(k++))
          el.dataset.inview = "true"
          io.unobserve(el)
        }
      },
      { threshold: 0.15 },
    )
    for (const el of waiting) io.observe(el)
    return () => io.disconnect()
  }, [ready, reduced, key, selector])

  return ref
}
