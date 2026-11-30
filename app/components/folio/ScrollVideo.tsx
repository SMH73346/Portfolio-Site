import * as React from "react"

import { Picture, hasImage } from "~/components/folio/Picture"
import { videos, type VideoKey } from "~/content/videos"
import { useMotion } from "~/lib/motion"
import { cn } from "~/lib/utils"

/** Whether the pipeline has made this scroll video (tools/images/build.mjs → videos.ts). */
export function hasVideo(key: string): key is VideoKey {
  return key in videos
}

/**
 * A full-page scroll video as a figure (T-078, owner 2026-11-27).
 * - The still (`still`, the video's first frame) shows first, through
 *   <Picture>: lazy and responsive. The video sits over it, `preload="none"`,
 *   muted, looping, inline, and appears only once it's actually playing.
 * - Mouse: plays on hover, pauses on leave. Keyboard: plays when the button
 *   gets focus (focus-visible), pauses on blur; Enter / Space toggles.
 *   Touch: tap the button to play or pause.
 * - Reduced motion or Motion off: nothing plays until the button is pressed.
 * - The button exists only after hydration (without JS: the still alone, no
 *   dead control). The box has the video's ratio, so nothing shifts (CLS 0).
 * Media comes from the site itself, so the CSP needs no change.
 */
export function ScrollVideo({
  still,
  video,
  sizes,
  label,
  className,
}: {
  still: string
  video: VideoKey
  sizes: string
  /** What plays, e.g. "the full Zarrar Cooling Services home page". */
  label: string
  className?: string
}) {
  const v = videos[video]
  const ref = React.useRef<HTMLVideoElement>(null)
  const { reduced, ready } = useMotion()
  const [hydrated, setHydrated] = React.useState(false)
  const [playing, setPlaying] = React.useState(false)
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => setHydrated(true), [])

  const play = () => {
    void ref.current?.play().catch(() => {})
  }
  const pause = () => ref.current?.pause()
  const auto = ready && !reduced
  // Motion switched off while playing: stop.
  React.useEffect(() => {
    if (reduced) ref.current?.pause()
  }, [reduced])

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ aspectRatio: `${v.width} / ${v.height}` }}
      onPointerEnter={(e) => e.pointerType === "mouse" && auto && play()}
      onPointerLeave={(e) => e.pointerType === "mouse" && pause()}
    >
      {hasImage(still) && <Picture image={still} sizes={sizes} className="h-full object-cover object-top" />}
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        width={v.width}
        height={v.height}
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onPlaying={() => setShown(true)}
        className={cn("absolute inset-0 size-full object-cover object-top", shown ? "opacity-100" : "opacity-0")}
      >
        <source src={v.webm} type="video/webm" />
        <source src={v.mp4} type="video/mp4" />
      </video>
      {hydrated && (
        <button
          type="button"
          // The name starts with the visible text (WCAG 2.5.3, Label in Name).
          aria-label={`${playing ? "Pause scroll" : "Play scroll"}: ${label}`}
          onClick={() => (playing ? pause() : play())}
          onFocus={(e) => auto && e.currentTarget.matches(":focus-visible") && play()}
          onBlur={pause}
          className="group absolute inset-0 flex items-end justify-start p-3 focus-visible:focus-ring"
        >
          <span aria-hidden="true" className="inline-flex min-h-8 items-center gap-1.5 bg-ink px-2.5 font-mono text-label text-paper">
            {playing ? "❚❚ Pause scroll" : "▶ Play scroll"}
          </span>
        </button>
      )}
    </div>
  )
}
