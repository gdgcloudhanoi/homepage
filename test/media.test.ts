import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { closeDatabase } from "@/lib/db/client";
import { albumStorage } from "@/lib/media/config";
import { metadataToken } from "@/lib/media/google-token";
import { mediaResponse, parseRange } from "@/lib/media/response";
import { serveMedia } from "@/lib/media/serve";
import { BucketStorage, FolderStorage, type MediaStorage } from "@/lib/media/storage";
import { photos } from "@/lib/photos";

import { admin, fill } from "./support/database";
import { photo, photoId } from "./support/documents";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const HOUR = "public, max-age=3600, must-revalidate";
const bytes = Buffer.from(Array.from({ length: 200_000 }, (_, i) => i % 251));
const signal = new AbortController().signal;
const request = (headers = {}, method = "GET") =>
  new Request("http://localhost/media/x", { method, headers });
const read = async (response: Response) => Buffer.from(await response.arrayBuffer());

let folder: string;
beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "h4a-media-"));
  await mkdir(path.join(folder, "root/photos/main"), { recursive: true });
  await writeFile(path.join(folder, "root/photos/main/a.webp"), bytes);
  await writeFile(path.join(folder, "root/empty"), "");
  await writeFile(path.join(folder, "private.txt"), "private");
  await symlink(path.join(folder, "private.txt"), path.join(folder, "root/link.webp"));
});
afterAll(async () => {
  await rm(folder, { recursive: true });
  await admin.close();
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  await closeDatabase();
});

describe("ranges", () => {
  it.each([
    [null, undefined],
    ["bytes=0-0", { start: 0, end: 0 }],
    ["bytes=10-", { start: 10, end: 99 }],
    ["bytes=90-500", { start: 90, end: 99 }],
    ["bytes=-10", { start: 90, end: 99 }],
    ["bytes=-500", { start: 0, end: 99 }],
    ["bytes=100-", null],
    ["bytes=-0", null],
    ["bytes=5-4", undefined],
    ["bytes=-", undefined],
    ["bytes=0-1,5-6", undefined],
    ["items=0-1", undefined],
  ])("%j of 100 bytes", (header, range) => expect(parseRange(header, 100)).toEqual(range));
});

describe("the folder", () => {
  const open = (file: string) => new FolderStorage(path.join(folder, "root")).open(file, { signal });

  it("reads files whole and in part", async () => {
    const whole = await open("photos/main/a.webp");
    expect(whole?.size).toBe(bytes.length);
    expect((await read(new Response(whole!.body))).equals(bytes)).toBe(true);
    const part = await new FolderStorage(path.join(folder, "root")).open("photos/main/a.webp", {
      signal,
      range: { start: 65_000, end: 140_000 },
    });
    expect((await read(new Response(part!.body))).equals(bytes.subarray(65_000, 140_001))).toBe(true);
    expect((await read(new Response((await open("empty"))!.body))).length).toBe(0);
  });

  it.each([
    "missing.webp",
    "../private.txt",
    "photos/../../private.txt",
    "link.webp",
    "..",
    ".",
    "",
    "photos/main/a.webp/x",
    "a\0b",
  ])("has no %j", async (file) => expect(await open(file)).toBeNull());

  it("does not take an absolute path as one", async () => {
    expect(await open(path.join(folder, "private.txt"))).toBeNull();
  });
});

