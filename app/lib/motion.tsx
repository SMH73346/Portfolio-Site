import * as React from "react"

/**
 * Site-wide motion preference.
 *
 * Default comes from `prefers-reduced-motion`; the visitor can override it
 * with the MotionToggle, and the override is persisted in localStorage.
 * Until hydration `ready` is false and motion is treated as reduced, so
 * nothing animates before we know the preference.
 */

type MotionContextValue = {
  /** true when animation should be minimal / off */
  reduced: boolean
  /** false during prerender and before the preference has been read */
  ready: boolean
  toggle: () => void
}

const STORAGE_KEY = "folio:motion"
const QUERY = "(prefers-reduced-motion: reduce)"

const MotionContext = React.createContext<MotionContextValue | null>(null)

function readStored(): boolean | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY)
    return v === "reduced" ? true : v === "full" ? false : null
  } catch {
    return null
  }
}

function writeStored(reduced: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, reduced ? "reduced" : "full")
  } catch {
    // storage unavailable (private mode etc.) — preference lasts for the session
  }
}

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [reduced, setReduced] = React.useState(true)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia(QUERY)
    const stored = readStored()
    setReduced(stored ?? mq.matches)
    setReady(true)

    // Follow the OS setting until the visitor makes an explicit choice.
    const onChange = (e: MediaQueryListEvent) => {
      if (readStored() === null) setReduced(e.matches)
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  React.useEffect(() => {
    if (ready) document.documentElement.dataset.motion = reduced ? "reduced" : "full"
  }, [reduced, ready])

  const toggle = React.useCallback(() => {
    setReduced((r) => {
      writeStored(!r)
      return !r
    })
  }, [])

  const value = React.useMemo(() => ({ reduced, ready, toggle }), [reduced, ready, toggle])

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

export function useMotion() {
  const ctx = React.useContext(MotionContext)
  if (!ctx) throw new Error("useMotion must be used inside <MotionProvider>")
  return ctx
}
