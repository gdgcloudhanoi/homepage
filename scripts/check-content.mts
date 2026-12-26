// Checks the static content against the files it points to. Run with `pnpm check:content`.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";

import { bwaiCloud2025 } from "../content/bwai-cloud-2025.ts";
import { devfestCloud2024 } from "../content/devfest-cloud-2024.ts";
import { devfestCloud2026 } from "../content/devfest-cloud-2026.ts";
import { registrationEvents } from "../content/registration.ts";
import * as siteContent from "../content/site.ts";
import { type PostMeta, postMetaSchema } from "../lib/blog-schema.ts";
import { postSlugs } from "../lib/blog-slugs.ts";
import { photos } from "../lib/photos.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file));

// Width and height from the WebP header (lossy, lossless and extended files).
function webpInfo(file: Buffer) {
  assert.equal(file.toString("latin1", 8, 12), "WEBP");
  const chunk = file.toString("latin1", 12, 16);
  if (chunk === "VP8X") {
    return { width: file.readUIntLE(24, 3) + 1, height: file.readUIntLE(27, 3) + 1, flags: file[20] };
  }
  if (chunk === "VP8L") {
    const bits = file.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, flags: 0 };
  }
  return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff, flags: 0 };
}

// Photos: 20 entries and 20 files, one to one, with the declared size and no EXIF or XMP.
assert.equal(photos.length, 20);
assert.equal(new Set(photos.map((photo) => photo.id)).size, 20);
assert.deepEqual(
  readdirSync(path.join(root, "public/photos")).filter((name) => !name.startsWith(".")).sort(),
  photos.map((photo) => `${photo.id}.webp`).sort(),
);
for (const photo of photos) {
  assert.equal(photo.src, `/photos/${photo.id}.webp`);
  const { width, height, flags } = webpInfo(read(`public${photo.src}`));
  assert.deepEqual([width, height], [photo.width, photo.height], photo.id);
  assert.equal(flags & 0b1100, 0, `${photo.id} carries EXIF or XMP`);
  assert.ok(!Number.isNaN(Date.parse(photo.capturedAt)), photo.id);
  assert.ok(photo.alt.vi && photo.alt.en, photo.id);
}

// Messages: the same keys in both languages.
function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, `${prefix}.${key}`));
}
const [vi, en] = ["vi", "en"].map((locale) => keys(JSON.parse(read(`messages/${locale}.json`).toString())).sort());
assert.deepEqual(vi, en, "messages/vi.json and messages/en.json have different keys");

// Every local file named by a content module exists.
function files(value: unknown): string[] {
  if (typeof value === "string") return /^\/.+\.(png|jpe?g|webp|svg)$/.test(value) ? [value] : [];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(files);
}
const referenced = files([
  siteContent,
  bwaiCloud2025,
  devfestCloud2024,
  devfestCloud2026,
  registrationEvents,
]);
for (const file of referenced) {
  // /opengraph-image.jpg is served from app/, the rest from public/.
  const onDisk = file === siteContent.site.ogImage ? `app${file}` : `public${file}`;
  assert.ok(existsSync(path.join(root, onDisk)), `missing ${onDisk}`);
}

// Events people register for: an id the database and the tickets take, a page, and a real window.
assert.equal(new Set(registrationEvents.map(({ id }) => id)).size, registrationEvents.length);
for (const { id, window, mail } of registrationEvents) {
  assert.match(id, /^(?=.{1,64}$)[a-z0-9]+(-[a-z0-9]+)*$/);
  // proxy.ts sends visitors to the second one while people can register.
  for (const page of ["page.tsx", "live/page.tsx"]) {
    const file = `app/(event)/events/${id}/${page}`;
    assert.ok(existsSync(path.join(root, file)), `missing ${file}`);
  }
  for (const { src } of [mail.header, mail.footer]) assert.match(src, /^https:\/\//, id);
  if (!window) continue;
  for (const instant of [window.opensAt, window.closesAt]) {
    assert.match(instant, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/, id);
    assert.ok(!Number.isNaN(Date.parse(instant)), `${id}: ${instant} is not a date`);
  }
  assert.ok(Date.parse(window.opensAt) < Date.parse(window.closesAt), `${id} closes before it opens`);
}

// Posts compile, their metadata is valid and translations point at each other.
const metas = new Map<string, PostMeta>();
for (const name of readdirSync(path.join(root, "posts"))) {
  const post = await evaluate(read(`posts/${name}`).toString(), runtime);
  metas.set(path.basename(name, ".mdx"), postMetaSchema.parse(post.metadata));
}
// proxy.ts answers 404 for any post URL that is not in this list.
assert.deepEqual([...postSlugs].sort(), [...metas.keys()].sort(), "lib/blog-slugs.ts and posts/ differ");
for (const [slug, meta] of metas) {
  if (!meta.translation) continue;
  const other = metas.get(meta.translation);
  assert.equal(other?.translation, slug, `${slug}: translation does not point back`);
  assert.notEqual(other?.lang, meta.lang, `${slug}: translation has the same language`);
}

console.log(`ok: ${photos.length} photos, ${vi.length} message keys, ${referenced.length} files, ${metas.size} posts`);
