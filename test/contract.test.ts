import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

import { operations } from "@/lib/db/collections";
import { genders, levels, maxLengths, roles, topics } from "@/lib/registration/schema";

import { photoIndexes, registrationIndexes } from "./support/database";
import { event, links, nastyAlbum } from "./support/documents";

// The backend owns the database. Its repository is next to this one on a developer's machine, and
// absent in CI: these checks are then skipped.
const backend = process.env.BACKEND_DIR || path.resolve(import.meta.dirname, "../../backend");
const load = (file: string) =>
  import(/* @vite-ignore */ pathToFileURL(path.join(backend, "src/database", file)).href);

describe.skipIf(!existsSync(path.join(backend, "src/database/documents.ts")))("the backend", () => {
  it("accepts the documents of these tests", async () => {
    const { photoSchema, linkSchema, eventSchema } = await load("documents.ts");
    for (const document of nastyAlbum()) photoSchema.strict().parse(document);
    for (const document of links) linkSchema.strict().parse(document);
    eventSchema.strict().parse(event("x"));
  });

  it("has the indexes these tests rely on, and the collections", async () => {
    const { indexes } = await load("indexes.ts");
    const { collectionNames } = await load("documents.ts");
    type Index = { collection: string; key: object; unique?: true; sparse?: true };
    const of = (name: string) =>
      (indexes as Index[])
        .filter(({ collection }) => collection === name)
        .map(({ key, unique, sparse }) => ({
          key,
          ...(unique && { unique }),
          ...(sparse && { sparse }),
        }));
    expect(of("photos")).toEqual(photoIndexes);
    expect(of("registrations")).toEqual(registrationIndexes);
    expect(collectionNames).toEqual(expect.arrayContaining(Object.keys(operations)));
  });

  it("has the ticket code and the sample tickets that are copied here", async () => {
    const root = path.resolve(import.meta.dirname, "..");
    for (const [copy, original] of [
      ["lib/tickets/ticket.ts", "src/tickets/ticket.ts"],
      ["test/support/ticket-vectors.json", "docs/ticket-vectors.json"],
    ]) {
      expect(await readFile(path.join(root, copy), "utf8"), copy).toBe(
        await readFile(path.join(backend, original), "utf8"),
      );
    }
  });

  it("knows every choice of the registration form, and has room for every text", async () => {
    const { registrationSchema } = await load("documents.ts");
    const { shape } = registrationSchema;
    const values = (options: readonly { value: string }[]) => options.map(({ value }) => value);
    expect(shape.gender.unwrap().options).toEqual(values(genders));
    expect(shape.role.unwrap().options).toEqual(values(roles));
    expect(shape.level.unwrap().options).toEqual(values(levels));
    expect(shape.topics.element.options).toEqual(values(topics));
    for (const field of ["name", "phone", "company", "title", "linkedin", "question"] as const) {
      expect(shape[field].safeParse("a".repeat(maxLengths[field])).success, field).toBe(true);
    }
  });
});
