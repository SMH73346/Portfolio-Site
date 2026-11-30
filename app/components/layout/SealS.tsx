import * as React from "react"

import { cn } from "~/lib/utils"

/**
 * The folded "S" of the favicon (public/favicon.svg, O8), inline so it takes
 * `currentColor`: the Contact seals (envelope and "Message sent"). Same
 * geometry as the favicon; where the favicon paints the fold gap in lime, this
 * cuts it with a mask (as SmhMark does), so it works on any surface.
 * Decorative: the seals are aria-hidden. Mask id from useId.
 */
export function SealS({ className }: { className?: string }) {
  const cut = React.useId()
  const lower = "M40,130 H85 A45,45 0 0 1 85,220 H10"
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="-10 20 160 220"
      fill="none"
      stroke="currentColor"
      strokeWidth={40}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      <defs>
        <mask id={cut} maskUnits="userSpaceOnUse" x="-10" y="20" width="160" height="220">
          {/* stroke="none": it would inherit the 40-wide currentColor stroke and mask the edges */}
          <rect x="-10" y="20" width="160" height="220" fill="#fff" stroke="none" />
          <path d={lower} stroke="#000" strokeWidth={54} />
        </mask>
      </defs>
      <path d="M130,40 H55 A45,45 0 0 0 55,130" mask={`url(#${cut})`} />
      <path d={lower} />
    </svg>
  )
}