describe("the bucket", () => {
  let server: Server;
  let origin: string;
  let handle: (request: IncomingMessage, response: ServerResponse) => void;
  let seen: IncomingMessage[];
  beforeAll(async () => {
    server = createServer((request, response) => {
      seen.push(request);
      handle(request, response);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  });
  beforeEach(() => {
    seen = [];
    handle = ({ headers }, response) => {
      const [, start, end] = /^bytes=(\d+)-(\d+)$/.exec(headers.range ?? "")?.map(Number) ?? [];
      if (start === undefined) return response.setHeader("Content-Length", bytes.length).end(bytes);
      response.writeHead(206, { "Content-Range": `bytes ${start}-${end}/${bytes.length}` });
      response.end(bytes.subarray(start, end + 1));
    };
  });
  afterAll(() => new Promise((resolve) => server.close(resolve)));

  const bucket = () => new BucketStorage("my-bucket", async () => "token-1", origin);
  const file = { path: "photos/main/a b.webp", type: "image/webp" as const, size: bytes.length };
  const serve = (request_: Request, name?: string, storage: () => MediaStorage = bucket) =>
    mediaResponse(request_, "id-main", file, storage, name);

  it("sends the file with its headers", async () => {
    const response = await serve(request());
    expect(response.status).toBe(200);
    expect(Object.fromEntries(response.headers)).toEqual({
      "accept-ranges": "bytes",
      "cache-control": HOUR,
      "content-length": String(bytes.length),
      "content-type": "image/webp",
      etag: `"id-main-${bytes.length}"`,
      "x-content-type-options": "nosniff",
    });
    expect((await read(response)).equals(bytes)).toBe(true);
    expect(seen[0].url).toBe("/storage/v1/b/my-bucket/o/photos%2Fmain%2Fa%20b.webp?alt=media");
    expect(seen[0].method).toBe("GET");
    expect(seen[0].headers.authorization).toBe("Bearer token-1");
  });

  it("names a download", async () => {
    const response = await serve(request(), "gdg-cloud-hanoi-0123456789ab");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="gdg-cloud-hanoi-0123456789ab.webp"',
    );
    await response.body?.cancel();
  });

  it("answers 304 and HEAD without the storage", async () => {
    const etag = `"id-main-${bytes.length}"`;
    for (const tag of [etag, `W/${etag}`, `"x", ${etag}`, "*"]) {
      const response = await serve(request({ "If-None-Match": tag }));
      expect([response.status, response.headers.get("etag")]).toEqual([304, etag]);
      expect(response.headers.get("cache-control")).toBe(HOUR);
    }
    const head = await serve(request({}, "HEAD"));
    expect([head.status, head.headers.get("content-length"), head.body]).toEqual([
      200,
      String(bytes.length),
      null,
    ]);
    expect(seen).toHaveLength(0);
  });

  it("sends one range", async () => {
    const etag = `"id-main-${bytes.length}"`;
    const part = await serve(request({ Range: "bytes=100-199", "If-Range": etag }));
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(`bytes 100-199/${bytes.length}`);
    expect(part.headers.get("content-length")).toBe("100");
    expect((await read(part)).equals(bytes.subarray(100, 200))).toBe(true);

    const changed = await serve(request({ Range: "bytes=100-199", "If-Range": '"old"' }));
    expect(changed.status).toBe(200);
    await changed.body?.cancel();
    const outside = await serve(request({ Range: `bytes=${bytes.length}-` }));
    expect([outside.status, outside.headers.get("content-range")]).toEqual([
      416,
      `bytes */${bytes.length}`,
    ]);
  });

  it("stops the transfer when the visitor leaves", async () => {
    const closed = new Promise<void>((resolve) => {
      handle = (_, response) => {
        response.setHeader("Content-Length", 10_000_000);
        response.write(bytes);
        response.on("close", resolve);
      };
    });
    const { body } = await serve(request());
    const reader = body!.getReader();
    await reader.read();
    await reader.cancel();
    await closed;

    const leaving = new AbortController();
    handle = () => leaving.abort();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const gone = await serve(new Request("http://localhost/", { signal: leaving.signal }));
    expect(gone.status).toBe(499);
    expect(log).not.toHaveBeenCalled();
  });

  it("answers 502 when the storage fails, 404 when it has no file, and lets nobody cache that", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const status = (code: number) => {
      handle = (_, response) => response.writeHead(code, { Location: "/elsewhere" }).end("reason");
    };
    for (const code of [302, 401, 403, 429, 500, 503, 206]) {
      status(code);
      const response = await serve(request());
      expect([code, response.status]).toEqual([code, 502]);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("etag")).toBeNull();
    }
    handle = (request_) => request_.socket.destroy();
    expect((await serve(request())).status).toBe(502);
    // The metadata server is away.
    const noToken = new BucketStorage("b", () => Promise.reject(new Error("no token")), origin);
    expect((await serve(request(), undefined, () => noToken)).status).toBe(502);

    status(404);
    const missing = await serve(request());
    expect([missing.status, missing.headers.get("cache-control")]).toEqual([404, "no-store"]);
    expect(log.mock.calls.join("\n")).not.toContain("token-1");
  });

  it("signs in through the metadata server, once an hour", async () => {
    let status = 200;
    handle = (_, response) => {
      response.writeHead(status).end(JSON.stringify({ access_token: "t", expires_in: 3599 }));
    };
    const token = metadataToken(origin);
    expect([await token(), await token()]).toEqual(["t", "t"]);
    expect(seen).toHaveLength(1);
    expect(seen[0].headers["metadata-flavor"]).toBe("Google");
    expect(seen[0].url).toBe("/computeMetadata/v1/instance/service-accounts/default/token");
    vi.useFakeTimers({ now: Date.now() + 3_400_000, toFake: ["Date"] });
    status = 500;
    await expect(token()).rejects.toThrow("the metadata server answered 500");
    status = 200;
    expect(await token()).toBe("t");
  });

  it("refuses a range of a file that is not the recorded one", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await mediaResponse(
      request({ Range: "bytes=0-9" }),
      "v",
      { ...file, size: 50 },
      bucket,
    );
    expect(response.status).toBe(502);
  });
});

