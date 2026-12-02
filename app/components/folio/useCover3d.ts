import * as React from "react"

import { onIdle } from "~/lib/idle"
import { useMotion } from "~/lib/motion"
import type { Cover3d } from "~/three/cover3d"

/** Visitors who asked to save data get no optional 3D. */
function saveData(): boolean {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
}

/**
 * The 3D's WebGL2 context, made once at the first interaction (not during
 * hydration) and kept for the renderer. null without WebGL2: then no 3D code
 * is fetched at all.
 */
let made: { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext } | null | undefined
function webgl2() {
  if (made !== undefined) return made
  try {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" })
    made = gl ? { canvas, gl } : null
  } catch {
    made = null
  }
  return made
}

/** First signs of a visitor engaging with the page (passive, removed once one fires). */
const INTENT = ["scroll", "wheel", "pointermove", "pointerdown", "touchstart", "keydown"] as const

const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches

/**
 * The 3D cover moment (D56, T-080) for a list of case-study cards. Each
 * card's cover slot carries `data-cover-slot`. Off (and nothing fetched) with
 * reduced motion or Motion off, Save-Data, no WebGL2 (checked at the first
 * interaction, not during hydration), before hydration and
 * with JS off: the covers are plain HTML images, as before.
 *
 * The 3D code (`three` and app/three/cover3d.ts, one lazy chunk) is fetched
 * only after the page has loaded, at the visitor's first interaction, while
 * the list is within a screen of the viewport; the WebGL set-up then waits
 * for an idle moment (at most 300 ms). Covers already on screen by then stay flat
 * (no jump on something already seen); the others settle as they scroll in.
 * On desktop, each cover then leans toward the pointer.
 */
export function useCover3d(list: React.RefObject<HTMLElement | null>) {
  const { reduced, ready } = useMotion()

  React.useEffect(() => {
    const root = list.current
    if (!ready || reduced || !root || saveData()) return
    const slots = [...root.querySelectorAll<HTMLElement>("[data-cover-slot]")]
    if (!slots.length) return

    let ctl: Cover3d | null = null
    let cancelled = false
    let cancelIdle = () => {}
    const seen = new Set<Element>()
    const off: (() => void)[] = []

    const enter = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || seen.has(e.target)) continue
        seen.add(e.target)
        ctl?.settle(e.target as HTMLElement)
      }
    })

    const idle = () => new Promise<void>((resolve) => (cancelIdle = onIdle(resolve, 300)))

    async function load() {
      // One short task per step, each at an idle moment (at most 300 ms
      // away): the WebGL2 context (no WebGL2: stop, nothing fetched), the
      // download (network, off the main thread) and its evaluation, the
      // renderer on that context, then each cover's texture.
      await idle()
      if (cancelled) return
      const gl = webgl2()
      if (!gl) return
      const mod = await import("~/three/cover3d")
      if (cancelled) return
      await idle()
      if (cancelled) return
      ctl = mod.getCover3d(gl.canvas, gl.gl)
      if (!ctl) return
      if (__QA__) (window as unknown as { __cover3d?: unknown }).__cover3d = ctl.stats
      // Covers already on screen stay as they are; the rest settle on entry.
      // A cover only just coming in (its top in the bottom quarter) still
      // settles, so a quick scroll that beats the download isn't penalised.
      for (const s of slots) {
        const r = s.getBoundingClientRect()
        if (r.top < window.innerHeight * 0.75 && r.bottom > 0) seen.add(s)
        enter.observe(s)
      }
      // Each cover's texture (and the shader, once) at its own idle moment,
      // nearest first, so no start-up step is one long task.
      void (async () => {
        const byDistance = [...slots].sort((a, b) => Math.abs(a.getBoundingClientRect().top) - Math.abs(b.getBoundingClientRect().top))
        for (const s of byDistance) {
          await idle()
          if (cancelled) return
          ctl?.prepare(s)
        }
      })()
      if (!finePointer()) return
      for (const slot of slots) {
        const card = slot.closest<HTMLElement>(".cv") ?? slot
        const move = (e: PointerEvent) => {
          const r = slot.getBoundingClientRect()
          const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2))
          const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2))
          ctl?.tilt(slot, nx, ny)
        }
        const leave = () => ctl?.untilt(slot)
        card.addEventListener("pointermove", move, { passive: true })
        card.addEventListener("pointerleave", leave, { passive: true })
        off.push(() => {
          card.removeEventListener("pointermove", move)
          card.removeEventListener("pointerleave", leave)
        })
      }
    }

    // After `load`, at the visitor's first interaction (D21's intent rule),
    // while the list is within a screen of the viewport.
    // A visitor who loads the page and doesn't interact fetches nothing; one
    // who starts scrolling has the 3D ready before the covers arrive (the
    // home covers sit 1.2–1.7 screens down).
    let isNear = false
    let intent = window.scrollY > 0
    let started = false
    const maybeStart = () => {
      if (started || !isNear || !intent) return
      started = true
      near.disconnect()
      listen(false)
      const go = () => void load().catch(() => {})
      if (document.readyState === "complete") go()
      else window.addEventListener("load", go, { once: true })
    }
    const onIntent = () => {
      intent = true
      maybeStart()
    }
    const listen = (on: boolean) => {
      for (const type of INTENT) {
        if (on) window.addEventListener(type, onIntent, { passive: true, capture: true })
        else window.removeEventListener(type, onIntent, { capture: true })
      }
    }
    listen(true)
    const near = new IntersectionObserver(
      (entries) => {
        isNear = entries.some((e) => e.isIntersecting)
        maybeStart()
      },
      { rootMargin: "100% 0px 100% 0px" },
    )
    near.observe(root)

    return () => {
      cancelled = true
      listen(false)
      near.disconnect()
      enter.disconnect()
      cancelIdle()
      for (const f of off) f()
      ctl?.release(slots)
    }
  }, [list, ready, reduced])
}
