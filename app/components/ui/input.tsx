import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "~/lib/utils"

const inputVariants = cva(
  "h-11 w-full min-w-0 rounded-none bg-transparent text-body transition-colors file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:focus-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "border border-input px-3 py-2 aria-invalid:border-2",
        // Design's form fields: ink baseline only (contact form)
        underline: "h-12 border-0 border-b border-input px-0.5 aria-invalid:border-b-2",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Input({ className, type, variant, ...props }: React.ComponentProps<"input"> & VariantProps<typeof inputVariants>) {
  return <input type={type} data-slot="input" className={cn(inputVariants({ variant }), className)} {...props} />
}

export { Input, inputVariants }
