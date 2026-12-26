import { Layers2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

/** Ready to spread on an `<img>`, or on `next/image` together with `fill`. */
type PhotoImageProps = {
  src: string
  alt: string
  sizes?: string
  loading: "eager" | "lazy"
  fetchPriority?: "high"
  className: string
  style?: React.CSSProperties
}

type PhotoTileProps = Omit<
  React.HTMLAttributes<HTMLElement>,
  "children" | "onClick"
> & {
  ref?: React.Ref<HTMLElement>
  src: string
  /** Also names the link or button, so it can't be empty. */
  alt: string
  /** Renders a link. Without it the tile is a button. */
  href?: string
  onClick?: (event: React.MouseEvent<HTMLElement>) => void
  /** The app's link, such as `next/link`. */
  linkComponent?: React.ElementType
  /** Photos in the group. The badge shows from 2. */
  count?: number
  /** CSS `object-position`: the part of the photo to keep in frame. */
  position?: string
  sizes?: string
  loading?: "eager" | "lazy"
  fetchPriority?: "high"
  renderImage?: (props: PhotoImageProps) => React.ReactNode
}

const renderImg = ({ alt, ...image }: PhotoImageProps) => (
  // eslint-disable-next-line @next/next/no-img-element -- apps pass next/image as `renderImage`
  <img alt={alt} decoding="async" draggable={false} {...image} />
)

function PhotoCountBadge({
  count,
  label = "ảnh trong nhóm",
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  count: number
  /** Read by screen readers after the number. */
  label?: string
}) {
  return (
    <span
      data-slot="photo-count-badge"
      className={cn(
        "pointer-events-none absolute top-1 right-1 flex items-center gap-1 rounded-sm bg-ink-deep/60 px-1.5 py-0.5 text-xs font-medium text-on-dark tabular-nums sm:top-1.5 sm:right-1.5",
        className
      )}
      {...props}
    >
      <Layers2Icon aria-hidden className="size-3" />
      {count}
      <span className="sr-only"> {label}</span>
    </span>
  )
}

function PhotoTile({
  src,
  alt,
  href,
  linkComponent = "a",
  count = 1,
  position,
  sizes,
  loading = "lazy",
  fetchPriority,
  renderImage = renderImg,
  className,
  ...props
}: PhotoTileProps) {
  const isLink = href !== undefined
  const Element: React.ElementType = isLink ? linkComponent : "button"

  return (
    <Element
      data-slot="photo-tile"
      {...(isLink ? { href } : { type: "button" })}
      className={cn(
        // The focus ring is an overlay: an inset ring on the tile itself would be hidden by the photo.
        "relative block min-h-0 min-w-0 scroll-mt-24 overflow-hidden bg-secondary outline-none after:pointer-events-none after:absolute after:inset-0 forced-colors:after:forced-color-adjust-none focus-visible:after:border-2 focus-visible:after:border-ring focus-visible:after:ring-1 focus-visible:after:ring-background focus-visible:after:ring-inset forced-colors:focus-visible:after:border-[CanvasText] forced-colors:focus-visible:after:ring-[Canvas]",
        className
      )}
      {...props}
    >
      {renderImage({
        src,
        alt,
        sizes,
        loading,
        fetchPriority,
        className:
          "absolute inset-0 size-full object-cover transition-opacity duration-150 hover:opacity-90 motion-reduce:transition-none",
        style: position ? { objectPosition: position } : undefined,
      })}
      {count > 1 && <PhotoCountBadge count={count} />}
    </Element>
  )
}

export {
  PhotoTile,
  PhotoCountBadge,
  type PhotoTileProps,
  type PhotoImageProps,
}
