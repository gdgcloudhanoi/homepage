"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { PhotoMosaic } from "@/components/ui/photo-mosaic";
import { PhotoViewer } from "@/components/ui/photo-viewer";
import { TileImage, useThumbnails } from "@/components/tile-image";
import { photosPage } from "@/content/photos";
import { site } from "@/content/site";

import type { GalleryPhoto } from "./gallery-photos";
import { photoTitle } from "./photo-title";

/** Marks a history entry added by a tile, so that closing goes back to the entry of the grid. */
type EntryState = { fromGrid?: boolean } | null;

function openPhoto({ href }: GalleryPhoto) {
  // The second click of a double click can come before the viewer covers the tiles. With a second
  // entry, closing would go back to the photo instead of the grid.
  if (location.pathname !== photosPage.path) return;
  history.pushState({ fromGrid: true } satisfies EntryState, "", href);
}

/** Tiles are plain links: they work without JavaScript, and nothing is prefetched for them. */
export function PhotoGrid({ photos }: { photos: readonly GalleryPhoto[] }) {
  return (
    <PhotoMosaic
      photos={photos}
      eager={1}
      onOpen={openPhoto}
      renderImage={(image, { id }) => <TileImage {...image} photoId={id} />}
    />
  );
}

// Pages left behind stay in the document, hidden, with tiles of the same photos.
const visibleTile = (id: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-photo="${id}"]`)].find((tile) =>
    tile.checkVisibility(),
  );

// Without JavaScript nothing can close the viewer. It becomes the top of the page instead, with
// the grid below it, and only the download link is left of its controls.
const noScriptStyle = `
html { overflow: auto !important; background: none !important; }
[data-slot="photo-viewer"] { position: relative !important; height: 90vh; animation: none !important; }
[data-slot="photo-viewer"] button { display: none !important; }
`;

/** The viewer while the address is that of a photo. */
export function PhotoOverlay({ photos }: { photos: readonly GalleryPhoto[] }) {
  const pathname = usePathname();
  const photo = photos.find(({ href }) => href === pathname);
  const isOpen = !!photo;
  const title = `${photoTitle(photo)} | ${site.name}`;
  const closing = useRef(false);
  const thumbnail = useThumbnails();

  // The address changes without a navigation, so the metadata of the pages does not apply.
  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    closing.current = false;
  }, [isOpen]);

  // Going back to the home page hides this page with the viewer still in it, and the viewer only
  // returns the focus once it is gone. So do that here, for the tile on the home page.
  const openId = useRef<string>(undefined);
  useLayoutEffect(() => {
    openId.current = photo?.id;
  }, [photo?.id]);
  useLayoutEffect(
    () => () => {
      const id = openId.current;
      if (!id) return;
      setTimeout(() => {
        if (document.activeElement !== document.body) return;
        const tile = visibleTile(id);
        tile?.scrollIntoView({ block: "nearest", behavior: "instant" });
        tile?.focus({ preventScroll: true });
      }, 100);
    },
    [],
  );

  function close() {
    // Going back takes a moment, and a second Escape would leave the gallery.
    if (closing.current) return;
    closing.current = true;
    if ((history.state as EntryState)?.fromGrid) history.back();
    else history.replaceState(null, "", photosPage.path);
  }

  if (!photo) return null;

  return (
    <>
      <noscript>
        <style>{noScriptStyle}</style>
      </noscript>
      <PhotoViewer
        photos={photos.map((item) => ({ ...item, thumbnail: thumbnail(item.id) }))}
        photoId={photo.id}
        // With very large text on a small phone the bar is too narrow for its four buttons, and the
        // close button would be off the screen. The position is given up for them.
        className="max-[12rem]:[&>div:first-of-type]:gap-0 max-[12rem]:[&>div:first-of-type]:px-0 max-[12rem]:[&>div:first-of-type]:justify-end max-[12rem]:[&>div:first-of-type>p]:hidden"
        onNavigate={({ href }) => {
          const { fromGrid } = (history.state as EntryState) ?? {};
          history.replaceState({ fromGrid } satisfies EntryState, "", href);
        }}
        onClose={close}
        shareUrl={({ href }) => `${site.url}${href}`}
        onDownload={({ id, src }, event) => {
          event.preventDefault();
          const link = document.createElement("a");
          link.href = src;
          link.download = `gdg-cloud-hanoi-${id.slice(-12)}.webp`;
          link.click();
        }}
        renderImage={({ alt, sizes, ...image }, { width, height }) => {
          // The viewer asks for more than the screen only while zoomed: then the file itself.
          const zoomed = sizes !== "100vw";
          return (
            <Image
              {...image}
              alt={alt}
              fill
              unoptimized={zoomed}
              // The width the photo is drawn at, below the viewer's 56px bar.
              sizes={`min(100vw, calc((100vh - 56px) * ${width / height}))`}
            />
          );
        }}
        returnFocus={({ id }) => visibleTile(id)}
      />
    </>
  );
}
