import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "~/lib/utils"

// Discipline markers and tags. Square by default (as in the design); swatch
// variants always pair the fill with ink text.
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-none border border-transparent font-mono whitespace-nowrap uppercase",
  {
    variants: {
      variant: {
        lime: "swatch-lime",
        cyan: "swatch-cyan",
        amber: "swatch-amber",
        // Neutral fill (design's "BACK-END" tag)
        neutral: "bg-rule text-foreground",
        outline: "border-input text-foreground",
      },
      size: {
        default: "px-2 py-0.5 text-label",
        sm: "px-1.5 py-0.5 text-micro",
      },
      shape: {
        square: "rounded-none",
        pill: "rounded-pill",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "default",
      shape: "square",
    },
  }
)

function Badge({
  className,
  variant,
  size,
  shape,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant, size, shape }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
