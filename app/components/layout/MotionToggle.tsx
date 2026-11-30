import { Button } from "~/components/ui/button"
import { useMotion } from "~/lib/motion"

/**
 * "Reduce motion" (T-055): a toggle button, pressed while motion is reduced
 * (aria-pressed; the outline pill fills with ink when pressed). One label in
 * every state, so nothing shifts at hydration. Disabled in the prerendered
 * HTML (it needs JS), enabled after hydration once the stored / OS preference
 * has been read. Same `folio:motion` key as public/404.js (D39).
 */
export function MotionToggle() {
  const { reduced, ready, toggle } = useMotion()

  return (
    <Button
      variant="outline"
      size="sm"
      shape="pill"
      // Below lg it sits beside MENU at 360, as a 44px target; from lg a
      // smaller 32px pill in the nav row.
      className="h-11 px-3 text-micro lg:h-8"
      // The static 404.html has no React: the build enables this button and
      // public/404.js drives it (react-router.config.ts).
      data-motion-toggle=""
      aria-pressed={ready ? reduced : undefined}
      disabled={!ready}
      onClick={toggle}
    >
      Reduce motion
    </Button>
  )
}
