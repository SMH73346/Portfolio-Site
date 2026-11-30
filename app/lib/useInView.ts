import * as React from "react"
import { useMotion } from "~/lib/motion"

/**
 * Plays an entrance once, when enough of an element is in view.
 *
 * Sets `data-inview` on the element; the motion itself is CSS keyed off it:
 *  - no attribute: the final state (prerendered HTML, no JS, reduced motion,
 *    Motion off). The page already looks finished without this hook.
 *  - "false": the start state, set after hydration while the element is
 *    still out of view.
 *  - "true": the end state, with the transitions that get there.
 *
 * "Enough" is `ratio` of min(element height, viewport height), so a section
 * taller than the screen still plays (as in FOLIO Contact Motion.dc.html,
 * 0.35). An element already in view at hydration is marked "true" without
 * animating, so it never blinks out and back in.
 */
export function useInView<T extends HTMLElement>({ ratio = 0.35 }: { ratio?: number } = {}) {
  const ref = React.useRef<T>(null)
  const played = React.useRef(false)
  const { reduced, ready } = useMotion()

  React.useEffect(() => {
    const el = ref.current
    if (!el || !ready) return
    if (reduced) {
      delete el.dataset.inview
      return
    }
    if (played.current) {
      el.dataset.inview = "true"
      return
    }
    const visible = (rect: DOMRectReadOnly, shown: number) => {
      const vh = window.innerHeight
      return rect.height > 0 && shown / Math.min(rect.height, vh) >= ratio
    }
    const play = () => {
      played.current = true
      el.dataset.inview = "true"
    }
    const r = el.getBoundingClientRect()
    if (visible(r, Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0)))) {
      play()
      return
    }
    el.dataset.inview = "false"
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && visible(e.boundingClientRect, e.intersectionRect.height)) {
            play()
            io.disconnect()
          }
        }
      },
      { threshold: Array.from({ length: 51 }, (_, i) => i / 50) },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ready, reduced, ratio])

  return ref
}
