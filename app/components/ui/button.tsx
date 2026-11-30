import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "~/lib/utils"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-2 rounded-none border border-transparent font-medium whitespace-nowrap select-none focus-visible:focus-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Ink fill, paper text — primary CTA ("Explore Projects"). Hover: a lime plate slips out 3px (G).
        default: "btn-press btn-plate plate-lime bg-primary text-primary-foreground active:translate-px",
        // As default, with an ink plate: pages without the discipline colours (the 404).
        ink: "btn-press btn-plate plate-ink bg-primary text-primary-foreground active:translate-px",
        // Lime fill, ink text. Hover: an ink plate slips out 3px.
        accent: "btn-press btn-plate plate-ink bg-accent text-accent-foreground active:translate-px",
        // Error red fill, paper text — destructive actions (label says what it does)
        destructive: "btn-press bg-destructive text-destructive-foreground hover:bg-destructive/90 active:translate-px",
        // Ink hairline, transparent — chips / secondary actions
        outline:
          "btn-press border-input bg-transparent text-foreground hover:bg-muted active:translate-px aria-expanded:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground",
        link: "h-auto px-0 text-foreground underline underline-offset-4 hover:decoration-2",
        // Print press (contact form): ink hairline + hard offset; hover fills ink,
        // press moves 1px into the shadow. Disabled = caption grey, no shadow.
        print:
          "btn-press border-input bg-transparent text-foreground shadow-press hover:bg-primary hover:text-primary-foreground active:translate-px active:bg-primary active:text-primary-foreground active:shadow-press-sm disabled:border-caption disabled:text-caption disabled:opacity-100 disabled:shadow-none",
      },
      size: {
        default: "h-11 px-5 text-sm",
        sm: "h-9 px-3.5 font-mono text-label uppercase",
        lg: "h-13 px-6 text-base",
        icon: "size-11",
      },
      shape: {
        square: "rounded-none",
        pill: "rounded-pill",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "square",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  shape = "square",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, shape, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
