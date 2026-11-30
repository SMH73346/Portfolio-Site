import * as React from "react"

import { Shot } from "~/components/folio/Shot"
import { Badge } from "~/components/ui/badge"
import { cn } from "~/lib/utils"

// Note body blocks (FOLIO Notes.dc.html, post; T-019), as the MDX component
// map plus four components a note can use by name: <Callout>, <Figure>,
// <Diagram> and <Table>. Ink only, from existing tokens; nothing in the body animates.
// - h2 serif, h3 Inter semibold; ids come from remarkHeadingIds (the
//   "On this page" links).
// - Lists: small ink squares (note-ul), mono numbers (note-ol).
// - Inline code on paper-shade; code blocks with a filename bar, a Copy
//   button (after hydration; it announces "Copied") and a focusable <pre>
//   that scrolls on its own. No syntax colours.
// - Pull quote = the case study's "My role" style, overhanging to the right.
// - Figure: the image pipeline, or a placeholder slot while it's missing.
// - Diagram: an exported SVG shown whole at its own size (never cropped).
// - Table: a labelled, focusable scroll region with a caption; header cells
//   carry scope="col".

type Props<T extends keyof React.JSX.IntrinsicElements> = React.ComponentProps<T>

const H2 = (p: Props<"h2">) => <h2 {...p} className="mt-8 scroll-mt-8 font-display text-title text-pretty lg:mt-10" />
const H3 = (p: Props<"h3">) => <h3 {...p} className="mt-2 scroll-mt-8 font-sans text-lede font-semibold text-pretty" />
const P = (p: Props<"p">) => <p {...p} className="text-pretty" />
const Ul = (p: Props<"ul">) => <ul {...p} className="note-ul flex flex-col gap-2.5" />
const Ol = (p: Props<"ol">) => <ol {...p} className="note-ol flex flex-col gap-2.5" />
const A = ({ href = "", children, ...p }: Props<"a">) => {
  const external = /^https?:\/\//.test(href)
  // Downloads (files in /downloads/, or any PDF) also open in a new tab, so the reader keeps their place in the note.
  const download = href.startsWith("/downloads/") || /\.pdf(?:[?#]|$)/i.test(href)
  const newTab = external || download
  return (
    <a href={href} {...p} {...(newTab ? { target: "_blank", rel: external ? "noreferrer" : "noopener" } : {})} className="underline underline-offset-3 hover:decoration-2 focus-visible:focus-ring">
      {children}
      {newTab && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  )
}
const InlineCode = (p: Props<"code">) => <code {...p} className={cn("code-inline", p.className)} />

/** Text of a React subtree (the code inside a <pre>). */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ""
}

function CodeBlock({ children }: Props<"pre">) {
  const code = React.isValidElement<Record<string, unknown>>(children) ? children : null
  const lang = (code?.props["data-lang"] as string | undefined) ?? ""
  const title = (code?.props["data-title"] as string | undefined) ?? (lang ? lang.toUpperCase() : "Code")
  const text = textOf(code ? (code.props.children as React.ReactNode) : children).replace(/\n$/, "")
  const pre = React.useRef<HTMLPreElement>(null)
  const [ready, setReady] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => setReady(true), [])
  React.useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(t)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // No clipboard access: select the code so the reader can copy it.
      const range = document.createRange()
      if (pre.current) range.selectNodeContents(pre.current)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(range)
    }
  }

  return (
    <figure aria-label={`Code example: ${title}`} className="relative -mx-gutter flex flex-col bg-paper-shade lg:mx-0">
      <figcaption className="flex items-center justify-between gap-3 border-b border-rule pl-gutter lg:py-1.5 lg:pr-1.5 lg:pl-4">
        <span className="min-w-0 font-mono text-label wrap-anywhere">{title}</span>
        <span className="flex shrink-0 items-center gap-3">
          {lang && code?.props["data-title"] ? <span className="font-mono text-micro uppercase max-lg:hidden">{lang}</span> : null}
          {ready && (
            <button
              type="button"
              onClick={copy}
              aria-label={`Copy code from ${title}`}
              className="h-11 border-l border-rule px-4 font-mono text-label hover:bg-ink hover:text-paper focus-visible:focus-ring lg:h-9 lg:border lg:border-input lg:bg-paper-raised lg:px-3"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </span>
      </figcaption>
      <pre
        ref={pre}
        tabIndex={0}
        role="group"
        aria-label={`${title} source, scrolls sideways`}
        className="overflow-x-auto px-gutter py-4 font-mono text-body-sm leading-relaxed focus-visible:focus-ring lg:px-4 lg:py-5"
      >
        <code>{text}</code>
      </pre>
      <span role="status" className="sr-only">
        {copied ? `Copied the code from ${title}` : ""}
      </span>
    </figure>
  )
}

function PullQuote({ children }: Props<"blockquote">) {
  return (
    <figure className="border-y-2 border-ink py-4 lg:-mr-30 lg:py-7">
      <blockquote className="font-display text-title text-pretty">{children}</blockquote>
    </figure>
  )
}

/** A note's side remark ("Worth knowing"). */
export function Callout({ label = "Worth knowing", children }: { label?: string; children: React.ReactNode }) {
  return (
    <aside aria-label={label} className="flex flex-col gap-2.5 border border-input bg-paper-raised px-5 py-4 text-body shadow-sheet lg:px-6 lg:py-5">
      <Badge variant="lime" size="sm" className="self-start">
        {label}
      </Badge>
      <div className="flex flex-col gap-3">{children}</div>
    </aside>
  )
}

/** A figure from the image pipeline (key notes/<slug>/<name>), or its placeholder slot; wide at lg. */
export function Figure({ image, caption, wide = true }: { image: string; caption: string; wide?: boolean }) {
  return (
    <figure className={cn("flex flex-col gap-3", wide && "lg:-mr-82")}>
      <div className="bg-paper-raised p-2.5 shadow-sheet lg:p-4">
        <Shot image={image} sizes={wide ? "(width >= 64rem) 66vw, 100vw" : "(width >= 64rem) 680px, 100vw"} placeholder="[ Image to come ]" className="aspect-4/3 lg:aspect-2/1" />
      </div>
      <figcaption className="font-mono text-label text-caption">{caption}</figcaption>
    </figure>
  )
}

/** An exported diagram (SVG in public/images/notes/<slug>/): whole, at most its intrinsic width; the note also describes it in text. */
export function Diagram({ src, alt, width, height, caption }: { src: string; alt: string; width: number; height: number; caption?: string }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className="bg-paper-raised p-2.5 shadow-sheet lg:p-4">
        <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="mx-auto h-auto max-w-full" />
      </div>
      {caption && <figcaption className="font-mono text-label text-caption">{caption}</figcaption>}
    </figure>
  )
}

