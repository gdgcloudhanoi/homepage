import "server-only";

import { cacheLife, cacheTag, io } from "next/cache";
import { unstable_rethrow } from "next/navigation";

import { decodeCursor, encodeCursor } from "./album-cursor";
import type { AlbumCount, AlbumPage, AlbumPhoto, AlbumTile } from "./album-types";
import { isDatabaseConfigured } from "./db/config";
import { logDatabaseError } from "./db/errors";
import { countAlbum, loadPage, loadPinnedTiles, loadTile } from "./db/photos";
import { isPhotoId } from "./photo-id";
import { photos } from "./photos";
import { TtlCache } from "./ttl-cache";

/**
 * The album, for pages and route handlers (proxy.ts has no cache of this kind).
 *
 * - With MONGODB_URI it is the database, read at most once a minute per query and instance.
 * - Without, it is the 20 photos of lib/photos.ts.
 *
 * Which one is decided when a request arrives, so one build serves both, and building never needs
 * the database. When the database fails, these functions throw AlbumUnavailableError: the 20
 * photos are never passed off as the album.
 */
export class AlbumUnavailableError extends Error {
  override name = "AlbumUnavailableError";
}

/** The value, or null when the album is not available: for pages that go on without it. */
export async function ifAvailable<T>(result: Promise<T>): Promise<T | null> {
  try {
    return await result;
  } catch (error) {
    if (error instanceof AlbumUnavailableError) return null;
    throw error;
  }
}

const ALBUM_TAG = "album";

// `revalidate`: as fresh as the old site. Next's own cache, in memory, drops an entry at that age;
// another cache handler may serve it once more while it reads again, until `expire`. Under five
// minutes, that also keeps the data out of prerenders.
const albumLife = { stale: 60, revalidate: 60, expire: 240 };

/** Whether getAlbumPage accepts the text: check what comes from a request. */
export const isAlbumCursor = (cursor: string) => decodeCursor(cursor) !== null;

/** Whether the album is the database, and not the 20 photos. */
export async function isFullAlbum(): Promise<boolean> {
  await io();
  return isDatabaseConfigured();
}

/** 48 tiles, from the start or after a cursor. */
export async function getAlbumPage(after: string | null = null): Promise<AlbumPage> {
  const position = after === null ? null : decodeCursor(after);
  if (after !== null && !position) throw new RangeError("Invalid album cursor");
  await io();
  if (!isDatabaseConfigured()) return { tiles: after === null ? staticPhotos : [], next: null };
  const { tiles, next } = await available(cachedPage(after));
  return { tiles: tiles.map(withAlt), next };
}

/** The tile holding a photo, which may show another photo of its group. Null when not public. */
export async function getAlbumTile(id: string): Promise<AlbumTile | null> {
  if (!isPhotoId(id)) return null;
  await io();
  if (!isDatabaseConfigured()) return staticPhotos.find((photo) => photo.id === id) ?? null;
  const tile = await available(cachedTile(id));
  return tile && withAlt(tile);
}

export async function countAlbumPhotos(): Promise<AlbumCount> {
  await io();
  if (!isDatabaseConfigured()) return { photos: photos.length, tiles: photos.length };
  return available(cachedCount());
}

const PINNED_PATIENCE = 1_500;
// As long as a photo file may stay in a browser after it was hidden.
const PINNED_MEMORY = 60 * 60_000;
// Not "use cache": the response stays open until every cached function in it has settled, however
// long that takes, and the page would not become interactive before.
const pinnedTiles = new TtlCache<AlbumTile[]>(albumLife.revalidate * 1000, 1);
let knownPinned: { tiles: AlbumTile[]; at: number } | undefined;

async function readPinned() {
  const tiles = (await loadPinnedTiles()).map(withAlt);
  knownPinned = { tiles, at: Date.now() };
  return tiles;
}

/**
 * The pinned photos for the home page, which has more to show than photos. So this one never fails
 * and never keeps the page waiting for long: when the database is slow or away, it answers with the
 * tiles this process read last, or with none.
 */
export async function getPinnedTiles(): Promise<AlbumTile[]> {
  await io();
  if (!isDatabaseConfigured()) return staticPhotos;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<null>((resolve) => {
    timer = setTimeout(resolve, PINNED_PATIENCE, null);
  });
  // Goes on after the page has left, so that the next visitor finds the answer.
  const reading = pinnedTiles.get("", readPinned).catch((error) => {
    logDatabaseError(error);
    return null;
  });
  const tiles = await Promise.race([reading, tooLate]).finally(() => clearTimeout(timer));
  if (tiles) return tiles;
  return knownPinned && Date.now() - knownPinned.at < PINNED_MEMORY ? knownPinned.tiles : [];
}

async function cachedPage(after: string | null) {
  "use cache";
  cacheLife(albumLife);
  cacheTag(ALBUM_TAG);
  const { tiles, end } = await loadPage(after === null ? null : decodeCursor(after));
  return { tiles, next: end && encodeCursor(end) };
}

async function cachedTile(id: string) {
  "use cache";
  cacheLife(albumLife);
  cacheTag(ALBUM_TAG);
  return loadTile(id);
}

async function cachedCount() {
  "use cache";
  cacheLife(albumLife);
  cacheTag(ALBUM_TAG);
  return countAlbum();
}

// An error loses its class on the way out of a cached function. Next has logged the reason there,
// and does not cache it.
async function available<T>(result: Promise<T>): Promise<T> {
  try {
    return await result;
  } catch (error) {
    unstable_rethrow(error);
    throw new AlbumUnavailableError("The album is not available");
  }
}

const alts = new Map(photos.map(({ id, alt }) => [id, alt]));

function withAlt<P extends AlbumPhoto | AlbumTile>(photo: P): P {
  const alt = alts.get(photo.id);
  const group = "group" in photo && photo.group?.map(withAlt);
  return { ...photo, ...(alt && { alt }), ...(group && { group }) };
}

const staticPhotos: AlbumTile[] = photos.map(({ id, src, width, height, alt, capturedAt }) => ({
  id,
  main: src,
  thumb: src,
  download: `/photos/download/${id}`,
  width,
  height,
  capturedAt: new Date(capturedAt).toISOString(),
  alt,
}));
