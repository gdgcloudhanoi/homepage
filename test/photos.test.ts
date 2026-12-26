import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { decodeCursor, encodeCursor } from "@/lib/album-cursor";
import type { AlbumTile } from "@/lib/album-types";
import { clientOptions, closeDatabase, collection } from "@/lib/db/client";
import { countClick, findLink } from "@/lib/db/links";
import { countAlbum, findMediaFile, isShown, loadPage, loadTile, PAGE_SIZE } from "@/lib/db/photos";

import { admin, type Command, explain, fill, record, sharedClient } from "./support/database";
import { groupId, links, nastyAlbum, photo, type PhotoDocument, photoId, SECRET } from "./support/documents";

let commands: Command[];

beforeAll(() => {
  Object.assign(clientOptions, { monitorCommands: true });
  collection("photos");
  commands = record(sharedClient());
});
afterAll(async () => {
  await closeDatabase();
  await admin.close();
});

type Unit = { id: string; group: string[] };
const unit = ({ id, group }: AlbumTile): Unit => ({ id, group: group?.map((p) => p.id) ?? [] });

/** The whole album worked out in memory, straight from the rules. */
function expected(documents: PhotoDocument[]): Unit[] {
  type Doc = PhotoDocument & { group?: string; cover?: true; pinned?: number };
  const time = (d: Doc) => d.capturedAt?.getTime() ?? -Infinity;
  const shown = (documents as Doc[])
    .filter((d) => !d.hidden)
    .sort((a, b) => time(b) - time(a) || (a._id < b._id ? 1 : -1));
  // NaN from -Infinity minus itself is falsy, so undated photos fall through to the id.
  const units = new Map<string, Doc[]>();
  for (const d of shown) units.set(d.group ?? d._id, [...(units.get(d.group ?? d._id) ?? []), d]);
  const list = [...units.values()].map((members) => {
    const head = members.find((d) => d.cover) ?? members[0];
    const rank = Math.min(...members.map((d) => d.pinned ?? Infinity));
    return { head, members, rank, place: shown.indexOf(head) };
  });
  list.sort((a, b) => (a.rank === b.rank ? a.place - b.place : a.rank - b.rank));
  return list.map(({ head, members }) => ({
    id: head._id,
    group: members.filter((d) => d !== head).map((d) => d._id),
  }));
}

/** Reads to the end, through the text form of the cursor. `between` runs after each page. */
async function readAll(size?: number, between?: (page: number) => Promise<void>) {
  const pages: Unit[][] = [];
  let after: string | null = null;
  do {
    const page = await loadPage(after === null ? null : decodeCursor(after), size);
    pages.push(page.tiles.map(unit));
    after = page.end && encodeCursor(page.end);
    if (after) await between?.(pages.length);
    if (pages.length > 200) throw new Error("the list does not end");
  } while (after);
  return pages;
}

const update = (n: number, change: object) =>
  admin.db().collection<{ _id: string }>("photos").updateOne({ _id: photoId(n) }, change);

describe("the album", () => {
  beforeEach(() => fill({ photos: nastyAlbum() }));

  it("has every shown photo once, in order, on full pages", async () => {
    const wanted = expected(nastyAlbum());
    const pages = await readAll();
    expect(pages.flat()).toEqual(wanted);
    expect(pages.map((page) => page.length)).toEqual([48, 48, wanted.length - 96]);
    // The rules by example, in case the model above shares a mistake with the code.
    expect(pages[0].slice(0, 4)).toEqual([
      { id: photoId(3), group: [] },
      { id: photoId(7), group: [photoId(6), photoId(5)] },
      { id: photoId(131), group: [] },
      { id: photoId(119), group: [] },
    ]);
    expect(pages.flat().find(({ id }) => id === photoId(141))?.group).toEqual([101, 58].map(photoId));
    expect(pages.flat().find(({ id }) => id === photoId(22))?.group).toEqual([photoId(21)]);
    expect(pages.flat().find(({ id }) => id === photoId(32))?.group).toEqual([photoId(31)]);
    expect(pages.flat().find(({ id }) => id === photoId(41))?.group).toEqual([]);
  });

  it.each([5, 7, 13, 47, 49, 104, 105, 106, 200])("is the same on pages of %i", async (size) => {
    expect((await readAll(size)).flat()).toEqual(expected(nastyAlbum()));
  });

  it("goes on when the photo at the end of a page is hidden, deleted or grouped", async () => {
    const wanted = expected(nastyAlbum()).map(({ id }) => id);
    const last = (page: number) => wanted[page * 20 - 1];
    const photos = admin.db().collection<{ _id: string }>("photos");
    const pages = await readAll(20, async (page) => {
      const _id = last(page);
      if (page % 3 === 1) await photos.updateOne({ _id }, { $set: { hidden: true } });
      if (page % 3 === 2) await photos.deleteOne({ _id });
      if (page % 3 === 0) {
        // Into the first group, whose tile is far down the list.
        await photos.updateOne({ _id }, { $set: { group: groupId(1) } });
      }
    });
    expect(pages.flat().map(({ id }) => id)).toEqual(wanted);
  });

  it("crosses from dated to undated photos when a page ends exactly there", async () => {
    const minute = (n: number) => new Date(Date.UTC(2026, 9, 31, 6, n));
    await fill({
      photos: [photo(1), photo(2), photo(3, { capturedAt: minute(1) }), photo(4, { capturedAt: minute(2) })],
    });
    expect((await readAll(2)).map((page) => page.map(({ id }) => id))).toEqual([
      [photoId(4), photoId(3)],
      [photoId(2), photoId(1)],
    ]);
    expect((await readAll(1)).flat()).toHaveLength(4);
  });

  it("ends without an empty page, also when only hidden photos are left", async () => {
    const wanted = expected(nastyAlbum());
    expect((await loadPage(null, wanted.length)).end).toBeNull();
    await fill({ photos: [...Array(200).keys()].map((n) => photo(n, { hidden: n < 150 })) });
    const page = await loadPage(null, 50);
    expect([page.tiles.length, page.end]).toEqual([50, null]);
    await fill({});
    expect(await loadPage(null)).toEqual({ tiles: [], end: null });
  });

  it("counts photos and tiles", async () => {
    const wanted = expected(nastyAlbum());
    expect(await countAlbum()).toEqual({
      photos: nastyAlbum().filter(({ hidden }) => !hidden).length,
      tiles: wanted.length,
    });
    await fill({});
    expect(await countAlbum()).toEqual({ photos: 0, tiles: 0 });
  });

  it("finds the tile of one photo", async () => {
    expect(unit((await loadTile(photoId(58)))!)).toEqual({
      id: photoId(141),
      group: [photoId(101), photoId(58)],
    });
    expect(unit((await loadTile(photoId(5)))!).id).toBe(photoId(7));
    expect(unit((await loadTile(photoId(21)))!)).toEqual({ id: photoId(22), group: [photoId(21)] });
    expect(unit((await loadTile(photoId(1)))!)).toEqual({ id: photoId(1), group: [] });
    expect(await loadTile(photoId(20))).toBeNull();
    expect(await loadTile(photoId(999))).toBeNull();
    expect([await isShown(photoId(1)), await isShown(photoId(20)), await isShown(photoId(999))]).toEqual([
      true,
      false,
      false,
    ]);
  });

  it("leaves out incomplete photos everywhere", async () => {
    await update(1, { $unset: { "files.thumb": "" } });
    await update(2, { $set: { "files.main.width": 0 } });
    await update(3, { $unset: { "files.main.path": "" } });
    await update(4, { $unset: { hidden: "" } });
    const ids = (await readAll()).flat().map(({ id }) => id);
    for (const n of [1, 2, 3, 4]) {
      expect(ids).not.toContain(photoId(n));
      expect(await isShown(photoId(n))).toBe(false);
    }
    expect(ids).toContain(photoId(9));
  });

  it("gives the files of the copies, and nothing else", async () => {
    expect(await findMediaFile(photoId(1), "main")).toEqual({
      path: `photos/main/${photoId(1)}.webp`,
      type: "image/webp",
      size: 900_001,
    });
    expect((await findMediaFile(photoId(1), "thumb"))?.path).toBe(`photos/thumb/${photoId(1)}.webp`);
    expect(await findMediaFile(photoId(20), "main")).toBeNull();
    expect(await findMediaFile(photoId(999), "main")).toBeNull();
    for (const path of [`photos/original/${photoId(1)}.jpg`, "photos/main/../original/x.jpg"]) {
      await update(1, { $set: { "files.main.path": path } });
      expect(await findMediaFile(photoId(1), "main")).toBeNull();
    }
  });

  it("returns plain data without private fields", async () => {
    const results = [
      await loadPage(null),
      await loadTile(photoId(58)),
      await findMediaFile(photoId(1), "main"),
    ];
    const { tiles } = await loadPage(null);
    expect(structuredClone(tiles)).toEqual(tiles);
    expect(JSON.stringify(results)).not.toMatch(new RegExp(`${SECRET}|original|storage\\.example`));
    const keys = ["capturedAt", "download", "height", "id", "main", "thumb", "width"];
    for (const { group = [], ...tile } of tiles) {
      for (const one of [tile, ...group]) expect(Object.keys(one).sort()).toEqual(keys);
    }
  });
});

