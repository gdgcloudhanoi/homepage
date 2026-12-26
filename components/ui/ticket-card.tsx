import * as React from "react"

import { cn } from "@/lib/utils"

type TicketDetail = {
  label: string
  value: React.ReactNode
  /** Monospace, for emails and codes. */
  mono?: boolean
}

// Perforation: circles in the colour behind the card, on both ends of the tear line.
const notch =
  "absolute size-6 rounded-full bg-background forced-colors:hidden [print-color-adjust:exact]"

/** Separates the parts of a ticket with a dashed line and two notches. */
function Tear({ side }: { side?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative border-t-2 border-dashed border-hairline-strong/40 dark:border-input",
        side && "@2xl/ticket:border-t-0 @2xl/ticket:border-l-2"
      )}
    >
      <span className={cn(notch, "top-0 left-0 -translate-x-1/2 -translate-y-1/2", side && "@2xl/ticket:-translate-x-[13px]")} />
      <span
        className={cn(
          notch,
          "top-0 right-0 translate-x-1/2 -translate-y-1/2",
          side && "@2xl/ticket:top-auto @2xl/ticket:right-auto @2xl/ticket:bottom-0 @2xl/ticket:left-0 @2xl/ticket:-translate-x-[13px] @2xl/ticket:translate-y-1/2"
        )}
      />
    </div>
  )
}

/**
 * The confirmation of a registration. It only shows what it is given: signing
 * and checking tickets belong to the app. The notches take the colour of
 * `bg-background`; on another surface, override `[data-slot=ticket-card] .rounded-full`.
 */
function TicketCard({
  eventName,
  tagline,
  titleAs: Title = "h2",
  logo,
  picture,
  badge = "Vé tham dự",
  details,
  qr,
  qrCaption = "Xuất trình mã này khi check-in",
  steps,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  eventName: string
  tagline?: React.ReactNode
  titleAs?: "h1" | "h2" | "h3" | "p"
  /** Logo of the organiser, top left. */
  logo?: React.ReactNode
  /** Picture of the event, faint in the bottom right corner. Give it `alt=""`. */
  picture?: React.ReactNode
  badge?: React.ReactNode
  details: readonly TicketDetail[]
  /** Usually a `QrCode`. */
  qr?: React.ReactNode
  qrCaption?: React.ReactNode
  /** What to do next, numbered. */
  steps?: readonly React.ReactNode[]
}) {
  return (
    <div data-slot="ticket-card" className={cn("@container/ticket min-w-0", className)} {...props}>
      <div className="overflow-hidden rounded-2xl bg-secondary text-foreground forced-colors:outline-1 forced-colors:outline-solid print:border print:border-border [print-color-adjust:exact]">
        <div className={cn("flex flex-col", qr && "@2xl/ticket:flex-row")}>
          <div className="relative min-w-0 flex-1 overflow-hidden p-6 break-inside-avoid">
            {picture && (
              <div
                data-slot="ticket-picture"
                className="pointer-events-none absolute -right-6 -bottom-10 w-32 opacity-15 select-none @md/ticket:w-40 [&>*]:h-auto [&>*]:w-full"
              >
                {picture}
              </div>
            )}
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 [&>img]:h-5 [&>img]:w-auto">{logo}</div>
                <span className="min-w-0 rounded-lg bg-surface-dark px-2 text-caption leading-6 wrap-anywhere text-on-dark forced-colors:outline-1 forced-colors:outline-solid dark:bg-background">
                  {badge}
                </span>
              </div>
              <Title className="mt-5 text-2xl leading-tight font-bold wrap-anywhere">
                {eventName}
              </Title>
              {tagline && <p className="mt-1 text-muted-foreground">{tagline}</p>}
              <dl className="mt-5 grid grid-cols-1 gap-x-4 @xs/ticket:grid-cols-[minmax(0,auto)_minmax(0,1fr)] @xs/ticket:gap-y-1">
                {details.map(({ label, value, mono }) => (
                  <React.Fragment key={label}>
                    <dt className="mt-2 wrap-anywhere text-muted-foreground @xs/ticket:mt-0">{label}</dt>
                    <dd
                      className={cn(
                        "min-w-0 wrap-anywhere",
                        mono ? "font-mono text-code leading-6" : "font-medium"
                      )}
                    >
                      {value}
                    </dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          </div>
          {qr && (
            <>
              <Tear side />
              {/* Large text widens the padding, but not below 200px for the code: a small one is hard to scan. */}
              <div className="flex flex-col items-center justify-center gap-2 px-[clamp(0px,(100cqw-200px)/2,--spacing(6))] py-6 break-inside-avoid @2xl/ticket:w-72">
                {qr}
                {qrCaption && (
                  <p className="text-center text-caption text-muted-foreground">{qrCaption}</p>
                )}
              </div>
            </>
          )}
        </div>
        {steps && steps.length > 0 && (
          <>
            <Tear />
            <ol className="p-6 break-inside-avoid">
              {steps.map((step, index) => (
                <li key={index} className="flex gap-2 py-1">
                  <span aria-hidden>[{index + 1}]</span>
                  <span className="min-w-0 wrap-anywhere">{step}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}

export { TicketCard, type TicketDetail }
