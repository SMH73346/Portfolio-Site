import * as React from "react"

import { cn } from "~/lib/utils"

// A — section heading print-in (motion language, T-026). `text` marks the
// emphasised words with asterisks: "The *story* so far". The inked words are
// the heading's text, once (T-050): their cyan/amber copies are drawn by
// `ink-copies` (::before / ::after from data-text, not read by assistive tech
// and not in innerText / textContent). Motion is CSS (ph-word, ink-copies in
// app/app.css) keyed off the nearest ancestor's data-inview (useInView);
// without it the heading is just there.

type Word = { t: string; em: boolean; trail: string }

function words(text: string): Word[] {
  const out: Word[] = []
  let em = false
  for (const raw of text.split(" ")) {
    const opens = raw.startsWith("*")
    const closes = raw.replace(/[.,!?]$/, "").endsWith("*")
    const bare = raw.replace(/\*/g, "")
    // Trailing punctuation stays upright after an italic word ("*properly*.").
    const m = bare.match(/^(.*?)([.,!?]?)$/)!
    if (opens) em = true
    out.push({ t: m[1]!, em, trail: m[2]! })
    if (closes) em = false
  }
  return out
}

/** One word with its misregistration copies: the italic part on its <em>, so the copies are italic too. */
export function InkWord({ t, em, trail }: { t: string; em: boolean; trail: string }) {
  return (
    <>
      {t &&
        (em ? (
          <em className="ink-copies" data-text={t}>
            {t}
          </em>
        ) : (
          <span className="ink-copies" data-text={t}>
            {t}
          </span>
        ))}
      {trail && (
        <span className="ink-copies" data-text={trail}>
          {trail}
        </span>
      )}
    </>
  )
}

export function PrintHeading({
  as: Tag = "h2",
  text,
  id,
  className,
}: {
  as?: "h1" | "h2" | "h3"
  text: string
  id?: string
  className?: string
}) {
  const list = words(text)
  return (
    <Tag id={id} className={className}>
      {list.map((w, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span className="ph-word" style={{ "--i": i } as React.CSSProperties}>
            <InkWord {...w} />
          </span>
        </React.Fragment>
      ))}
    </Tag>
  )
}

/** The ink rule under a heading, drawn from the left (place in a `relative` wrapper). */
export function PrintRule({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("ph-rule", className)} />
}
