import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/(site)/photos/feed/route";
import { countAlbumPhotos, getAlbumPage, getAlbumTile } from "@/lib/album";
import { closeDatabase } from "@/lib/db/client";
import { photos } from "@/lib/photos";
import { NextRequest } from "next/server";

import { admin, fill } from "./support/database";
import { nastyAlbum, photo, photoId } from "./support/documents";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {}, io: async () => {} }));

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await closeDatabase();
});
afterAll(() => admin.close());

const feed = (after?: string | null) =>
  GET(new NextRequest(`http://localhost/photos/feed${after ? `?after=${after}` : ""}`));

describe("the album of the pages", () => {
  it("is the database when there is one", async () => {
    await fill({ photos: nastyAlbum() });
    const first = await getAlbumPage();
    expect(first.tiles).toHaveLength(48);
    const response = await feed(first.next);
    expect(response.headers.get("cache-control")).toBe("public, max-age=60, stale-while-revalidate=60");
    expect(await response.json()).toEqual(await getAlbumPage(first.next));
    expect(await countAlbumPhotos()).toEqual({ photos: 135, tiles: expect.any(Number) });
    expect(await getAlbumTile(photoId(20))).toBeNull();
    expect(await getAlbumTile("x")).toBeNull();
  });

  it("keeps the descriptions of the 20 photos", async () => {
    await fill({ photos: [{ ...photo(1), _id: photos[0].id }, photo(2)] });
    expect((await getAlbumTile(photos[0].id))?.alt).toEqual(photos[0].alt);
    expect((await getAlbumTile(photoId(2)))).not.toHaveProperty("alt");
  });

  it("is the 20 photos without a database", async () => {
    vi.stubEnv("MONGODB_URI", "");
    const { tiles, next } = await getAlbumPage();
    expect(next).toBeNull();
    expect(tiles.map(({ id }) => id)).toEqual(photos.map(({ id }) => id));
    expect(tiles[0]).toEqual({
      id: photos[0].id,
      main: photos[0].src,
      thumb: photos[0].src,
      download: `/photos/download/${photos[0].id}`,
      width: 2160,
      height: 1440,
      capturedAt: "2026-10-31T10:22:00.000Z",
      alt: photos[0].alt,
    });
    expect(await getAlbumTile(photos[3].id)).toEqual(tiles[3]);
    expect(await countAlbumPhotos()).toEqual({ photos: 20, tiles: 20 });
    expect((await getAlbumPage(`none_${photoId(1)}`)).tiles).toEqual([]);
  });

  it("is an error when the database fails, never the 20 photos", async () => {
    vi.stubEnv("MONGODB_URI", "mongodb://localhost:1/x");
    const name = "AlbumUnavailableError";
    await expect(getAlbumPage()).rejects.toMatchObject({ name });
    await expect(getAlbumTile(photos[0].id)).rejects.toMatchObject({ name });
    await expect(countAlbumPhotos()).rejects.toMatchObject({ name });
    const response = await feed(`none_${photoId(1)}`);
    expect([response.status, response.headers.get("cache-control")]).toEqual([503, "no-store"]);
  });

  it("refuses a malformed cursor", async () => {
    expect((await feed()).status).toBe(400);
    expect((await feed("x")).status).toBe(400);
    await expect(getAlbumPage("x")).rejects.toThrow(RangeError);
  });
});
