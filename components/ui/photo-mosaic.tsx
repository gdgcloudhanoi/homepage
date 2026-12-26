import { cn } from "@/lib/utils"
import {
  photoMosaicLayout,
  type MosaicGrid,
  type MosaicTile,
} from "@/components/ui/photo-mosaic-layout"
import { PhotoTile, type PhotoImageProps } from "@/components/ui/photo-tile"

type MosaicPhoto = {
  /** Used as the React key and as `data-photo` on the tile. The default is `src`. */
  id?: string
  src: string
  /** Also names the link or button, so it can't be empty. */
  alt: string
  /** Renders the tile as a link. Without it the tile is a button. */
  href?: string
  /** Size of the file, for a sharper `sizes`. */
  width?: number
  height?: number
  /** Photos in the group. The badge shows from 2. */
  count?: number
  /** CSS `object-position`: the part of the photo to keep in frame. */
  position?: string
}

const area = ({ x, y, w, h }: MosaicTile) =>
  `${y + 1} / ${x + 1} / span ${h} / span ${w}`

/** Widths the image is drawn at. `object-cover` draws it wider than a tile that crops its sides. */
function imageSizes(
  { width = 3, height = 2 }: MosaicPhoto,
  compact: MosaicGrid,
  regular: MosaicGrid,
  index: number
) {
  const share = ({ columns, tiles }: MosaicGrid) => {
    const { w, h } = tiles[index]
    return (w / columns) * Math.max(1, width / height / (w / h))
  }
  const vw = (value: number) => `${Math.ceil(value * 100)}vw`
  return `(min-width: 1080px) ${Math.ceil(share(regular) * 1080)}px, (min-width: 576px) ${vw(share(regular))}, ${vw(share(compact))}`
}

function PhotoMosaic<Photo extends MosaicPhoto>({
  photos,
  eager = 0,
  onOpen,
  linkComponent,
  renderImage,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  photos: readonly Photo[]
  /** How many photos load right away: those on the first screen. */
  eager?: number
  /** Called instead of following the link. Opening in a new tab still works. */
  onOpen?: (photo: Photo) => void
  /** The app's link, such as `next/link`. */
  linkComponent?: React.ElementType
  renderImage?: (props: PhotoImageProps, photo: Photo) => React.ReactNode
}) {
  const { compact, regular } = photoMosaicLayout(photos.length)

  return (
    <div
      data-slot="photo-mosaic"
      className={cn("@container w-full", className)}
      {...props}
    >
      {/* Both layouts are in the CSS, so the right one shows before any JavaScript runs. */}
      <div
        className="grid grid-cols-[repeat(var(--columns),minmax(0,1fr))] gap-(--gap) auto-rows-[calc((100cqw-(var(--columns)-1)*var(--gap))/var(--columns))] [--columns:var(--compact)] [--gap:2px] @xl:[--columns:var(--regular)] @xl:[--gap:4px]"
        style={
          {
            "--compact": compact.columns,
            "--regular": regular.columns,
          } as React.CSSProperties
        }
      >
        {photos.map((photo, index) => (
          <PhotoTile
            key={photo.id ?? photo.src}
            data-photo={photo.id}
            src={photo.src}
            alt={photo.alt}
            href={photo.href}
            count={photo.count}
            position={photo.position}
            linkComponent={linkComponent}
            sizes={imageSizes(photo, compact, regular, index)}
            loading={index < eager ? "eager" : "lazy"}
            fetchPriority={index === 0 && eager > 0 ? "high" : undefined}
            renderImage={
              renderImage && ((image) => renderImage(image, photo))
            }
            onClick={
              onOpen &&
              ((event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                  return
                }
                event.preventDefault()
                onOpen(photo)
              })
            }
            className="[grid-area:var(--compact-area)] @xl:[grid-area:var(--regular-area)]"
            style={
              {
                "--compact-area": area(compact.tiles[index]),
                "--regular-area": area(regular.tiles[index]),
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  )
}

export { PhotoMosaic, type MosaicPhoto }
