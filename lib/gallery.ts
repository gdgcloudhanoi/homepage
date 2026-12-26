import type { AlbumPage, AlbumPhoto, AlbumTile } from "./album-types";

// What the photo components need of an album photo. Runs on the server and in the browser, which
// gets the later pages as JSON.

export type GalleryPhoto = {
  id: string;
  /** The large copy. */
  src: string;
  /** The small copy for tiles and the strip of a group. */
  thumb: string;
  alt: string;
  /** Whether `alt` tells what is in the photo. */
  isDescribed: boolean;
  width: number;
  height: number;
  /** When it was taken, such as "17:22 31/10/2026". */
  caption?: string;
  href: string;
  /** CSS `object-position` in a tile. */
  position?: string;
  downloadUrl: string;
  /** Photos in the group. */
  count?: number;
  /** The other photos of the group. */
  group?: GalleryPhoto[];
};

/**
 * "17:22 31/10/2026" in Hanoi, which has been at UTC+7 without summer time since 1975. Not Intl:
 * browsers and Node can punctuate Vietnamese dates differently, and then the HTML from the server
 * would not match.
 */
export function capturedAtText(iso: string): string {
  const local = new Date(Date.parse(iso) + 7 * 60 * 60_000).toISOString();
  const [year, month, day] = local.slice(0, 10).split("-");
  return `${local.slice(11, 16)} ${day}/${month}/${year}`;
}

/** An honest name for a photo that nobody has described. */
const genericAlt = (caption?: string) =>
  caption ? `Ảnh sự kiện chụp lúc ${caption}` : "Ảnh sự kiện của GDG Cloud Hanoi";

export function toGalleryPhoto(photo: AlbumPhoto | AlbumTile): GalleryPhoto {
  const { id, main, thumb, download, width, height, capturedAt, alt } = photo;
  const caption = capturedAt ? capturedAtText(capturedAt) : undefined;
  const group = "group" in photo ? photo.group : undefined;
  return {
    id,
    src: main,
    thumb,
    alt: alt?.vi ?? genericAlt(caption),
    isDescribed: !!alt,
    width,
    height,
    caption,
    href: `/photos/${id}`,
    // Tiles crop portrait photos the most: keep the upper part, where the faces are.
    position: height > width ? "50% 25%" : undefined,
    downloadUrl: download,
    ...(group?.length && { count: group.length + 1, group: group.map(toGalleryPhoto) }),
  };
}

/**
 * Whether next/image may resize a file. It may not for the photos of the database: its cache keeps
 * a picture for as long as the server cannot read the photo again, so also after it was hidden.
 */
export const isResizable = (src: string) => !src.startsWith("/media/");

/** The photo with this id in a list of tiles, alone or in a group. */
export function findPhoto(tiles: readonly GalleryPhoto[], id: string): GalleryPhoto | undefined {
  for (const tile of tiles) {
    if (tile.id === id) return tile;
    const member = tile.group?.find((photo) => photo.id === id);
    if (member) return member;
  }
}

/** The loaded part of the album. Every page keeps its own mosaic, so tiles never move. */
export type LoadedAlbum = { pages: GalleryPhoto[][]; next: string | null };

export const startAlbum = ({ tiles, next }: AlbumPage): LoadedAlbum => ({
  pages: [tiles.map(toGalleryPhoto)],
  next,
});

/** Adds a page. The album may have changed since the page before: a photo gets one tile only. */
export function appendPage(album: LoadedAlbum, { tiles, next }: AlbumPage): LoadedAlbum {
  const shown = new Set(
    album.pages.flat().flatMap(({ id, group = [] }) => [id, ...group.map((photo) => photo.id)]),
  );
  const page = tiles.filter(({ id }) => !shown.has(id)).map(toGalleryPhoto);
  return { pages: page.length ? [...album.pages, page] : album.pages, next };
}
