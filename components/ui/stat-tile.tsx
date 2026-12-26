import { cn } from "@/lib/utils"

/** Lays out stat tiles: side by side from `md`, fewer per row when the text is enlarged, stacked below. */
function StatGroup({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="stat-group"
      className={cn(
        "grid divide-y divide-border border-t border-border md:grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] md:divide-x md:divide-y-0",
        className
      )}
      {...props}
    />
  )
}

function StatTile({
  value,
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  value: React.ReactNode
  label: React.ReactNode
}) {
  return (
    <div
      data-slot="stat-tile"
      // The label comes first in the HTML because a <dt> must precede its <dd>.
      className={cn(
        "flex min-w-0 flex-col-reverse justify-end gap-1 p-6 md:p-8",
        className
      )}
      {...props}
    >
      <dt className="text-body dark:text-foreground">{label}</dt>
      <dd className="text-[1.75rem] leading-normal font-bold text-foreground md:text-display">
        {value}
      </dd>
    </div>
  )
}

export { StatGroup, StatTile }