describe("the queries", () => {
  it("ask for public fields only, and use an index", async () => {
    await fill({ photos: nastyAlbum(), links });
    commands.length = 0;
    await readAll();
    await loadTile(photoId(58));
    await isShown(photoId(1));
    await findMediaFile(photoId(1), "main");
    await findMediaFile(photoId(1), "thumb");
    await countAlbum();
    await findLink("bevy");
    await countClick("bevy");

    const allowed =
      /^(_id|url|code|expiresAt|capturedAt|hidden|pinned|group|cover|files\.(main|thumb)\.(path|type|size|width|height))$/;
    const used = new Set<string>();
    for (const entry of commands) {
      expect(["photos find", "photos aggregate", "links find", "links update"]).toContain(
        `${entry.collection} ${entry.name}`,
      );
      if (entry.name === "find") {
        const fields = Object.keys(entry.command.projection ?? {});
        expect(fields.length).toBeGreaterThan(0);
        for (const field of fields) expect(field).toMatch(allowed);
      }
      const plan = await explain(entry);
      expect(plan.stages, JSON.stringify(entry.command.filter)).not.toContain("COLLSCAN");
      expect(plan.stages).not.toContain("SORT");
      used.add(plan.index ?? "_id_");
      // The index gives this order here even when the query does not ask for all of it.
      if (plan.index === "capturedAt_-1__id_-1") {
        expect(Object.fromEntries(entry.command.sort)).toEqual({ capturedAt: -1, _id: -1 });
      }
      // Reading a page must not walk through the pages before it, only through the photos taken at
      // the very time of the cursor: 60 here, one or two in a real album.
      if (entry.name === "find") expect(plan.examined).toBeLessThanOrEqual(PAGE_SIZE + 1 + 60);
    }
    expect([...used].sort()).toEqual([
      "_id_",
      "capturedAt_-1__id_-1",
      "group_1",
      "pinned_1",
      "uploadedAt_-1__id_-1",
    ]);
  });
});

describe("the cursor", () => {
  it("survives the round trip", () => {
    for (const capturedAt of [new Date("2026-10-31T10:22:33.456Z"), new Date(-5), null]) {
      const position = { id: photoId(1), capturedAt };
      expect(decodeCursor(encodeCursor(position))).toEqual(position);
    }
  });

  it.each(["", "none", photoId(1), `_${photoId(1)}`, `1e3_${photoId(1)}`, "1_x", `9999999999999999_${photoId(1)}`, `none_${photoId(1)}\n`])(
    "refuses %j",
    (text) => expect(decodeCursor(text)).toBeNull(),
  );
});
