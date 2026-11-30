import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { cn } from "~/lib/utils"

// shadcn/ui Sheet (Radix Dialog), restyled to Folio tokens: paper surface,
// square corners, ink overlay. Focus is trapped while open and returned on
// close; Esc and the overlay close it. Open/close motion is tw-animate-css,
// switched off with reduced motion in app/app.css.

function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger(props: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose(props: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-ink/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "top",
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & { side?: "top" | "right" }) {
  return (
    <SheetPrimitive.Portal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed z-50 flex flex-col bg-paper text-foreground transition ease-out data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:ease-in data-[state=open]:animate-in data-[state=open]:duration-200",
          side === "top" && "inset-x-0 top-0 max-h-dvh overflow-y-auto data-[state=closed]:slide-out-to-top-4 data-[state=open]:slide-in-from-top-4",
          side === "right" && "inset-y-0 right-0 w-full max-w-sm data-[state=closed]:slide-out-to-right-4 data-[state=open]:slide-in-from-right-4",
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={className} {...props} />
}

export { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger }
