import * as React from "react"

import { cn } from "@/lib/utils"

function Marker({ off, on }: { off: string; on: string }) {
  const className =
    "shrink-0 font-mono text-code leading-6 whitespace-pre text-foreground peer-disabled:text-ash forced-colors:peer-disabled:text-[GrayText] peer-aria-invalid:text-destructive group-data-invalid/options:text-destructive forced-colors:peer-aria-invalid:underline forced-colors:group-data-invalid/options:underline"
  return (
    <>
      <span aria-hidden data-slot="option-mark" className={cn(className, "peer-checked:hidden")}>
        {off}
      </span>
      <span aria-hidden data-slot="option-mark" className={cn(className, "hidden peer-checked:inline")}>
        {on}
      </span>
    </>
  )
}

/**
 * A checkbox or radio of the public pages: a real input, hidden from sight, with
 * `[ ]` `[x]` or `( )` `(*)` in text. It needs no JavaScript, so it works
 * uncontrolled in a form that posts to a Server Action.
 */
function OptionMarker({
  type = "checkbox",
  hint,
  children,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & {
  type?: "checkbox" | "radio"
  /** Short note on the right, or below a label without room beside it. Part of the name of the input. */
  hint?: React.ReactNode
}) {
  return (
    <label
      data-slot="option"
      className={cn(
        "relative flex min-w-0 cursor-pointer gap-2 py-2 text-body has-checked:text-foreground has-disabled:cursor-not-allowed has-disabled:text-ash forced-colors:has-disabled:text-[GrayText] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-focus-visible:outline-solid dark:text-muted-foreground",
        className
      )}
    >
      <input type={type} className="peer sr-only" {...props} />
      {type === "radio" ? <Marker off="( )" on="(*)" /> : <Marker off="[ ]" on="[x]" />}
      {/* The hint goes below a label that has no room beside it. */}
      <span className="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-2">
        <span className="min-w-0 wrap-anywhere">{children}</span>
        {hint && (
          <span
            data-slot="option-hint"
            className="ml-auto min-w-0 text-right wrap-anywhere text-muted-foreground"
          >
            {hint}
          </span>
        )}
      </span>
    </label>
  )
}

/** A titled group of options under a hairline. `invalid` turns its markers red. */
function OptionGroup({
  legend,
  invalid,
  children,
  className,
  ...props
}: React.ComponentProps<"fieldset"> & {
  legend: React.ReactNode
  invalid?: boolean
}) {
  return (
    <fieldset
      data-slot="option-group"
      data-invalid={invalid || undefined}
      className={cn("group/options min-w-0 border-t pt-4", className)}
      {...props}
    >
      {/* Floated, so that it sits below the rule and not across it. */}
      <legend className="float-left mb-2 w-full font-bold text-foreground">{legend}</legend>
      <div className="clear-both flex flex-col">{children}</div>
    </fieldset>
  )
}

export { OptionGroup, OptionMarker }
