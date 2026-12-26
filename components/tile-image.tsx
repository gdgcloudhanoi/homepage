"use client";

import Image, { type ImageProps } from "next/image";
import { useSyncExternalStore } from "react";

import { isResizable } from "@/lib/gallery";

// The address the browser picked from the srcset of each tile. The viewer shows that same file at
// once while the large one loads, also after a click on the home page. Only for the files that
// next/image resizes: the small copy of any other photo has one address.
const thumbnails = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;

function save(id: string, src: string) {
  if (!src || thumbnails.get(id) === src) return;
  thumbnails.set(id, src);
  version++;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Returns the small copy of a photo, or the one a tile has loaded. */
export function useThumbnails() {
  const current = useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
  // At 0 nothing, even when a tile has loaded before React took over the viewer: the HTML from the
  // server has no such image, and hydrating with one fails.
  return ({ id, thumb }: { id: string; thumb: string }) =>
    isResizable(thumb) ? (current ? thumbnails.get(id) : undefined) : thumb;
}

/** The image of a photo tile. Fills its parent. */
export function TileImage({
  photoId,
  src,
  alt,
  ...props
}: Omit<ImageProps, "src"> & { photoId: string; src: string }) {
  const resizable = isResizable(src);
  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      fill
      unoptimized={!resizable}
      onLoad={resizable ? (event) => save(photoId, event.currentTarget.currentSrc) : undefined}
      // A photo hidden a moment ago: the plain tile instead of the icon of a broken image. The
      // text stays, because it names the link.
      onError={(event) => {
        event.currentTarget.style.opacity = "0";
      }}
    />
  );
}
