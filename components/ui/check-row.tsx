import { CircleCheckBigIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function CheckRow({
  label,
  description,
  className,
  ...props
}: Omit<React.ComponentProps<"li">, "children"> & {
  label?: React.ReactNode
  description?: React.ReactNode
}) {
  return (
    <li
      data-slot="check-row"
      className={cn(
        "flex gap-2 py-2 text-body dark:text-foreground",
        className
      )}
      {...props}
    >
      {/* mt-1 centres the icon on the 24px first line. */}
      <CircleCheckBigIcon
        aria-hidden
        className="mt-1 size-4 shrink-0 text-foreground"
      />
      <div className="flex min-w-0 flex-col wrap-break-word md:flex-row md:gap-2">
        {label && (
          <span className="font-medium text-foreground md:not-last:max-w-1/2 md:not-last:shrink-0">
            {label}
          </span>
        )}
        {description && <span className="min-w-0">{description}</span>}
      </div>
    </li>
  )
}

export { CheckRow }
