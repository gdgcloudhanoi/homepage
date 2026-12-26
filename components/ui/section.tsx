import { cn } from "@/lib/utils"

function Section({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="section"
      className={cn(
        "border-t border-border px-6 py-12 first:border-t-0 lg:px-20 lg:py-16",
        className
      )}
      {...props}
    />
  )
}

function SectionLabel({
  className,
  ...props
}: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="section-label"
      className={cn("mb-4 text-base font-bold text-foreground", className)}
      {...props}
    />
  )
}

export { Section, SectionLabel }
