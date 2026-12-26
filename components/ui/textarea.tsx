import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  // Rendered through the Base UI input so that a surrounding Field labels it.
  return (
    <InputPrimitive
      {...(props as InputPrimitive.Props)}
      render={<textarea />}
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full min-w-0 rounded-lg border border-input bg-muted p-3 text-base transition-colors outline-none placeholder:text-ash focus-visible:border-ring focus-visible:bg-background disabled:cursor-not-allowed disabled:bg-secondary disabled:text-ash aria-invalid:border-destructive aria-invalid:focus-visible:border-destructive",
        className
      )}
    />
  )
}

export { Textarea }
