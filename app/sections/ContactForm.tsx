import * as React from "react"

import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Textarea } from "~/components/ui/textarea"
import { SealS } from "~/components/layout/SealS"
import { contact, site } from "~/content/site"
import { useMotion } from "~/lib/motion"
import { cn } from "~/lib/utils"
import { track } from "~/lib/analytics"

// Contact form (ContactForm.dc.html): idle, focus, error, sending, success,
// failure. Delivery: Formspree (O14), VITE_CONTACT_ENDPOINT at build time.
// Without JS it's a plain POST to Formspree (their confirmation page). With
// JS: client validation, then fetch with `Accept: application/json`;
// Formspree's field errors go under their field, anything else is a failure.
// Without an endpoint the form renders but can't be sent.
const endpoint: string | undefined = import.meta.env.VITE_CONTACT_ENDPOINT || undefined

const fields = ["name", "email", "message"] as const
type Field = (typeof fields)[number]
type Values = Record<Field, string>
type Errors = Partial<Record<Field, string>>
type Status = "idle" | "sending" | "sent" | "failed"

const empty: Values = { name: "", email: "", message: "" }

function validate(v: Values): Errors {
  const e: Errors = {}
  if (!v.name.trim()) e.name = contact.errors.name
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = contact.errors.email
  if (v.message.trim().length < 10) e.message = contact.errors.message
  return e
}

const isPlaceholder = (s: string) => s.startsWith("[")
const isField = (f: unknown): f is Field => fields.includes(f as Field)

