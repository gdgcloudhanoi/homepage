import { readdirSync, readFileSync } from "node:fs";
import { connect, createServer, type Server, type Socket } from "node:net";
import path from "node:path";

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { closeDatabase, clientOptions, collection } from "@/lib/db/client";
import { operations } from "@/lib/db/collections";
import { isDatabaseConfigured } from "@/lib/db/config";
import { guarded } from "@/lib/db/errors";
import { countAlbum, isShown } from "@/lib/db/photos";

import { admin, fill, sharedClient } from "./support/database";
import { photo, photoId } from "./support/documents";

const root = path.resolve(import.meta.dirname, "..");
const uri = process.env.MONGODB_URI!;

beforeAll(() => fill({ photos: [photo(1)] }));
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await closeDatabase();
});
afterAll(() => admin.close());

describe("the boundary of the database", () => {
  it("is only what docs/DATA.md of the backend allows this site", () => {
    expect(operations).toEqual({
      photos: ["find", "findOne", "aggregate"],
      links: ["findOne", "updateOne"],
      events: ["find", "findOne", "updateOne"],
      registrations: ["insertOne"],
      emails: ["insertOne"],
      rate_limits: ["findOneAndUpdate", "updateOne"],
    });
  });

  it("refuses other collections, and hides other operations", () => {
    for (const name of ["users", "sessions", "settings", "faces", "toString", "__proto__"]) {
      expect(() => collection(name as never)).toThrow(/off limits/);
    }
    expect(Object.keys(collection("photos"))).toEqual(["find", "findOne", "aggregate"]);
    expect(Object.keys(collection("links"))).toEqual(["findOne", "updateOne"]);
  });

  it("is crossed in lib/db only", () => {
    const skipped = [".git", ".next", "node_modules", "public", "test"];
    const files = readdirSync(root, { withFileTypes: true })
      .filter(({ name }) => !skipped.includes(name))
      .flatMap((entry) =>
        entry.isDirectory()
          ? readdirSync(path.join(root, entry.name), { recursive: true, encoding: "utf8" }).map(
              (file) => path.join(entry.name, file),
            )
          : [entry.name],
      )
      .filter((file) => /\.[cm]?[jt]sx?$/.test(file));
    const matching = (pattern: RegExp) =>
      files.filter((file) => pattern.test(readFileSync(path.join(root, file), "utf8"))).sort();

    // The script fills a local database, which the site itself may not do.
    expect(matching(/["'](mongodb|mongoose)(\/[^"']*)?["']/)).toEqual([
      "lib/db/client.ts",
      "lib/db/collections.ts",
      "lib/db/photos.ts",
      "lib/db/registrations.ts",
      "lib/db/transaction.ts",
      "scripts/dev-album.mts",
    ]);
    expect(matching(/\.collection\(|\.db\(/)).toEqual([
      "lib/db/client.ts",
      "scripts/dev-album.mts",
    ]);
    expect(matching(/\bMongoClient\(/)).toEqual(["lib/db/client.ts", "scripts/dev-album.mts"]);
  });
});

describe("the connection", () => {
  it("is one client per process, set up for Firestore", () => {
    collection("photos");
    const client = sharedClient();
    collection("links");
    expect(sharedClient()).toBe(client);
    expect(client.options).toMatchObject({ retryWrites: false, ignoreUndefined: true, maxPoolSize: 5 });
  });

  it("accepts the address of production, as .env.example shows it", () => {
    const example = readFileSync(path.join(root, ".env.example"), "utf8");
    const address = /mongodb:\/\/<\S+/.exec(example)![0].replace(/<(\w+)>/g, "$1");
    vi.stubEnv("MONGODB_URI", address);
    collection("photos");
    const { credentials, loadBalanced, tls, dbName, retryWrites } = sharedClient().options;
    expect(credentials?.mechanism).toBe("MONGODB-OIDC");
    expect(credentials?.mechanismProperties).toMatchObject({ ENVIRONMENT: "gcp" });
    expect({ loadBalanced, tls, dbName, retryWrites }).toEqual({
      loadBalanced: true,
      tls: true,
      dbName: "database",
      retryWrites: false,
    });
  });

  it("is absent without MONGODB_URI, also when that is empty", () => {
    expect(isDatabaseConfigured()).toBe(true);
    for (const value of [undefined, "", "  "]) {
      vi.stubEnv("MONGODB_URI", value);
      expect(isDatabaseConfigured()).toBe(false);
    }
  });

  it.each([
    ["no database name", "mongodb://u:hunter2@localhost/?retryWrites=false"],
    ["retryable writes", "mongodb://u:hunter2@localhost/db"],
    ["another scheme", "https://u:hunter2@localhost/db?retryWrites=false"],
    ["options the driver refuses", "mongodb://u:hunter2@localhost/db?retryWrites=false&nope=1"],
    ["a broken address", "mongodb://u:hun%ter2@loc%alhost/db?retryWrites=false"],
  ])("fails with %s, and never tells the address", async (_, value) => {
    vi.stubEnv("MONGODB_URI", value);
    expect(isDatabaseConfigured()).toBe(true);
    const error = await isShown(photoId(1)).catch((error: Error) => error);
    expect(error).toMatchObject({ name: "DatabaseError" });
    const { message, cause } = error as Error;
    expect(message).toMatch(/^photo check failed: ./);
    expect(message).not.toMatch(/hun|localhost/);
    expect(cause).toBeUndefined();
  });

  it("fails without telling the values of a document", async () => {
    const refused = () => {
      throw new Error('E11000 index: x dup key: { name: "Bí\nMật" } for a@example.com');
    };
    await expect(guarded("test", async () => refused())).rejects.toThrow(
      /^test failed: Error E11000 index: x dup key$/,
    );
  });

  it("is never opened by a build", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await expect(countAlbum()).rejects.toThrow("must not be used while building");
  });

  it("comes back after the database was away", async () => {
    const sockets = new Set<Socket>();
    const start = (port: number) =>
      new Promise<Server>((resolve) => {
        const server = createServer((socket) => {
          const upstream = connect(27017, "127.0.0.1");
          for (const [from, to] of [[socket, upstream], [upstream, socket]]) {
            sockets.add(from);
            from.on("error", () => to.destroy()).on("close", () => to.destroy()).pipe(to);
          }
        }).listen(port, "127.0.0.1", () => resolve(server));
      });
    const stop = (server: Server) => {
      for (const socket of sockets) socket.destroy();
      return new Promise((resolve) => server.close(resolve));
    };

    const first = await start(0);
    const { port } = first.address() as { port: number };
    await stop(first);
    const before = clientOptions.serverSelectionTimeoutMS;
    clientOptions.serverSelectionTimeoutMS = 1_000;
    vi.stubEnv(
      "MONGODB_URI",
      `mongodb://127.0.0.1:${port}/${new URL(uri).pathname.slice(1)}?directConnection=true&retryWrites=false`,
    );
    try {
      const back = () =>
        vi.waitFor(async () => expect(await isShown(photoId(1))).toBe(true), {
          timeout: 6_000,
          interval: 100,
        });
      await expect(isShown(photoId(1))).rejects.toThrow("photo check failed");
      const second = await start(port);
      // Without asking the database again so soon, and without a wait.
      const before = performance.now();
      await expect(isShown(photoId(1))).rejects.toThrow("could not be reached a moment ago");
      expect(performance.now() - before).toBeLessThan(500);
      await back();
      await stop(second);
      await expect(isShown(photoId(1))).rejects.toThrow("photo check failed");
      const third = await start(port);
      await back();
      await stop(third);
    } finally {
      clientOptions.serverSelectionTimeoutMS = before;
    }
  });
});
