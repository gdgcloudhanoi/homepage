import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-input bg-muted px-3 py-2 text-base transition-colors outline-none focus-visible:outline-hidden file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-ash focus-visible:border-ring focus-visible:bg-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-secondary disabled:text-ash forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] aria-invalid:border-destructive aria-invalid:focus-visible:border-destructive forced-colors:aria-invalid:border-2",
        className
      )}
      {...props}
    />
  )
}

export { Input }
