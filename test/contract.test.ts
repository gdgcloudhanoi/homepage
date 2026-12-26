import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

import { operations } from "@/lib/db/collections";

import { photoIndexes } from "./support/database";
import { links, nastyAlbum } from "./support/documents";

// The backend owns the database. Its repository is next to this one on a developer's machine, and
// absent in CI: these checks are then skipped.
const backend = process.env.BACKEND_DIR || path.resolve(import.meta.dirname, "../../backend");
const load = (file: string) =>
  import(/* @vite-ignore */ pathToFileURL(path.join(backend, "src/database", file)).href);

describe.skipIf(!existsSync(path.join(backend, "src/database/documents.ts")))("the backend", () => {
  it("accepts the documents of these tests", async () => {
    const { photoSchema, linkSchema } = await load("documents.ts");
    for (const document of nastyAlbum()) photoSchema.strict().parse(document);
    for (const document of links) linkSchema.strict().parse(document);
  });

  it("has the indexes these tests rely on, and the collections", async () => {
    const { indexes } = await load("indexes.ts");
    const { collectionNames } = await load("documents.ts");
    type Index = { collection: string; key: object; unique?: true; sparse?: true };
    expect(
      (indexes as Index[])
        .filter(({ collection }) => collection === "photos")
        .map(({ key, unique, sparse }) => ({
          key,
          ...(unique && { unique }),
          ...(sparse && { sparse }),
        })),
    ).toEqual(photoIndexes);
    expect(collectionNames).toEqual(expect.arrayContaining(Object.keys(operations)));
  });
});
