import { Link } from "react-router"

import { site } from "~/content/site"
import { cn } from "~/lib/utils"
import { SmhMark } from "./SmhMark"

/**
 * The site's name, linking home (O8): header, phone menu and footer (D44, D45).
 * The serif name alone, no mark, from sm up. Below sm the SMH mark stands
 * alone, 28px tall — the 360px header has no room for the name beside Motion
 * and MENU. The accessible name stays "<name> — home" and contains the
 * visible name (WCAG 2.5.3). `fold`: the header's mark folds in once per
 * session (T-075, D51); the menu and footer marks stay still.
 */
export function Wordmark({ className, onClick, fold = false }: { className?: string; onClick?: () => void; fold?: boolean }) {
  return (
    <Link
      to="/"
      aria-label={`${site.name} — home`}
      onClick={onClick}
      className={cn("inline-flex min-h-11 items-center font-display text-masthead whitespace-nowrap", className)}
    >
      <SmhMark className="h-7 sm:hidden" fold={fold} />
      <span className="max-sm:hidden">{site.name}</span>
    </Link>
  )
}