export function ContactForm({ className }: { className?: string }) {
  const { reduced, ready } = useMotion()
  const id = React.useId()
  const fieldId = (f: Field) => `${id}-${f}`
  const errorId = (f: Field) => `${id}-${f}-error`

  const [values, setValues] = React.useState<Values>(empty)
  const [errors, setErrors] = React.useState<Errors>({})
  const [status, setStatus] = React.useState<Status>("idle")
  const [stamp, setStamp] = React.useState<"pre" | "on" | undefined>(undefined)
  const panel = React.useRef<HTMLDivElement>(null)
  const focusAfter = React.useRef<Field | "panel" | null>(null)

  // Focus moves after the DOM has the new state (first invalid field, the
  // success panel, or the name field after "Send another message").
  React.useEffect(() => {
    const target = focusAfter.current
    if (!target) return
    focusAfter.current = null
    if (target === "panel") panel.current?.focus()
    else document.getElementById(fieldId(target))?.focus()
  })

  // "Start a project" (hero, T-068) links to #start-project, this form: ask
  // for the project and mark the enquiry. Plain anchors, so it also follows
  // later hash changes on the same page.
  const [project, setProject] = React.useState(false)
  React.useEffect(() => {
    const check = () => setProject(window.location.hash === contact.project.hash)
    check()
    window.addEventListener("hashchange", check)
    return () => window.removeEventListener("hashchange", check)
  }, [])

  // Success panel stamps in (skipped with reduced motion).
  React.useEffect(() => {
    if (stamp !== "pre") return
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setStamp("on")))
    return () => cancelAnimationFrame(raf)
  }, [stamp])

  function change(f: Field) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = { ...values, [f]: e.target.value }
      setValues(next)
      // Live per field, once its error is showing.
      if (errors[f]) setErrors({ ...errors, [f]: validate(next)[f] })
    }
  }

  function showErrors(e: Errors) {
    setErrors(e)
    focusAfter.current = fields.find((f) => e[f]) ?? null
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!endpoint || status === "sending") return
    const invalid = validate(values)
    if (Object.keys(invalid).length) {
      setStatus("idle")
      showErrors(invalid)
      return
    }
    setErrors({})
    setStatus("sending")
    const data = new FormData(e.currentTarget)
    data.set("_subject", `${project ? contact.project.subject : contact.subject} from ${values.name.trim()}`)
    try {
      const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
      if (res.ok) {
        track("contact-submit")
        setStatus("sent")
        setStamp(reduced ? undefined : "pre")
        focusAfter.current = "panel"
        return
      }
      const body = (await res.json().catch(() => null)) as { errors?: { field?: string; message?: string }[] } | null
      const list = body?.errors ?? []
      const fieldErrors: Errors = {}
      for (const err of list) if (isField(err.field) && err.message) fieldErrors[err.field] = err.message
      if (Object.keys(fieldErrors).length && list.every((err) => isField(err.field))) {
        setStatus("idle")
        showErrors(fieldErrors)
      } else {
        setErrors(fieldErrors)
        setStatus("failed")
      }
    } catch {
      setStatus("failed")
    }
  }

  function reset() {
    setValues(empty)
    setErrors({})
    setStatus("idle")
    setStamp(undefined)
    focusAfter.current = "name"
  }

  const frame = cn("border-rule max-lg:border-t max-lg:pt-5 lg:border-l lg:pl-12", className)

  if (status === "sent") {
    return (
      <div className={frame}>
        <div
          ref={panel}
          tabIndex={-1}
          aria-labelledby={`${id}-sent`}
          data-stamp={stamp}
          className="stamp-panel relative mt-7 flex flex-col items-start gap-3 border border-input bg-paper-raised px-8 pt-13 pb-8 focus-visible:focus-ring"
        >
          <div
            aria-hidden="true"
            className="stamp-seal absolute -top-6 left-8 flex size-12 items-center justify-center rounded-pill border border-ink swatch-lime"
          >
            <SealS className="h-7" />
          </div>
          <h3 id={`${id}-sent`} className="text-title">
            Message <em>sent</em>.
          </h3>
          <p>{contact.success}</p>
          <Button type="button" variant="link" className="mt-2 min-h-11 px-0 font-mono text-label" onClick={reset}>
            Send another message
          </Button>
        </div>
      </div>
    )
  }

  const sending = status === "sending"
  const live = !endpoint ? contact.notConnected : sending ? contact.sending : ""

  return (
    <form
      action={endpoint}
      method="post"
      // Native validation without JS; ours once hydrated.
      noValidate={ready}
      onSubmit={onSubmit}
      aria-labelledby={`${id}-title`}
      aria-busy={sending || undefined}
      id={contact.project.hash.slice(1)}
      className={cn("flex scroll-mt-24 flex-col gap-5", frame)}
    >
      <h3 id={`${id}-title`} className="sr-only">
        Send a message
      </h3>
      {/* T-071: the booking link, beside the form and where "Start a project"
          lands; nothing until site.booking.href is set. A plain link (no
          embed), so the CSP doesn't change; clicks are "booking-click". */}
      {site.booking.href && (
        <p className="font-mono text-label">
          {site.booking.lead}{" "}
          <a href={site.booking.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center lg:min-h-6">
            <span className="ld">{site.booking.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      )}
      {fields.map((f) => {
        const err = errors[f]
        const common = {
          id: fieldId(f),
          name: f,
          value: values[f],
          onChange: change(f),
          required: true,
          "aria-invalid": err ? true : undefined,
          "aria-describedby": err ? errorId(f) : undefined,
          className: "peer",
        }
        return (
          <div key={f} className="flex flex-col gap-1.5">
            <Label htmlFor={fieldId(f)}>{f}</Label>
            <div className="relative">
              {f === "message" ? (
                <Textarea {...common} rows={4} className="resize-y" placeholder={project ? contact.project.placeholder : undefined} />
              ) : (
                <Input {...common} type={f === "email" ? "email" : "text"} autoComplete={f} variant="underline" />
              )}
              <span aria-hidden="true" className="field-line" />
            </div>
            {err && (
              <p id={errorId(f)} className="text-body-sm text-destructive">
                {err}
              </p>
            )}
          </div>
        )
      })}

      {/* Spam honeypot (Formspree drops submissions that fill it) and the
          default subject; JS sets "… from {name}" just before sending. */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor={`${id}-gotcha`}>Leave this field empty</label>
        <input id={`${id}-gotcha`} type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="_subject" value={contact.subject} />
      {project && <input type="hidden" name="enquiry" value="project" />}

      {status === "failed" && (
        <div role="alert" className="flex flex-col gap-2.5 border border-input px-4 py-3.5">
          <p className="font-medium text-destructive">{contact.failed}</p>
          <p className="text-body-sm">{contact.failedHelp}</p>
          <ul className="flex flex-col font-mono text-label">
            <li>
              {isPlaceholder(site.email) ? (
                <span className="inline-flex min-h-8 items-center">{site.email}</span>
              ) : (
                <a href={`mailto:${site.email}`} className="inline-flex min-h-8 items-center">
                  <span className="ld">{site.email}</span>
                </a>
              )}
            </li>
            {site.profiles.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center">
                  <span className="ld">{l.label}</span>&nbsp;<span aria-hidden="true" className="ln-ne">↗</span><span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button
        type="submit"
        variant="print"
        size="lg"
        className="self-start px-7 max-lg:w-full"
        disabled={!endpoint || sending}
      >
        {sending ? "Sending…" : status === "failed" ? "Try again" : "Send message"}
      </Button>
      <p role="status" className="font-mono text-label text-caption">
        {live}
      </p>
    </form>
  )
}
