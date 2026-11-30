import * as React from "react"

import { cn } from "~/lib/utils"

/**
 * The folded SMH mark (O8), inline so it takes `currentColor`: ink on paper
 * and on sheets, paper on ink. Same geometry as public/brand/smh-mark.svg
 * (a cleaned copy of brand/smh-logo/smh-mark-mono.svg): each fold gap is a
 * mask, a real cut, so it works on any surface. Decorative here — the link
 * around it carries the name. Mask ids come from useId, so several marks on
 * one page (header, footer, menu) don't collide.
 *
 * `fold` (the header's mark only, T-075 / D51): its parts carry the hooks the
 * fold-in uses (app.css). It plays only while <html> has `data-mark-fold`,
 * which the pre-paint script in root.tsx sets once per session; otherwise,
 * and for every other mark, the mark is static.
 */
export function SmhMark({ className, fold: folds = false }: { className?: string; fold?: boolean }) {
  const id = React.useId()
  const m = (k: string) => `${id}-${k}`
  const cut = { stroke: "#000", strokeWidth: 50 }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 20 600 220"
      fill="none"
      stroke="currentColor"
      strokeWidth={40}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
      data-fold-mark={folds ? "" : undefined}
    >
      <defs>
        {(["s", "m", "h"] as const).map((k) => (
          <mask key={k} id={m(k)} maskUnits="userSpaceOnUse" x="-40" y="0" width="240" height="260">
            <rect x="-40" y="0" width="240" height="260" fill="#fff" />
            <path d={fold[k]} {...cut} />
          </mask>
        ))}
      </defs>
      <g transform="translate(10 0)">
        <path d="M130,40 H55 A45,45 0 0 0 55,130" mask={`url(#${m("s")})`} data-mk-rise="s" />
        <path d={fold.s} data-mk-fold="s" />
      </g>
      <g transform="translate(220 0)">
        <g mask={`url(#${m("m")})`} data-mk-rise="m">
          <path d="M0,220 V40" />
          <path d="M140,220 V40" />
        </g>
        <path d={fold.m} data-mk-fold="m" />
      </g>
      <g transform="translate(440 0)">
        <g mask={`url(#${m("h")})`} data-mk-rise="h">
          <path d="M0,40 V220" />
          <path d="M140,40 V220" />
        </g>
        <path d={fold.h} data-mk-fold="h" />
      </g>
    </svg>
  )
}

// The stroke that passes over each fold (and, 10 units wider, the gap it cuts).
const fold = {
  s: "M40,130 H85 A45,45 0 0 1 85,220 H10",
  m: "M0,40 L70,140 L140,40",
  h: "M0,130 H140",
} as const
