import type { ByteRange, MediaStorage } from "./storage";

// The bytes of an address never change, but a photo can be hidden: every cache has to ask again
// after an hour. That costs one short read of the database and a 304, not the file.
const CACHE_CONTROL = "public, max-age=3600, must-revalidate";

type StoredFile = { path: string; type: "image/webp" | "image/jpeg"; size: number };

// Next 16.5 drops Content-Length from the answers of route handlers and sends them chunked. It is
// set all the same: it is right, and starts to count once Next keeps it.

/**
 * Answers a GET or HEAD for a file that the caller has checked to be public.
 * `name` makes it a download, and gets the extension of the file.
 */
export async function mediaResponse(
  request: Request,
  version: string,
  file: StoredFile,
  storage: () => MediaStorage,
  name?: string,
): Promise<Response> {
  const etag = `"${version}-${file.size}"`;
  const headers = new Headers({
    "Cache-Control": CACHE_CONTROL,
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  });
  if (matches(request.headers.get("if-none-match"), etag)) {
    return new Response(null, { status: 304, headers });
  }

  headers.set("Content-Type", file.type);
  headers.set("Accept-Ranges", "bytes");
  if (name) {
    const extension = file.type === "image/jpeg" ? "jpg" : "webp";
    headers.set("Content-Disposition", `attachment; filename="${name}.${extension}"`);
  }
  if (request.method === "HEAD") {
    headers.set("Content-Length", String(file.size));
    return new Response(null, { headers });
  }

  const ifRange = request.headers.get("if-range");
  const range =
    !ifRange || ifRange === etag ? parseRange(request.headers.get("range"), file.size) : undefined;
  if (range === null) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${file.size}`, "Cache-Control": "no-store" },
    });
  }

  let opened;
  try {
    opened = await storage().open(file.path, { range, signal: request.signal });
    if (opened && range && opened.size !== file.size) {
      await opened.body.cancel();
      throw new Error("the stored file has another size than its record");
    }
  } catch (error) {
    // The visitor left: nobody reads this answer.
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.error(`[media] ${file.path}: ${error instanceof Error ? error.message : "failed"}`);
    return unavailable(502);
  }
  if (!opened) {
    console.error(`[media] ${file.path}: the file is missing`);
    return notFound("no-store");
  }

  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${file.size}`);
    headers.set("Content-Length", String(range.end - range.start + 1));
    return new Response(opened.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(opened.size));
  return new Response(opened.body, { headers });
}

/** Cached briefly: the photo may be uploaded or shown again in a moment. */
export const notFound = (cacheControl = "public, max-age=60") =>
  new Response("Not found", { status: 404, headers: { "Cache-Control": cacheControl } });

/** 503: the database did not answer. 502: the storage did not. */
export const unavailable = (status: 502 | 503) =>
  new Response("Temporarily unavailable", {
    status,
    headers: { "Cache-Control": "no-store", "Retry-After": "30" },
  });

/** If-None-Match: a list of tags, compared without their W/ mark. */
const matches = (header: string | null, etag: string) =>
  !!header &&
  header
    .split(",")
    .map((tag) => tag.trim().replace(/^W\//, ""))
    .some((tag) => tag === "*" || tag === etag);

/**
 * One byte range. Undefined to send the whole file: no header, several ranges, or not understood,
 * all of which HTTP allows to ignore. Null when the range is outside the file.
 */
export function parseRange(header: string | null, size: number): ByteRange | null | undefined {
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(header ?? "") ?? [];
  if (!first && !last) return undefined;
  if (!first) {
    const length = Number(last);
    return length ? { start: Math.max(0, size - length), end: size - 1 } : null;
  }
  const start = Number(first);
  if (last && Number(last) < start) return undefined;
  if (start >= size) return null;
  return { start, end: last ? Math.min(Number(last), size - 1) : size - 1 };
}
