import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Suspense } from "react";

import { TileImage } from "@/components/tile-image";
import { photosPage } from "@/content/photos";
import type { AppLocale } from "@/i18n/config";
import { countAlbumPhotos, getAlbumPage, ifAvailable } from "@/lib/album";
import { type GalleryPhoto, toGalleryPhoto } from "@/lib/gallery";
import { cn } from "@/lib/utils";

// Square cells, like the opening of /photos. From `sm`, 7 columns and 2 rows:
//   1 1 1 2 2 3 4
//   1 1 1 2 2 5 link
// On phones, 3 columns and 5 rows: 1 1 1 / 1 1 1 / 2 2 3 / 2 2 4 / 5 link link.
// A row grows when large text needs more room in the link.
const small = "(min-width: 1080px) 231px, (min-width: 640px) 22vw, 50vw";
const large = "(min-width: 1080px) 463px, (min-width: 640px) 43vw, 100vw";
const cells = [
  { span: "col-span-3 row-span-2", sizes: large },
  { span: "col-span-2 row-span-2", sizes: large },
  { span: "", sizes: small },
  { span: "", sizes: small },
  { span: "", sizes: small },
];

/**
 * The first photos of the album as one link to it. The post around it is prerendered and does not
 * wait: the photos come later in the same response, into cells that already have their size. When
 * the album is away the cells stay empty, and the link still works.
 */
export async function PhotoPreview({ lang }: { lang: AppLocale }) {
  const t = await getTranslations({ locale: lang, namespace: "blog" });
  const label = t("album");
  return (
    <Suspense fallback={<Block label={label} className="noscript:hidden" />}>
      <LatestPhotos lang={lang} label={label} />
    </Suspense>
  );
}

async function LatestPhotos({ lang, label }: { lang: AppLocale; label: string }) {
  const [page, count] = await Promise.all([
    ifAvailable(getAlbumPage()),
    ifAvailable(countAlbumPhotos()),
  ]);
  if (page && page.tiles.length < cells.length) return null;
  const t = await getTranslations({ locale: lang, namespace: "blog" });
  return (
    <Block
      label={label}
      total={count ? t("photoCount", { count: count.photos }) : undefined}
      photos={page?.tiles.slice(0, cells.length).map(toGalleryPhoto)}
    />
  );
}

function Block({
  label,
  total,
  photos = [],
  className,
}: {
  label: string;
  total?: string;
  photos?: GalleryPhoto[];
  className?: string;
}) {
  return (
    <Link
      href={photosPage.path}
      className={cn(
        // The focus ring is an overlay: the photos would hide an inset ring on the link itself.
        "group @container relative block border-b border-border outline-none [--columns:3] [--gap:2px] after:pointer-events-none after:absolute after:inset-0 focus-visible:outline-hidden focus-visible:after:border-2 focus-visible:after:border-ring focus-visible:after:ring-1 focus-visible:after:ring-background focus-visible:after:ring-inset sm:[--columns:7] sm:[--gap:4px]",
        className,
      )}
    >
      <span className="grid auto-rows-[minmax(calc((100cqw-(var(--columns)-1)*var(--gap))/var(--columns)),auto)] grid-cols-[repeat(var(--columns),minmax(0,1fr))] gap-(--gap)">
        {cells.map(({ span, sizes }, index) => {
          const photo = photos[index];
          return (
            <span key={index} className={cn("relative overflow-hidden bg-secondary", span)}>
              {photo && (
                <TileImage
                  photoId={photo.id}
                  src={photo.thumb}
                  // The link has its own text.
                  alt=""
                  sizes={sizes}
                  loading="eager"
                  // The largest one first, or they all arrive at the end together.
                  fetchPriority={index === 0 ? "high" : undefined}
                  className="object-cover transition-opacity duration-150 group-hover:opacity-90 motion-reduce:transition-none"
                  style={{ objectPosition: photo.position }}
                />
              )}
            </span>
          );
        })}
        <span className="col-span-2 flex flex-col justify-between bg-primary p-4 text-primary-foreground transition-colors group-hover:bg-brand-hover group-active:bg-brand-active motion-reduce:transition-none sm:col-span-1 sm:p-2 lg:p-4">
          <span className="text-sm leading-snug">{total}</span>
          <span className="flex flex-wrap items-end justify-between gap-1 leading-tight font-bold sm:text-sm lg:text-base">
            {label}
            <ArrowRight
              aria-hidden
              className="size-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none sm:max-lg:hidden"
            />
          </span>
        </span>
      </span>
    </Link>
  );
}
