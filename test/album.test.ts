import { once } from "node:events";
import { type AddressInfo, createServer } from "node:net";

import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/(site)/photos/feed/route";
import {
  countAlbumPhotos,
  getAlbumPage,
  getAlbumTile,
  getPinnedTiles,
  ifAvailable,
  isFullAlbum,
} from "@/lib/album";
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

  it("lets a page go on without it, but hides no other error", async () => {
    vi.stubEnv("MONGODB_URI", "mongodb://localhost:1/x");
    expect(await isFullAlbum()).toBe(true);
    expect(await ifAvailable(getAlbumPage())).toBeNull();
    await expect(ifAvailable(getAlbumPage("x"))).rejects.toThrow(RangeError);
  });

  it("refuses a malformed cursor", async () => {
    expect((await feed()).status).toBe(400);
    expect((await feed("x")).status).toBe(400);
    await expect(getAlbumPage("x")).rejects.toThrow(RangeError);
  });
});

describe("the pinned photos of the home page", () => {
  // The module remembers what it read, so every test starts with a new one.
  const load = async () => {
    vi.resetModules();
    return (await import("@/lib/album")).getPinnedTiles;
  };

  it("are the 20 photos without a database", async () => {
    vi.stubEnv("MONGODB_URI", "");
    expect(await isFullAlbum()).toBe(false);
    expect((await getPinnedTiles()).map(({ id }) => id)).toEqual(photos.map(({ id }) => id));
  });

  it("are the shown pinned photos alone, in their order", async () => {
    await fill({
      photos: [
        photo(1, { pinned: 2 }),
        photo(2),
        photo(3, { pinned: 0 }),
        photo(4, { pinned: 1, hidden: true }),
      ],
    });
    const getPinned = await load();
    expect((await getPinned()).map(({ id }) => id)).toEqual([photoId(3), photoId(1)]);
    await fill({ photos: [photo(2)] });
    expect(await (await load())()).toEqual([]);
  });

  it("are the last ones known when the database is away, and none when nothing is known", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await fill({ photos: [photo(1, { pinned: 0 })] });
    const getPinned = await load();
    const known = await getPinned();
    expect(known).toHaveLength(1);

    vi.stubEnv("MONGODB_URI", "mongodb://localhost:1/x");
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 61_000);
    expect(await getPinned()).toEqual(known);
    // Longer than a hidden photo may stay.
    clock.mockReturnValue(now + 61 * 60_000);
    expect(await getPinned()).toEqual([]);
    expect(await (await load())()).toEqual([]);
  });

  it("do not keep the page waiting for a slow database", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Accepts connections and never answers.
    const silent = createServer().listen(0, "127.0.0.1");
    await once(silent, "listening");
    const { port } = silent.address() as AddressInfo;
    vi.stubEnv("MONGODB_URI", `mongodb://127.0.0.1:${port}/x?retryWrites=false`);
    const start = performance.now();
    expect(await (await load())()).toEqual([]);
    expect(performance.now() - start).toBeLessThan(2_500);
    silent.close();
  });
});
