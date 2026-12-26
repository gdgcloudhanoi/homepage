import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-lg border border-transparent px-2 text-caption leading-6 whitespace-nowrap transition-colors outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        // surface-dark is the dark theme's background, so step up one surface there.
        default: "bg-surface-dark text-on-dark dark:bg-surface-dark-elevated",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-danger-hover dark:text-destructive [a]:hover:bg-destructive/20 [a]:hover:text-danger-active dark:[a]:hover:bg-destructive/15 dark:[a]:hover:text-destructive",
        outline: "border-border text-foreground [a]:hover:bg-muted",
        ghost: "text-muted-foreground [a]:hover:bg-muted",
        link: "text-foreground underline underline-offset-4",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn(badgeVariants({ variant }), className) },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

/** The `badge-new` marker above a hero title or next to a new menu entry. */
function BadgeNew({
  children = "Mới",
  ...props
}: Omit<React.ComponentProps<typeof Badge>, "variant">) {
  return <Badge {...props}>{children}</Badge>
}

export { Badge, BadgeNew, badgeVariants }
