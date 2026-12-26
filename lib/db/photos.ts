import "server-only";

import type { Document, Filter } from "mongodb";
import { z } from "zod";

import type { AlbumPhoto, AlbumTile } from "../album-types";
import { collection } from "./client";
import { guarded } from "./errors";

export const PAGE_SIZE = 48;
/** The backend allows no more pinned photos than this. */
const MAX_PINNED = 20;

export type MediaVariant = "main" | "thumb";

/** Where a page of the feed ends: the values it is sorted by, so the photo itself may be gone. */
export type Position = { id: string; capturedAt: Date | null };

export type PageOfTiles = { tiles: AlbumTile[]; end: Position | null };

// What the site may see of a photo. Never metadata, the original, file URLs with a token, who
// uploaded it or its name. The paths only tell that the files exist.
const albumFields = {
  capturedAt: 1,
  "files.main.path": 1,
  "files.main.width": 1,
  "files.main.height": 1,
  "files.thumb.path": 1,
  hidden: 1,
  pinned: 1,
  group: 1,
  cover: 1,
} as const;

const size = z.int().min(1);
const path = z.string().min(1);
const albumDocument = z.object({
  _id: z.string(),
  capturedAt: z.date().optional(),
  files: z.object({
    main: z.object({ path, width: size, height: size }),
    thumb: z.object({ path }),
  }),
  hidden: z.boolean(),
  pinned: z.int().min(0).optional(),
  group: z.string().min(1).optional(),
  cover: z.boolean().optional(),
});
type ShownPhoto = z.infer<typeof albumDocument>;

// An incomplete photo is left out, not an error for the whole page. One line per photo and process.
const reported = new Set<string>();
function reportInvalid(id: unknown) {
  const label = String(id);
  if (reported.has(label) || reported.size >= 1_000) return;
  reported.add(label);
  console.error(`[db] photo ${label} is incomplete and not shown`);
}

/** The photo as the site may show it, or null when it is hidden or incomplete. */
function toShown(document: Document): ShownPhoto | null {
  if (document.hidden === true) return null;
  const parsed = albumDocument.safeParse(document);
  if (parsed.success) return parsed.data;
  reportInvalid(document._id);
  return null;
}

const toPublic = ({ _id, capturedAt, files: { main } }: ShownPhoto): AlbumPhoto => ({
  id: _id,
  main: `/media/${_id}`,
  thumb: `/media/${_id}/thumb`,
  download: `/photos/download/${_id}`,
  width: main.width,
  height: main.height,
  capturedAt: capturedAt?.toISOString() ?? null,
});

/** Newest shot first, no capture time last, ties by id descending: the order of the queries. */
function byFeedOrder(a: ShownPhoto, b: ShownPhoto) {
  const x = a.capturedAt?.getTime() ?? -Infinity;
  const y = b.capturedAt?.getTime() ?? -Infinity;
  if (x !== y) return x < y ? 1 : -1;
  return a._id < b._id ? 1 : a._id > b._id ? -1 : 0;
}

const feedSort = { capturedAt: -1, _id: -1 } as const;

const findFeed = (filter: Filter<{ _id: string; capturedAt?: Date }>, limit: number) =>
  collection("photos")
    .find(filter, { projection: albumFields })
    .sort(feedSort)
    .limit(limit)
    .toArray();

/** The next photos of the feed, hidden and pinned ones included. Fewer than `limit` at its end. */
async function readFeed(after: Position | null, limit: number): Promise<Document[]> {
  // A photo without a capture time sorts as null: after every date.
  if (!after) return findFeed({}, limit);
  const { capturedAt, id } = after;
  if (!capturedAt) return findFeed({ capturedAt: { $exists: false }, _id: { $lt: id } }, limit);
  // One range of the index per query. A single $or over both sides of the boundary may walk the
  // index from its start again for every page.
  const dated = await findFeed(
    {
      capturedAt: { $lte: capturedAt },
      $or: [{ capturedAt: { $lt: capturedAt } }, { _id: { $lt: id } }],
    },
    limit,
  );
  if (dated.length === limit) return dated;
  const undated = await findFeed({ capturedAt: { $exists: false } }, limit - dated.length);
  return [...dated, ...undated];
}

/** The shown photos of each group, in feed order. */
type Groups = Map<string, ShownPhoto[]>;

async function loadGroups(photos: ShownPhoto[], groups: Groups) {
  const ids = [
    ...new Set(photos.flatMap(({ group }) => (group && !groups.has(group) ? [group] : []))),
  ];
  if (!ids.length) return;
  const documents = await collection("photos")
    .find({ group: { $in: ids } }, { projection: albumFields })
    .toArray();
  for (const id of ids) groups.set(id, []);
  for (const document of documents) {
    const photo = toShown(document);
    if (photo?.group) groups.get(photo.group)?.push(photo);
  }
  for (const id of ids) groups.get(id)!.sort(byFeedOrder);
}

/**
 * The tile of a photo's group: its cover (else its newest shot), then the other photos. `place`
 * ranks the photos of the group in a list, and the tile goes at the lowest: null for the others.
 */
