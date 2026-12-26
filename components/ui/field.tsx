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

type FieldErrorValue = string | { message?: string } | null | undefined

/**
 * Error messages of the surrounding Field, or of a form control or group that
 * is not in one. Renders nothing without any, and a list when there are several
 * different ones.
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

  if (!content) return null

  const shared = {
    role: "alert",
    className: cn(
      "flex gap-2 text-caption leading-snug text-destructive",
      className
    ),
    children: (
      <>
        <span aria-hidden className="shrink-0 font-mono text-code leading-snug">
          [!]
        </span>
        <div className="min-w-0">{content}</div>
      </>
    ),
  }

  if (!inField) {
    const { style, ...rest } = props
    // For Base UI only: a plain element has no `render`.
    delete rest.render
    return (
      <div
        data-slot="field-error"
        style={typeof style === "function" ? undefined : style}
        {...shared}
        {...rest}
      />
    )
  }

  return (
    <FieldPrimitive.Error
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
