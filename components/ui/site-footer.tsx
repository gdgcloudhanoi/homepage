import { cn } from "@/lib/utils"

type FooterLink = {
  label: string
  href: string
  /** Extra text after the label, hidden on mobile. */
  meta?: string
}

const defaultLinks: FooterLink[] = [
  { label: "GitHub", href: "https://github.com/gdgcloudhanoi" },
  { label: "Facebook", href: "https://www.facebook.com/GDGCloudHanoi" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/gdgcloudhanoi",
  },
  {
    label: "Bevy",
    href: "https://gdg.community.dev/gdg-cloud-hanoi/",
    meta: "[8K]",
  },
]

function SiteFooter({
  links = defaultLinks,
  className,
  ...props
}: Omit<React.ComponentProps<"footer">, "children"> & {
  links?: FooterLink[]
}) {
  return (
    <footer
      data-slot="site-footer"
      className={cn(
        "flex flex-wrap border-t border-border text-foreground max-lg:border-b min-[25rem]:flex-nowrap",
        className
      )}
      {...props}
    >
      {links.map(({ label, href, meta }) => (
        <div
          key={href}
          className="flex-[1_0_100%] border-border text-center not-first:border-t min-[25rem]:flex-1 min-[25rem]:not-first:border-t-0 sm:not-first:border-l"
        >
          <a
            href={href}
            {...(/^https?:/.test(href) && {
              target: "_blank",
              rel: "noopener noreferrer",
            })}
            className="block py-8 outline-ring transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            {label}
            {meta && (
              <span className="ml-1 text-muted-foreground max-sm:hidden">
                {meta}
              </span>
            )}
          </a>
        </div>
      ))}
    </footer>
  )
}

function LegalRow({
  actions,
  className,
  children = "GDG Cloud Hanoi",
  ...props
}: React.ComponentProps<"div"> & {
  /** Controls after the text, such as a cookie settings button. */
  actions?: React.ReactNode
}) {
  return (
    <div
      data-slot="legal-row"
      className={cn(
        "mt-16 flex flex-wrap justify-center gap-x-8 gap-y-2 px-6 text-caption text-muted-foreground",
        className
      )}
      {...props}
    >
      <span>{children}</span>
      {actions}
    </div>
  )
}

export { SiteFooter, LegalRow, type FooterLink }