describe("the configuration", () => {
  it("takes one storage, and a folder in production only when told", () => {
    expect(albumStorage({ STORAGE_BUCKET: "gdg.firebasestorage.app" })).toBeInstanceOf(BucketStorage);
    expect(albumStorage({ MEDIA_DIR: ".media", STORAGE_BUCKET: "" })).toBeInstanceOf(FolderStorage);
    expect(() => albumStorage({})).toThrow(/STORAGE_BUCKET or MEDIA_DIR/);
    expect(() => albumStorage({ STORAGE_BUCKET: "bucket", MEDIA_DIR: ".media" })).toThrow(/not both/);
    expect(() => albumStorage({ STORAGE_BUCKET: "gs://b/x" })).toThrow(/name of a bucket/);
    const production = { MEDIA_DIR: ".media", NODE_ENV: "production" };
    expect(() => albumStorage(production)).toThrow(/for development/);
    expect(albumStorage({ ...production, MEDIA_DIR_IN_PRODUCTION: "true" })).toBeInstanceOf(
      FolderStorage,
    );
  });
});

describe("the photos of the album", () => {
  beforeEach(async () => {
    await fill({ photos: [photo(1), photo(2, { hidden: true }), photo(3)] });
    vi.stubEnv("MEDIA_DIR", path.join(folder, "root"));
    await writeFile(path.join(folder, `root/photos/main/${photoId(1)}.webp`), bytes);
  });

  it("are served while they are public", async () => {
    const response = await serveMedia(request(), photoId(1), "main");
    expect(response.status).toBe(200);
    expect((await read(response)).equals(bytes)).toBe(true);
    expect(response.headers.get("cache-control")).toBe(HOUR);

    const etag = response.headers.get("etag")!;
    const again = () => serveMedia(request({ "If-None-Match": etag }), photoId(1), "main");
    expect((await again()).status).toBe(304);
    await admin
      .db()
      .collection<{ _id: string }>("photos")
      .updateOne({ _id: photoId(1) }, { $set: { hidden: true } });
    expect((await again()).status).toBe(404);
  });

  it("are 404 when hidden, unknown or malformed", async () => {
    for (const id of [photoId(2), photoId(99), "x", "../a", photoId(1).toUpperCase(), ""]) {
      const response = await serveMedia(request({ "If-None-Match": "*" }), id, "main");
      expect([id, response.status]).toEqual([id, 404]);
      expect(response.headers.get("cache-control")).toBe("public, max-age=60");
    }
  });

  it("are 503 without the database, and 502 without the storage", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("MEDIA_DIR", "");
    expect((await serveMedia(request(), photoId(3), "main")).status).toBe(502);
    vi.stubEnv("MONGODB_URI", "mongodb://localhost:1/x");
    const response = await serveMedia(request({ "If-None-Match": "*" }), photoId(3), "main");
    expect([response.status, response.headers.get("cache-control")]).toEqual([503, "no-store"]);
  });
});

describe("without a database", () => {
  it("both copies of the 20 photos are their file in public/", async () => {
    vi.stubEnv("MONGODB_URI", "");
    const [{ id }] = photos;
    for (const variant of ["main", "thumb"] as const) {
      const response = await serveMedia(request(), id, variant);
      expect([response.status, response.headers.get("content-type")]).toEqual([200, "image/webp"]);
      const body = await read(response);
      expect(body.toString("latin1", 8, 12)).toBe("WEBP");
      expect(response.headers.get("content-length")).toBe(String(body.length));
    }
    const download = await serveMedia(request({}, "HEAD"), id, "main", true);
    expect(download.headers.get("content-disposition")).toBe(
      `attachment; filename="gdg-cloud-hanoi-${id.slice(-12)}.webp"`,
    );
    expect((await serveMedia(request(), photoId(1), "main")).status).toBe(404);
  });
});
