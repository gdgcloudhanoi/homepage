"use client";

import { createContext, use, useCallback, useMemo, useRef, useState } from "react";

import type { AlbumPage } from "@/lib/album-types";
import { appendPage, type LoadedAlbum, startAlbum } from "@/lib/gallery";

type Album = {
  /** Null when the album could not be read. */
  album: LoadedAlbum | null;
  /** Tiles in the whole album, when known. */
  total?: number;
  status: "idle" | "loading" | "failed";
  /** Loads the next page. Rejects when that fails, and `status` tells it too. */
  loadMore: () => Promise<void>;
};

const AlbumContext = createContext<Album | null>(null);

export function useAlbum(): Album {
  const album = use(AlbumContext);
  if (!album) throw new Error("useAlbum needs an AlbumProvider");
  return album;
}

async function fetchPage(after: string): Promise<AlbumPage> {
  const response = await fetch(`/photos/feed?after=${encodeURIComponent(after)}`, {
    // The server gives up on the database sooner than this.
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Holds the loaded pages for the grid and the viewer, which both ask for more. */
export function AlbumProvider({
  first,
  total,
  children,
}: {
  first: AlbumPage | null;
  total?: number;
  children: React.ReactNode;
}) {
  const start = useMemo(() => first && startAlbum(first), [first]);
  // The later pages belong to the first page they follow. When the server sends another one, the
  // list starts again from there.
  const [grown, setGrown] = useState<{ start: LoadedAlbum; album: LoadedAlbum }>();
  const album = grown && grown.start === start ? grown.album : start;
  const [status, setStatus] = useState<Album["status"]>("idle");
  const pending = useRef<Promise<void>>(null);

  const loadMore = useCallback(() => {
    if (!start || !album?.next) return Promise.resolve();
    // One request at a time, whoever asks.
    pending.current ??= fetchPage(album.next)
      .then(
        (page) => {
          setGrown({ start, album: appendPage(album, page) });
          setStatus("idle");
        },
        (error) => {
          setStatus("failed");
          throw error;
        },
      )
      .finally(() => {
        pending.current = null;
      });
    setStatus("loading");
    return pending.current;
  }, [start, album]);

  const value = useMemo(
    () => ({ album, total, status, loadMore }),
    [album, total, status, loadMore],
  );
  return <AlbumContext value={value}>{children}</AlbumContext>;
}
