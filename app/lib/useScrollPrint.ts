import * as React from "react"
import { useMotion } from "~/lib/motion"

/**
 * C — scroll-linked print progress (motion language, T-026). Sets `--p`
 * (0 → 1) on the element while its top travels from 85% to 35% of the
 * viewport; CSS derives everything else from it. Native scroll: no
 * smoothing, no pinning, and scrolling back up reverses it.
 * Reduced motion, Motion off, before hydration and without JS: no listener
 * and no `--p`, so the CSS default (1, fully printed) applies.
 */
export function useScrollPrint<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const { reduced, ready } = useMotion()

  React.useEffect(() => {
    const el = ref.current
    if (!el || !ready) return
    if (reduced) {
      el.style.removeProperty("--p")
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const vh = window.innerHeight
      const top = el.getBoundingClientRect().top
      const p = Math.max(0, Math.min(1, (0.85 * vh - top) / (0.5 * vh)))
      el.style.setProperty("--p", p.toFixed(3))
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
      el.style.removeProperty("--p")
    }
  }, [ready, reduced])

  return ref
}
