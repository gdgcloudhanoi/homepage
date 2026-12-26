"use client"

import * as React from "react"
import { Field as FieldPrimitive } from "@base-ui/react/field"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

function FieldSet({ className, ...props }: React.ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn("flex min-w-0 flex-col gap-4", className)}
      {...props}
    />
  )
}

function FieldLegend({
  className,
  variant = "legend",
  ...props
}: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "mb-4 text-base data-[variant=label]:font-medium data-[variant=legend]:font-bold",
        className
      )}
      {...props}
    />
  )
}

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "group/field-group @container/field-group flex w-full min-w-0 flex-col gap-5",
        className
      )}
      {...props}
    />
  )
}

const fieldVariants = cva("group/field flex w-full min-w-0 gap-2", {
  variants: {
    orientation: {
      vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
      horizontal: "flex-row items-center has-[>[data-slot=field-content]]:items-start",
      responsive:
        "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start [&>.sr-only]:w-auto",
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
})

// Base UI's error part throws outside a Field.
const InField = React.createContext(false)

/**
 * One control with its label, description and errors. A Base UI control inside it
 * (Input, Textarea, SelectTrigger, InputOTP) gets `aria-labelledby` and
 * `aria-describedby` by itself, and `aria-invalid` when `invalid` is set.
 */
function Field({
  className,
  orientation = "vertical",
  ...props
}: Omit<FieldPrimitive.Root.Props, "className"> &
  VariantProps<typeof fieldVariants> & { className?: string }) {
  return (
    <InField.Provider value={true}>
      <FieldPrimitive.Root
        data-slot="field"
        data-orientation={orientation}
        className={cn(fieldVariants({ orientation }), className)}
        {...props}
      />
    </InField.Provider>
  )
}

function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-content"
      className={cn("flex min-w-0 flex-auto flex-col gap-0.5", className)}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: Omit<FieldPrimitive.Label.Props, "className"> & { className?: string }) {
  return (
    <FieldPrimitive.Label
      render={<Label />}
      data-slot="field-label"
      className={cn(
        "w-fit leading-snug data-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

function FieldDescription({
  className,
  ...props
}: Omit<FieldPrimitive.Description.Props, "className"> & {
  className?: string
}) {
  return (
    <FieldPrimitive.Description
      data-slot="field-description"
      className={cn(
        "text-caption leading-normal text-muted-foreground [&>a]:underline [&>a]:underline-offset-4",
        className
      )}
      {...props}
    />
  )
}

/** Every message on the page, with its text after the last commit. */
const lastTexts = new WeakMap<Element, string | null>()

/**
 * Whether an error interrupts a screen reader, as `role="alert"` does. Of several that
 * appear or change together, only the first visible one of the form.
 */
function useAlert(content: React.ReactNode) {
  const ref = React.useRef<HTMLDivElement>(null)
  const checked = React.useRef<string | null>(null)
  const [alert, setAlert] = React.useState(true)

  // Layout effects run once all messages of a commit are in the page, and before a screen
  // reader sees them, so a role that goes away here is never announced.
  React.useLayoutEffect(() => {
    const text = ref.current?.textContent ?? null
    if (text === checked.current) return
    checked.current = text
    if (!ref.current) return
    const form = ref.current.closest("form")
    const changed = Array.from(
      (form ?? document).querySelectorAll('[data-slot="field-error-text"]')
    ).filter(
      (other) =>
        other.closest("form") === form &&
        lastTexts.get(other) !== other.textContent
    )
    // One in a closed part of the form can't be announced, so it doesn't silence the others.
    const first =
      changed.find((other) => other.getClientRects().length > 0) ?? changed[0]
    setAlert(first === ref.current)
  }, [content])
  React.useEffect(() => {
    if (ref.current) lastTexts.set(ref.current, ref.current.textContent)
  })

  return { ref, alert }
}

type FieldErrorValue = string | { message?: string } | null | undefined

/**
 * Error messages of the surrounding Field, or of a form control or group that
 * is not in one. Renders nothing without any, and a list when there are several
 * different ones. When several fields get an error at once, only the first is an
 * alert: move the focus to its control, which reads the message as its description.
 */
function FieldError({
  className,
  children,
  errors,
  ...props
}: Omit<FieldPrimitive.Error.Props, "className" | "match"> & {
  className?: string
  /** Messages from a server action or a form library. Duplicates show once. */
  errors?: FieldErrorValue[]
}) {
  const messages = [
    ...new Set(
      (errors ?? [])
        .map((error) => (typeof error === "string" ? error : error?.message))
        .filter((message): message is string => Boolean(message))
    ),
  ]
  const content =
    children ??
    (messages.length > 1 ? (
      <ul className="flex list-disc flex-col gap-1 pl-4">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ) : (
      messages[0]
    ))

  const inField = React.useContext(InField)
  const { ref, alert } = useAlert(content)

  if (!content) return null

  // A new element for a new role: screen readers announce an alert that is added.
  const key = alert ? "alert" : "quiet"
  const shared = {
    role: alert ? "alert" : undefined,
    className: cn(
      "flex gap-2 text-caption leading-snug text-destructive",
      className
    ),
    children: (
      <>
        <span aria-hidden className="shrink-0 font-mono text-code leading-snug">
          [!]
        </span>
        <div
          ref={ref}
          // With a role of its own it is not one of those to choose from.
          data-slot={"role" in props ? undefined : "field-error-text"}
          className="min-w-0"
        >
          {content}
        </div>
      </>
    ),
  }

  if (!inField) {
    const { style, ...rest } = props
    // For Base UI only: a plain element has no `render`.
    delete rest.render
    return (
      <div
        key={key}
        data-slot="field-error"
        style={typeof style === "function" ? undefined : style}
        {...shared}
        {...rest}
      />
    )
  }

  return (
    <FieldPrimitive.Error
      key={key}
      match
      data-slot="field-error"
      {...shared}
      {...props}
    />
  )
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-separator"
      className={cn("relative h-5 text-caption", className)}
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          data-slot="field-separator-content"
          className="relative mx-auto block w-fit bg-background px-2 leading-5 text-muted-foreground"
        >
          {children}
        </span>
      )}
    </div>
  )
}

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  type FieldErrorValue,
}