function toTile(
  photo: ShownPhoto,
  groups: Groups,
  place: (member: ShownPhoto, head: ShownPhoto) => number,
): AlbumTile | null {
  const members = (photo.group && groups.get(photo.group)) || [];
  const self = members.find(({ _id }) => _id === photo._id);
  // The group was read after the photo, and may have changed in between.
  if (members.length < 2 || !self) return toPublic(photo);
  const head = members.find(({ cover }) => cover) ?? members[0];
  const own = place(self, head);
  if (members.some((member) => place(member, head) < own)) return null;
  return {
    ...toPublic(head),
    group: members.filter((member) => member !== head).map(toPublic),
  };
}

const isPinned = ({ pinned }: { pinned?: unknown }) => typeof pinned === "number";

async function loadPinned(groups: Groups): Promise<AlbumTile[]> {
  const documents = await collection("photos")
    .find({ pinned: { $gte: 0 } }, { projection: albumFields })
    .sort({ pinned: 1 })
    .limit(MAX_PINNED)
    .toArray();
  const photos = documents.map(toShown).filter((photo) => photo !== null);
  await loadGroups(photos, groups);
  return photos
    .map((photo) => toTile(photo, groups, ({ pinned }) => pinned ?? Infinity))
    .filter((tile) => tile !== null);
}

/** The tiles of the pinned photos alone, in their order. */
export const loadPinnedTiles = (): Promise<AlbumTile[]> =>
  guarded("pinned photos", () => loadPinned(new Map()));

/**
 * One page of tiles. Pinned photos open the first page in their order and the feed leaves them
 * out. A group is one tile, where its cover (else its newest shot) would be, or at its first
 * pinned photo: so every page decides alone what to skip, whatever the pages before it showed.
 */
export const loadPage = (after: Position | null, pageSize = PAGE_SIZE): Promise<PageOfTiles> =>
  guarded("album page", async () => {
    const groups: Groups = new Map();
    const pinned = after ? [] : await loadPinned(groups);
    const wanted = pageSize - pinned.length;
    const found: { tile: AlbumTile; at: Position }[] = [];
    let position = after;
    for (;;) {
      // One more than a page, to know whether another follows.
      const documents = await readFeed(position, pageSize + 1);
      const candidates = documents
        .filter((document) => !isPinned(document))
        .map(toShown)
        .filter((photo) => photo !== null);
      await loadGroups(candidates, groups);
      for (const photo of candidates) {
        const tile = toTile(photo, groups, (member, head) =>
          isPinned(member) ? -1 : member === head ? 0 : 1,
        );
        if (tile) found.push({ tile, at: positionOf(photo) });
      }
      if (found.length > wanted || documents.length <= pageSize) break;
      position = positionOf(documents[documents.length - 1]);
    }
    const page = found.slice(0, wanted);
    return {
      tiles: [...pinned, ...page.map(({ tile }) => tile)],
      end: found.length > wanted ? (page.at(-1)?.at ?? null) : null,
    };
  });

const positionOf = ({ _id, capturedAt }: Document): Position => ({
  id: _id,
  capturedAt: capturedAt instanceof Date ? capturedAt : null,
});

const findShown = async (id: string) => {
  const document = await collection("photos").findOne({ _id: id }, { projection: albumFields });
  return document && toShown(document);
};

/** The tile holding the photo, which may show another photo of its group. */
export const loadTile = (id: string): Promise<AlbumTile | null> =>
  guarded("photo", async () => {
    const photo = await findShown(id);
    if (!photo) return null;
    const groups: Groups = new Map();
    await loadGroups([photo], groups);
    return toTile(photo, groups, () => 0);
  });

export const isShown = (id: string): Promise<boolean> =>
  guarded("photo check", async () => (await findShown(id)) !== null);

/** Shown photos, and tiles: each group counted once. */
export const countAlbum = (): Promise<{ photos: number; tiles: number }> =>
  guarded("album count", async () => {
    // Reads every photo: no index has `hidden`. Every photo has an `uploadedAt`, so this range is
    // the whole album, through an index.
    const rows = await collection("photos")
      .aggregate<{ _id: string | null; count: number }>([
        { $match: { uploadedAt: { $gte: new Date(0) }, hidden: false } },
        { $group: { _id: "$group", count: { $sum: 1 } } },
      ])
      .toArray();
    // The row without a group holds the single photos.
    return {
      photos: rows.reduce((sum, { count }) => sum + count, 0),
      tiles: rows.reduce((sum, { _id, count }) => sum + (_id === null ? count : 1), 0),
    };
  });

const fileDocument = z.object({
  path,
  type: z.enum(["image/webp", "image/jpeg"]),
  size,
});
export type MediaFile = z.infer<typeof fileDocument>;

/** The file of a copy, or null when the photo is unknown, hidden or has no such file. */
export const findMediaFile = (id: string, variant: MediaVariant): Promise<MediaFile | null> =>
  guarded("photo file", async () => {
    const document: Document | null = await collection("photos").findOne(
      { _id: id },
      {
        projection: {
          hidden: 1,
          [`files.${variant}.path`]: 1,
          [`files.${variant}.type`]: 1,
          [`files.${variant}.size`]: 1,
        },
      },
    );
    // Shown only when it says so: a document without the field is not one of ours.
    if (!document || document.hidden === true) return null;
    const file = fileDocument.safeParse(document.files?.[variant]);
    // The bucket also holds the originals.
    if (document.hidden === false && file.success && isCopy(file.data.path, variant)) {
      return file.data;
    }
    reportInvalid(id);
    return null;
  });

const isCopy = (path: string, variant: MediaVariant) =>
  new RegExp(`^photos/${variant}/[\\w-]+\\.\\w+$`).test(path);