const TableCaption = React.createContext<{ id: string; caption: string } | null>(null)

/** Wraps a Markdown table to give it a caption: <Table caption="Table 1 — …">…</Table>. */
export function Table({ caption, children }: { caption: string; children: React.ReactNode }) {
  const id = React.useId()
  return <TableCaption.Provider value={{ id, caption }}>{children}</TableCaption.Provider>
}

function NoteTable({ children, ...p }: Props<"table">) {
  const ctx = React.useContext(TableCaption)
  return (
    <div
      role="region"
      tabIndex={0}
      {...(ctx ? { "aria-labelledby": ctx.id } : { "aria-label": "Table" })}
      className="-mx-gutter overflow-x-auto px-gutter focus-visible:focus-ring lg:mx-0 lg:px-0"
    >
      <table {...p} className="note-table w-full min-w-120 border-collapse text-body-sm lg:min-w-0 lg:text-body">
        {ctx && (
          <caption id={ctx.id} className="pb-2.5 text-left font-mono text-label text-caption">
            {ctx.caption}
          </caption>
        )}
        {children}
      </table>
    </div>
  )
}
// Rules and cell spacing are the note-table utility (app.css); header cells get scope.
const Th = (p: Props<"th">) => <th scope="col" {...p} className="text-left align-bottom font-mono text-micro font-medium uppercase" />

export const noteComponents = {
  h2: H2,
  h3: H3,
  p: P,
  ul: Ul,
  ol: Ol,
  a: A,
  code: InlineCode,
  pre: CodeBlock,
  blockquote: PullQuote,
  table: NoteTable,
  th: Th,
  Callout,
  Figure,
  Diagram,
  Table,
}
