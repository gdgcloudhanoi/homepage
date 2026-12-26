import { createHash } from "node:crypto";

export type PhotoOptions = {
  capturedAt?: Date;
  hidden?: boolean;
  pinned?: number;
  group?: string;
  cover?: true;
};

/** Ids that sort by `n`, as UUID v7 ids sort by upload time. */
export const photoId = (n: number) =>
  `01a00000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`;
export const groupId = (n: number) =>
  `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

/** Marks every value that must never leave the database. */
export const SECRET = "secret";

/** A complete document as the backend writes it: contract.test.ts checks it with its schema. */
export function photo(n: number, { capturedAt, ...options }: PhotoOptions = {}) {
  const _id = photoId(n);
  const uploadedAt = new Date(Date.UTC(2026, 10, 2) + n * 1000);
  return {
    _id,
    name: `${SECRET} ${n}.jpg`,
    nameSearch: `${SECRET} ${n}.jpg`,
    hash: createHash("sha256").update(_id).digest("hex"),
    width: 7680,
    height: 5120,
    ...(capturedAt && { capturedAt }),
    uploadedAt,
    modifiedAt: uploadedAt,
    uploadedBy: { email: `${SECRET}@example.com` },
    camera: `${SECRET} camera`,
    metadata: { exif: { Artist: SECRET }, gps: { GPSLatitude: [21, 1, 0] } },
    files: {
      original: { path: `photos/original/${_id}.jpg`, type: "image/jpeg", size: 12_000_000 },
      main: {
        path: `photos/main/${_id}.webp`,
        type: "image/webp",
        size: 900_000 + n,
        width: 3840,
        height: 2560,
        url: `https://storage.example.com/main?token=${SECRET}`,
      },
      thumb: {
        path: `photos/thumb/${_id}.webp`,
        type: "image/webp",
        size: 60_000 + n,
        width: 960,
        height: 640,
        url: `https://storage.example.com/thumb?token=${SECRET}`,
      },
    },
    faceCount: 3,
    detector: "scrfd-10g",
    tags: [SECRET],
    hidden: false,
    ...options,
  };
}
export type PhotoDocument = ReturnType<typeof photo>;

const at = (minute: number) => new Date(Date.UTC(2026, 9, 31, 6, minute));

/**
 * 150 photos made to go wrong. With the photo number as n, and later numbers sorting first among
 * equal times:
 *
 * - 0 to 59: one minute apart.
 * - 60 to 119: all at the same time, more than a page, so pages end inside it.
 * - 120 to 149: no capture time.
 * - Every 10th photo is hidden.
 */
export function nastyAlbum(): PhotoDocument[] {
  const options = new Map<number, PhotoOptions>();
  const set = (n: number, value: PhotoOptions) => options.set(n, value);
  // Pages apart: the cover is undated, the others are on the first and second page.
  set(141, { group: groupId(1), cover: true });
  set(58, { group: groupId(1) });
  set(101, { group: groupId(1) });
  // The cover is hidden, so the newest shot stands for the group.
  set(20, { group: groupId(2), cover: true });
  set(21, { group: groupId(2) });
  set(22, { group: groupId(2) });
  // Two pinned photos in one group: shown once, at the lower rank, as its cover.
  set(5, { group: groupId(3), pinned: 3 });
  set(6, { group: groupId(3), pinned: 1 });
  set(7, { group: groupId(3), cover: true });
  // The pinned photo of the group is hidden, so the group stays in the feed.
  set(30, { group: groupId(4), pinned: 4 });
  set(31, { group: groupId(4) });
  set(32, { group: groupId(4) });
  // Only one of the group is left to see: a single photo.
  set(40, { group: groupId(5) });
  set(41, { group: groupId(5) });
  // Undated and in one group, without a cover.
  set(125, { group: groupId(6) });
  set(126, { group: groupId(6) });
  set(3, { pinned: 0 });
  set(131, { pinned: 2 });
  return Array.from({ length: 150 }, (_, n) =>
    photo(n, {
      hidden: n % 10 === 0,
      ...(n < 120 && { capturedAt: n < 60 ? at(n) : at(60) }),
      ...options.get(n),
    }),
  );
}

export const links = [
  { _id: "bevy", url: "https://example.com/gdg?a=1#x", name: SECRET, code: 307, clicks: 0 },
  { _id: "Bevy", url: "https://example.com/upper", code: 308, clicks: 5 },
  { _id: "album", url: "/photos?from=s", code: 308, clicks: 0 },
  { _id: "ảnh đẹp/2026", url: "/photos", code: 307, clicks: 0 },
  { _id: "expired", url: "/photos", code: 307, expiresAt: new Date("2025-01-01"), clicks: 0 },
  { _id: "later", url: "/photos", code: 308, expiresAt: new Date("2099-01-01"), clicks: 0 },
  { _id: "elsewhere", url: "//evil.example", code: 307, clicks: 0 },
  { _id: "script", url: "javascript:alert(1)", code: 307, clicks: 0 },
];

export const OPEN_EVENT = "test-open-2099";

export const event = (_id: string) => ({
  _id,
  name: "Sự kiện thử",
  registrationCount: 0,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
});

/** A form as a browser sends it. `null` leaves a field out. */
export function registrationForm(
  change: Record<string, string | string[] | null> = {},
  eventId = OPEN_EVENT,
): FormData {
  const form = new FormData();
  const fields: Record<string, string | string[] | null> = {
    eventId,
    name: "Người Bí Mật",
    email: "Private.Person@Example.com ",
    phone: "0912 345 678",
    birthYear: "2001",
    company: "Công ty Kín",
    title: "",
    linkedin: "linkedin.com/in/private-person",
    gender: "unspecified",
    role: "student",
    level: "new",
    topics: ["agents", "rag"],
    laptop: "on",
    question: "Dòng một\r\nDòng <b>hai</b>",
    terms: "on",
    website: "",
    ...change,
  };
  for (const [name, value] of Object.entries(fields)) {
    if (value === null) continue;
    for (const one of [value].flat()) form.append(name, one);
  }
  return form;
}
