import { constants } from "node:fs";
import { open, realpath } from "node:fs/promises";
import path from "node:path";

/** First and last byte, both included. */
export type ByteRange = { start: number; end: number };

export type OpenFile = {
  body: ReadableStream<Uint8Array>;
  /** Size of the whole file, also when only a range of it is read. */
  size: number;
};

/** Where photo files are. Read-only: the backend writes them. */
export interface MediaStorage {
  /**
   * Null when there is no such file. The range must lie inside the file. Aborting `signal` or
   * cancelling the body stops the reading.
   */
  open(path: string, options: { range?: ByteRange; signal: AbortSignal }): Promise<OpenFile | null>;
}

/** Files in a folder of this machine. */
export class FolderStorage implements MediaStorage {
  constructor(private readonly folder: string) {}

  async open(file: string, { range, signal }: { range?: ByteRange; signal: AbortSignal }) {
    signal.throwIfAborted();
    const target = await this.resolve(file);
    if (!target) return null;
    const handle = await open(target, constants.O_RDONLY);
    try {
      const { size } = await handle.stat();
      return { body: read(handle, range ?? { start: 0, end: size - 1 }), size };
    } catch (error) {
      await handle.close();
      throw error;
    }
  }

  /** The real path of a file inside the folder, links followed. Null for anything else. */
  private async resolve(file: string) {
    if (file.includes("\0")) return null;
    try {
      const root = await realpath(this.folder);
      const target = await realpath(path.join(root, file));
      return target.startsWith(root + path.sep) ? target : null;
    } catch (error) {
      if (["ENOENT", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) return null;
      throw error;
    }
  }
}

function read(handle: Awaited<ReturnType<typeof open>>, { start, end }: ByteRange) {
  let position = start;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const length = Math.min(64 * 1024, end + 1 - position);
        const { bytesRead, buffer } = length
          ? await handle.read(new Uint8Array(length), 0, length, position)
          : { bytesRead: 0, buffer: new Uint8Array() };
        if (!bytesRead) {
          await handle.close();
          controller.close();
          return;
        }
        position += bytesRead;
        controller.enqueue(buffer.subarray(0, bytesRead));
      } catch (error) {
        await handle.close().catch(() => {});
        throw error;
      }
    },
    cancel: () => handle.close(),
  });
}

/** How long Cloud Storage may take to start answering. The transfer itself has no limit. */
const RESPONSE_TIMEOUT = 10_000;

/** A Cloud Storage bucket, through its JSON API: one GET does not need the client library. */
export class BucketStorage implements MediaStorage {
  constructor(
    private readonly bucket: string,
    private readonly accessToken: () => Promise<string>,
    private readonly origin = "https://storage.googleapis.com",
  ) {}

  async open(file: string, { range, signal }: { range?: ByteRange; signal: AbortSignal }) {
    const slow = new AbortController();
    const timer = setTimeout(
      () => slow.abort(new Error("Cloud Storage did not answer in time")),
      RESPONSE_TIMEOUT,
    );
    try {
      const response = await fetch(
        `${this.origin}/storage/v1/b/${encodeURIComponent(this.bucket)}/o/${encodeURIComponent(file)}?alt=media`,
        {
          headers: {
            Authorization: `Bearer ${await this.accessToken()}`,
            "Accept-Encoding": "identity",
            ...(range && { Range: `bytes=${range.start}-${range.end}` }),
          },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.any([signal, slow.signal]),
        },
      );
      if (response.status !== (range ? 206 : 200) || !response.body) {
        await response.body?.cancel();
        if (response.status === 404) return null;
        throw new Error(`Cloud Storage answered ${response.status}`);
      }
      const size = range
        ? response.headers.get("content-range")?.split("/")[1]
        : response.headers.get("content-length");
      if (!size || !/^\d+$/.test(size)) {
        await response.body.cancel();
        throw new Error("Cloud Storage sent no size");
      }
      return { body: response.body, size: Number(size) };
    } finally {
      clearTimeout(timer);
    }
  }
}
