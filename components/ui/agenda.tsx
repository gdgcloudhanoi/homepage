import { cn } from "@/lib/utils"

type AgendaItem = {
  start: string
  end: string
  title: string
  /** Type of session, such as "Techtalk". Leave it out for breaks. */
  kind?: string
  speaker?: { name: string; role?: string }
}

const defaultColumns = {
  time: "Thời gian",
  session: "Phiên",
  speaker: "Diễn giả",
}

// Below `md` the table turns into stacked blocks. `display: block` drops the table
// semantics in browsers, so the ARIA roles spell them out.
function Agenda({
  items,
  columns = defaultColumns,
  className,
  ...props
}: Omit<React.ComponentProps<"table">, "children"> & {
  items: readonly AgendaItem[]
  columns?: { time: string; session: string; speaker: string }
}) {
  return (
    <table
      role="table"
      data-slot="agenda"
      className={cn(
        "w-full text-left text-body max-md:block dark:text-foreground",
        className
      )}
      {...props}
    >
      <thead role="rowgroup" className="max-md:sr-only">
        <tr
          role="row"
          className="border-b border-hairline-strong text-foreground"
        >
          <th
            role="columnheader"
            scope="col"
            className="w-36 py-2 pr-6 font-bold"
          >
            {columns.time}
          </th>
          <th role="columnheader" scope="col" className="py-2 pr-6 font-bold">
            {columns.session}
          </th>
          <th
            role="columnheader"
            scope="col"
            className="w-[34%] py-2 font-bold"
          >
            {columns.speaker}
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="divide-y divide-border max-md:block">
        {items.map(({ start, end, title, kind, speaker }) => (
          <tr
            key={`${start} ${title}`}
            role="row"
            data-slot="agenda-row"
            className="align-top max-md:block max-md:py-4 max-md:first:pt-0"
          >
            <td
              role="cell"
              className="py-4 pr-6 font-medium text-foreground tabular-nums max-md:block max-md:p-0 max-md:text-caption"
            >
              {start} - {end}
            </td>
            <td
              role="cell"
              colSpan={speaker ? undefined : 2}
              className="py-4 pr-6 wrap-anywhere max-md:block max-md:p-0"
            >
              {kind && (
                <span className="block text-caption text-muted-foreground">
                  {kind}
                </span>
              )}
              <span
                className={
                  kind || speaker
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
                }
              >
                {title}
              </span>
            </td>
            {speaker && (
              <td
                role="cell"
                className="py-4 wrap-anywhere max-md:block max-md:p-0 max-md:pt-2"
              >
                <span className="block text-foreground">{speaker.name}</span>
                {speaker.role && (
                  <span className="block text-caption text-muted-foreground">
                    {speaker.role}
                  </span>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export { Agenda, type AgendaItem }
