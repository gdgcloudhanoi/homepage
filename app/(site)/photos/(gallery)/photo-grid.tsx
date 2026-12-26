"use client";

import { usePathname } from "next/navigation";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";

import { TileImage } from "@/components/tile-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { PhotoMosaic } from "@/components/ui/photo-mosaic";
import { Spinner } from "@/components/ui/spinner";
import { photosPage } from "@/content/photos";
import type { GalleryPhoto } from "@/lib/gallery";
import { cn } from "@/lib/utils";

import { useAlbum } from "./album";
import { openPhoto } from "./photo-overlay";

// Pages that load by themselves while scrolling. Then the button is needed, which starts the count
// again: a footer below an endless list could not be reached.
const AUTO_PAGES = 3;
const LOAD_AHEAD = "0px 0px 800px 0px";

const number = new Intl.NumberFormat("vi-VN");

/** Whether the focus is on the button of the list or further down the page. */
function isFocusPast(end: Element) {
  const active = document.activeElement;
  if (!active || active === document.body) return false;
  const { DOCUMENT_POSITION_FOLLOWING, DOCUMENT_POSITION_CONTAINED_BY } = Node;
  return !!(
    end.compareDocumentPosition(active) &
    (DOCUMENT_POSITION_FOLLOWING | DOCUMENT_POSITION_CONTAINED_BY)
  );
}

/** Tiles are plain links: they work without JavaScript, and nothing is prefetched for them. */
const GridPage = memo(function GridPage({
  photos,
  eager,
}: {
  photos: readonly GalleryPhoto[];
  eager: number;
}) {
  return (
    <PhotoMosaic
      photos={photos}
      eager={eager}
      onOpen={openPhoto}
      renderImage={(image, { id, thumb }) => <TileImage {...image} src={thumb} photoId={id} />}
    />
  );
});

export function PhotoGrid() {
  const { album, status, loadMore } = useAlbum();
  const isOpen = usePathname() !== photosPage.path;
  // On the page of a photo the viewer covers the grid, whose photos would only delay the one that
  // was asked for. Once the grid has been seen, it stays as it is behind the viewer.
  const [isCovered, setIsCovered] = useState(isOpen);
  if (isCovered && !isOpen) setIsCovered(false);
  const [autoLeft, setAutoLeft] = useState(AUTO_PAGES);
  const list = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** The page to go on from after the button was pressed. */
  const goTo = useRef<number>(null);

  const pages = album?.pages ?? [];
  const next = album?.next ?? null;
  const isLoading = status === "loading";

  const loadsAlone = next !== null && status === "idle" && autoLeft > 0 && !isOpen;
  useEffect(() => {
    const end = more.current;
    if (!loadsAlone || !end) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        // New photos would push what someone is reaching with the keyboard off the screen.
        if (isFocusPast(end)) return;
        observer.disconnect();
        setAutoLeft((left) => left - 1);
        // `status` tells about a failure.
        loadMore().catch(() => {});
      },
      { rootMargin: LOAD_AHEAD },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [loadsAlone, loadMore]);

  // The page was on its way when the focus went past the list: follow it down.
  useLayoutEffect(() => {
    if (pages.length < 2 || goTo.current !== null) return;
    if (more.current && isFocusPast(more.current)) {
      document.activeElement?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [pages.length]);

  // The button moves down with the end of the list, or goes away. Whoever pressed it goes on at
  // the first new photo, unless they went elsewhere meanwhile.
  useEffect(() => {
    if (status === "loading") return;
    const index = goTo.current;
    goTo.current = null;
    if (index === null) return;
    const active = document.activeElement;
    if (active !== button.current && active !== document.body) return;
    list.current?.children[index]?.querySelector<HTMLElement>("[data-photo]")?.focus();
  }, [status, pages.length]);

  if (!pages[0]?.length) {
    return <p className="px-6 py-12 text-muted-foreground lg:px-20">Chưa có ảnh.</p>;
  }

  const added = pages.length > 1 ? pages[pages.length - 1] : [];
  const addedPhotos = added.reduce((sum, { count = 1 }) => sum + count, 0);

  return (
    <div className="@container">
      {/* As far apart as the tiles of a mosaic. */}
      <div
        ref={list}
        // Browsers don't load lazy images in there. The tiles, and not the list, which would lose its
        // height and with it the place to scroll back to after a reload. Without JavaScript the grid
        // is below the photo.
        className={cn(
          "flex flex-col gap-0.5 @xl:gap-1",
          isCovered &&
            "[html:has([data-slot=photo-viewer])_&_[data-photo]]:[content-visibility:hidden] noscript:[&_[data-photo]]:[content-visibility:visible]!",
        )}
      >
        {pages.map((photos, index) => (
          <GridPage key={photos[0].id} photos={photos} eager={index || isCovered ? 0 : 1} />
        ))}
      </div>

      <p role="status" className="sr-only">
        {isLoading && "Đang tải thêm ảnh"}
        {status === "idle" &&
          addedPhotos > 0 &&
          `Đã tải thêm ${number.format(addedPhotos)} ảnh${next ? "" : ". Đã hết ảnh"}`}
      </p>

      {next ? (
        <div
          ref={more}
          className="flex flex-col items-center gap-3 border-t border-border px-6 py-8 text-center"
        >
          {status === "failed" && (
            <p role="alert" className="text-destructive">
              Không tải được thêm ảnh.
            </p>
          )}
          <Button
            ref={button}
            variant="outline"
            className="h-auto min-h-9 max-w-full whitespace-normal noscript:hidden"
            // Keeps the focus while it is busy.
            aria-disabled={isLoading || undefined}
            onClick={() => {
              if (isLoading) return;
              goTo.current = pages.length;
              setAutoLeft(AUTO_PAGES);
              loadMore().catch(() => {});
            }}
          >
            {isLoading && (
              // The text beside it and the status above say the same.
              <Spinner role="presentation" aria-label={undefined} aria-hidden />
            )}
            {isLoading ? "Đang tải thêm ảnh" : status === "failed" ? "Thử lại" : "Tải thêm ảnh"}
          </Button>
          <noscript>
            <a
              href={`${photosPage.path}/after/${next}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Trang sau
            </a>
          </noscript>
        </div>
      ) : (
        pages.length > 1 && (
          <p className="border-t border-border px-6 py-8 text-center text-muted-foreground">
            Đã hết ảnh.
          </p>
        )
      )}
    </div>
  );
}
