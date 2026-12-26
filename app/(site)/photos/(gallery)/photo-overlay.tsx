"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useThumbnails } from "@/components/tile-image";
import { PhotoViewer } from "@/components/ui/photo-viewer";
import { photosPage, photoTitle } from "@/content/photos";
import { site } from "@/content/site";
import { track } from "@/lib/analytics";
import { findPhoto, type GalleryPhoto, isResizable } from "@/lib/gallery";

import { useAlbum } from "./album";
import { Unavailable } from "./unavailable";

/** Marks a history entry added by a tile, so that closing goes back to the entry of the grid. */
type EntryState = { fromGrid?: boolean } | null;

export function openPhoto({ href }: GalleryPhoto) {
  // The second click of a double click can come before the viewer covers the tiles. With a second
  // entry, closing would go back to the photo instead of the grid. Not a check for the address of
  // the grid: the tiles also show at that of a photo that could not be read.
  if (location.pathname === href) return;
  history.pushState({ fromGrid: true } satisfies EntryState, "", href);
}

const number = new Intl.NumberFormat("vi-VN");

const never = () => () => {};
/** Whether this is rendered for the HTML of the document, or to take it over. */
const useIsInDocument = () =>
  useSyncExternalStore(
    never,
    () => false,
    () => true,
  );

/** The viewer while the address is that of a photo. */
export function PhotoOverlay({
  tile,
  failed = false,
}: {
  /** The tile of the photo whose page this is, which may not be among the loaded ones. */
  tile?: GalleryPhoto;
  /** The photo of this page could not be read. */
  failed?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { album, total, status, loadMore } = useAlbum();
  const thumbnail = useThumbnails();
  const closing = useRef(false);
  const requested = useRef<string>(undefined);

  const id = pathname.startsWith(`${photosPage.path}/`)
    ? pathname.slice(photosPage.path.length + 1)
    : undefined;
  // The photo a document was opened for. The viewer hides a photo that has a small copy until it has
  // loaded, which takes JavaScript, so this one shows by itself and saves the copy. Those beside it
  // get theirs once the scripts are there.
  const isInDocument = useIsInDocument();
  const [firstId] = useState(isInDocument ? id : undefined);
  const loaded = album?.pages.flat() ?? [];
  const inAlbum = id ? findPhoto(loaded, id) : undefined;
  // A photo further down the album is shown alone, or with its group: its neighbours are not here,
  // and loading every page up to it could take a hundred requests.
  const alone = id && !inAlbum && tile ? findPhoto([tile], id) : undefined;
  const photo = inAlbum ?? alone;
  const isOpen = !!photo;
  const title = `${photoTitle(photo)} | ${site.name}`;

  // The address changes without a navigation, so the metadata of the pages does not apply.
  useEffect(() => {
    document.title = title;
  }, [title]);

  const shownId = photo?.id;
  useEffect(() => {
    if (shownId) track("photo_view", { photo_id: shownId });
  }, [shownId]);

  useEffect(() => {
    closing.current = false;
  }, [isOpen]);

  // Going forward to a photo of a later page after a reload: this list has forgotten it, so ask
  // the server for the page of the photo.
  const isForgotten = !!id && !photo && !failed;
  useEffect(() => {
    if (!isForgotten || requested.current === pathname) return;
    requested.current = pathname;
    router.replace(pathname, { scroll: false });
  }, [isForgotten, pathname, router]);

  function close() {
    // Going back takes a moment, and a second Escape would leave the gallery.
    if (closing.current) return;
    closing.current = true;
    if ((history.state as EntryState)?.fromGrid) history.back();
    else history.replaceState(null, "", photosPage.path);
  }

  if (!photo) {
    // Without the album the layout already says so.
    return failed && id && album ? <Unavailable>Chưa mở được ảnh này.</Unavailable> : null;
  }

  const withThumbnail = (item: GalleryPhoto) => ({
    ...item,
    thumbnail: isInDocument || item.id === firstId ? undefined : thumbnail(item),
  });
  const list = inAlbum ? loaded : tile ? [tile] : [];

  return (
    <PhotoViewer
      photos={list.map((item) => ({
        ...withThumbnail(item),
        group: item.group?.map(withThumbnail),
      }))}
      photoId={photo.id}
      hasMore={!!inAlbum && !!album?.next}
      total={total}
      onLoadMore={loadMore}
      onNavigate={({ href }) => {
        const { fromGrid } = (history.state as EntryState) ?? {};
        history.replaceState({ fromGrid } satisfies EntryState, "", href);
      }}
      onClose={close}
      onDownload={() => track("photo_download")}
      onShare={(_, method) => track("photo_share", { method })}
      shareUrl={({ href }) => `${site.url}${href}`}
      labels={{
        position: (index, count) =>
          [
            number.format(index) + (count === null ? "" : ` / ${number.format(count)}`),
            // The next button asks again.
            status === "failed" && "Không tải được thêm ảnh",
          ]
            .filter(Boolean)
            .join(" · "),
      }}
      renderImage={({ alt, ...image }, { width, height }, { zoomed }) => (
        <Image
          {...image}
          alt={alt}
          fill
          // The photos on both sides wait for the one on screen and for the scripts.
          fetchPriority={image.fetchPriority ?? "low"}
          unoptimized={zoomed || !isResizable(image.src)}
          // The width the photo is drawn at, below the viewer's 56px bar.
          sizes={`min(100vw, calc((100vh - 56px) * ${width / height}))`}
        />
      )}
    />
  );
}
