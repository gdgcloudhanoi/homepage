import { ArrowRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function NoticeBar({
  label,
  href,
  linkComponent: LinkComponent = "a",
  className,
  ...props
}: Omit<React.ComponentProps<"a">, "children" | "href"> & {
  label: React.ReactNode
  href: string
  /** The app's link, such as `next/link`. */
  linkComponent?: React.ElementType
}) {
  return (
    <LinkComponent
      data-slot="notice-bar"
      href={href}
      {...(/^https?:/.test(href) && {
        target: "_blank",
        rel: "noopener noreferrer",
      })}
      className={cn(
        "group/notice-bar flex items-center justify-center gap-2 border-b border-border bg-muted px-6 py-2.5 text-center text-caption text-body outline-none focus-visible:outline-hidden forced-colors:focus-visible:-outline-offset-2 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset lg:px-20 dark:text-foreground",
        className
      )}
      {...props}
    >
      <span className="min-w-0">{label}</span>
      <ArrowRightIcon
        aria-hidden
        className="size-4 shrink-0 text-primary transition-transform motion-safe:group-hover/notice-bar:translate-x-0.5"
      />
    </LinkComponent>
  )
}

export { NoticeBar }
