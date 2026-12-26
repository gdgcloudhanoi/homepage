// Plain data: safe to pass to client components and to send as JSON.

export type AlbumPhoto = {
  id: string;
  /** Address of the large copy, whose size is `width` x `height`. */
  main: string;
  /** Address of the small copy (short edge 640px), with the same aspect ratio. */
  thumb: string;
  /** Address that downloads the large copy. */
  download: string;
  width: number;
  height: number;
  /** ISO 8601 in UTC, or null when unknown. */
  capturedAt: string | null;
  /** Only the 20 photos of lib/photos.ts have one. */
  alt?: { vi: string; en: string };
};

export type AlbumTile = AlbumPhoto & {
  /** The other shown photos of its group, newest shot first. Absent when it is alone. */
  group?: AlbumPhoto[];
};

export type AlbumPage = {
  tiles: AlbumTile[];
  /** Cursor of the next page, null on the last one. */
  next: string | null;
};

export type AlbumCount = { photos: number; tiles: number };
