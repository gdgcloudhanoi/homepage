import { ArrowRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function EventRow({
  year,
  name,
  href,
  linkComponent: LinkComponent = "a",
  className,
  ...props
}: Omit<React.ComponentProps<"li">, "children"> & {
  year: React.ReactNode
  name: React.ReactNode
  href: string
  /** The app's link, such as `next/link`. */
  linkComponent?: React.ElementType
}) {
  return (
    <li
      data-slot="event-row"
      className={cn("@container border-b border-border", className)}
      {...props}
    >
      <LinkComponent
        href={href}
        {...(/^https?:/.test(href) && {
          target: "_blank",
          rel: "noopener noreferrer",
        })}
        className="group/event-row flex flex-wrap items-start gap-x-4 rounded-sm py-4 text-foreground outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:gap-x-6"
      >
        <span className="w-12 shrink-0 text-muted-foreground tabular-nums">
          {year}
        </span>{" "}
        {/* With enlarged text the name gets a line of its own below the year and the arrow.
            No min-w-0, so that it also wraps before a word has to break. */}
        <span className="max-w-full flex-1 font-medium wrap-break-word underline-offset-4 group-hover/event-row:underline @max-[15rem]:order-last @max-[15rem]:basis-full">
          {name}
        </span>
        <ArrowRightIcon
          aria-hidden
          className="mt-0.5 ml-auto size-5 shrink-0 text-primary transition-transform motion-safe:group-hover/event-row:translate-x-0.5"
        />
      </LinkComponent>
    </li>
  )
}

export { EventRow }
