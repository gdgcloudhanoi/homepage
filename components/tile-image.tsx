"use client";

import Image, { type ImageProps } from "next/image";
import { useSyncExternalStore } from "react";

// The address the browser picked from the srcset of each tile. The viewer shows that same file at
// once while the large one loads, also after a click on the home page.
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

/** Returns the thumbnail of a photo once a tile has loaded it. */
export function useThumbnails() {
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
  return (id: string) => thumbnails.get(id);
}

/** The image of a photo tile. Fills its parent. */
export function TileImage({ photoId, alt, ...props }: ImageProps & { photoId: string }) {
  return (
    <Image
      {...props}
      alt={alt}
      fill
      onLoad={(event) => save(photoId, event.currentTarget.currentSrc)}
    />
  );
}
