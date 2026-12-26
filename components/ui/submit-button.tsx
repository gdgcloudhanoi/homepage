"use client"

import * as React from "react"
import { useFormStatus } from "react-dom"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/** A submit button that is busy while the surrounding form's action runs, or while `pending`. */
function SubmitButton({
  children = "Lưu",
  className,
  disabled,
  pending: pendingProp = false,
  pendingLabel = "Đang xử lý",
  ...props
}: React.ComponentProps<typeof Button> & {
  /** Marks the button busy for work that the form status does not cover. */
  pending?: boolean
  /** Announced by the spinner while the button is busy. */
  pendingLabel?: string
}) {
  const formStatus = useFormStatus()
  const pending = formStatus.pending || pendingProp

  return (
    <Button
      type="submit"
      data-slot="submit-button"
      aria-busy={pending || undefined}
      disabled={pending || disabled}
      // Keeps the focus on the button while the action runs.
      focusableWhenDisabled={pending}
      className={cn(
        "data-disabled:cursor-not-allowed data-disabled:bg-secondary data-disabled:text-ash! forced-colors:data-disabled:text-[GrayText]!",
        className
      )}
      {...props}
    >
      {pending && <Spinner aria-label={pendingLabel} />}
      {children}
    </Button>
  )
}

export { SubmitButton }
