import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TileImage } from "@/components/tile-image";
import { buttonVariants } from "@/components/ui/button";
import { PhotoMosaic } from "@/components/ui/photo-mosaic";
import { Section } from "@/components/ui/section";
import { photosPage } from "@/content/photos";
import { getAlbumPage, ifAvailable, isAlbumCursor } from "@/lib/album";
import { toGalleryPhoto } from "@/lib/gallery";

import { Unavailable } from "../../(gallery)/unavailable";
import { PhotosBreadcrumb } from "../../breadcrumb";

// A later page of the album for browsers without JavaScript, where /photos cannot load more. It is
// a list of links and nothing else: with JavaScript, /photos shows the same photos.
export const instant = false;

export const metadata: Metadata = { title: photosPage.title, robots: { index: false } };

export default async function Page({ params }: PageProps<"/photos/after/[cursor]">) {
  const cursor = decodeURIComponent((await params).cursor);
  if (!isAlbumCursor(cursor)) notFound();
  const page = await ifAvailable(getAlbumPage(cursor));

  return (
    <>
      <Section>
        <PhotosBreadcrumb inAlbum />
        <h1 className="text-[1.75rem] leading-normal font-bold md:text-display">
          {photosPage.title}
        </h1>
      </Section>
      {page ? (
        <section aria-label={photosPage.title} className="border-t border-border">
          {page.tiles.length ? (
            <PhotoMosaic
              photos={page.tiles.map(toGalleryPhoto)}
              eager={1}
              renderImage={(image, { id, thumb }) => (
                <TileImage {...image} src={thumb} photoId={id} />
              )}
            />
          ) : (
            <p className="px-6 py-12 text-muted-foreground lg:px-20">Đã hết ảnh.</p>
          )}
          {page.next && (
            <p className="border-t border-border px-6 py-8 text-center">
              <a
                href={`${photosPage.path}/after/${page.next}`}
                className={buttonVariants({ variant: "outline" })}
              >
                Trang sau
              </a>
            </p>
          )}
        </section>
      ) : (
        <Unavailable>Chưa mở được album ảnh.</Unavailable>
      )}
    </>
  );
}
