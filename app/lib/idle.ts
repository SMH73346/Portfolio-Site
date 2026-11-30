/**
 * Run `cb` in the next idle period (with a timeout so it always runs).
 * Safari has no requestIdleCallback: falls back to a short timeout.
 * Returns a cancel function. Browser only.
 */
export function onIdle(cb: () => void, timeout = 2000): () => void {
  if (typeof window.requestIdleCallback !== "function") {
    const id = window.setTimeout(cb, 50)
    return () => window.clearTimeout(id)
  }
  // Belt and braces: a plain timer as well, in case the idle callback's own
  // timeout is held back (it must never wait forever).
  let done = false
  const run = () => {
    if (done) return
    done = true
    window.cancelIdleCallback(id)
    window.clearTimeout(backup)
    cb()
  }
  const id = window.requestIdleCallback(run, { timeout })
  const backup = window.setTimeout(run, timeout + 250)
  return () => {
    done = true
    window.cancelIdleCallback(id)
    window.clearTimeout(backup)
  }
}
