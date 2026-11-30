import * as React from "react"

import { useMotion } from "~/lib/motion"

type Swatch = "lime" | "cyan" | "amber"
type Word = { label: string; swatch: Swatch }

const swatchClass = { lime: "swatch-lime", cyan: "swatch-cyan", amber: "swatch-amber" } as const satisfies Record<Swatch, string>

// Timing ported from the hero-v1 tag (D27, FOLIO Work + Hero.dc.html). The
// CSS durations live in the `hero-word` utility (app/app.css); keep in sync.
const ROTATE_MS = 2600
const STAGGER_MS = 25
const OUT_MS = 360

/**
 * The globe hero's rotating discipline word (D27, restored in the v2 hero:
 * D53). Front-end → WordPress → Shopify, letters leaving upwards last-first
 * and the next word rising in, the box springing to the new width.
 *
 * Decorative and invisible to text: it's `aria-hidden`, and each letter is
 * drawn by CSS (`::before { content: attr(data-ch) }`), so it adds nothing
 * to `innerText` or the accessibility tree. The heading carries the words
 * as real text ("Front-end, WordPress and Shopify", screen-reader-only), so
 * the h1 reads once: "Front-end, WordPress and Shopify development, done
 * properly." `children` renders the underline in the current word's swatch.
 *
 * Prerender, no JS, reduced motion and Motion off show "Front-end", still.
 * CSS transitions only (D28). Paused offscreen and while the tab is hidden.
 */
export function RotatingWord({ words, children }: { words: readonly Word[]; children?: (swatch: string) => React.ReactNode }) {
  const { reduced, ready } = useMotion()
  const ref = React.useRef<HTMLSpanElement>(null)
  const indexRef = React.useRef(0)
  const [index, setIndex] = React.useState(0)
  const [phase, setPhase] = React.useState<"in" | "out" | "pre">("in")
  // Each word's width in em, measured once the font has loaded.
  const [widths, setWidths] = React.useState<number[] | null>(null)
  const live = ready && !reduced && widths !== null

  React.useEffect(() => {
    if (!ready || reduced || widths) return
    let cancelled = false
    const measure = () => {
      const el = ref.current?.querySelector<HTMLSpanElement>("[data-letters]")
      if (cancelled || !el?.parentElement) return
      const size = parseFloat(getComputedStyle(el).fontSize)
      const em = words.map((w) => {
        const probe = document.createElement("span")
        probe.setAttribute("data-letters", "")
        probe.style.cssText = "position:absolute;visibility:hidden;width:auto"
        for (const ch of w.label) {
          const s = document.createElement("span")
          s.setAttribute("data-ch", ch)
          probe.append(s)
        }
        el.parentElement!.append(probe)
        const px = probe.getBoundingClientRect().width
        probe.remove()
        return px / size
      })
      // Exact widths: padding the box would enlarge the painted h1 when the
      // word goes live and re-trigger LCP; the mask already allows overhang.
      if (em.every((v) => v > 0)) setWidths(em)
    }
    void document.fonts.ready.then(measure)
    return () => {
      cancelled = true
    }
  }, [ready, reduced, widths, words])

  React.useEffect(() => {
    if (!live) {
      indexRef.current = 0
      setIndex(0)
      setPhase("in")
      return
    }
    const el = ref.current!
    let visible = true
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
    })
    io.observe(el)
    const timers: number[] = []
    const cycle = () => {
      if (!visible || document.hidden) return
      const out = OUT_MS + STAGGER_MS * ((words[indexRef.current]?.label.length ?? 1) - 1)
      setPhase("out")
      timers.push(
        window.setTimeout(() => {
          indexRef.current = (indexRef.current + 1) % words.length
          setIndex(indexRef.current)
          setPhase("pre")
        }, out + 30),
        window.setTimeout(() => setPhase("in"), out + 90),
      )
    }
    const loop = window.setInterval(cycle, ROTATE_MS)
    return () => {
      io.disconnect()
      window.clearInterval(loop)
      timers.forEach(window.clearTimeout)
    }
  }, [live, words])

  const word = words[index] ?? words[0]
  if (!word) return null
  const letters = [...word.label]
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-live={live ? "" : undefined}
      data-phase={live ? phase : undefined}
      className="hero-word relative inline-block"
      style={live ? ({ "--word-w": `${widths[index] ?? 0}em` } as React.CSSProperties) : undefined}
    >
      {children?.(swatchClass[word.swatch])}
      <span data-letters="" className="relative">
        {letters.map((ch, i) => (
          <span key={`${index}-${i}`} data-ch={ch} style={{ "--i": letters.length - 1 - i } as React.CSSProperties} />
        ))}
      </span>
    </span>
  )
}
