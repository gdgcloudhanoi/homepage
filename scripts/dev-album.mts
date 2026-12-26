// Makes the album of a seeded local database visible: an image file for every photo, and the 20
// photos of lib/photos.ts with their real files, so that the links of the home page work.
// Run with `pnpm dev:album`, after `pnpm db:seed` in the backend. Safe to run again.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { MongoClient } from "mongodb";
import sharp from "sharp";

import { photos } from "../lib/photos.ts";

const LOCAL = /^(localhost|127(\.\d{1,3}){3}|::1)$/;
const root = path.resolve(import.meta.dirname, "..");
const folder = path.resolve(root, process.env.MEDIA_DIR || ".media");

type Variant = { path: string; type: string; size: number; width: number; height: number };
type Photo = {
  _id: string;
  files: { original: { path: string; type: string; size: number }; main: Variant; thumb: Variant };
  [field: string]: unknown;
};

/** Throws unless the address is a database of this machine that is made for development. */
function openDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, { retryWrites: false, ignoreUndefined: true });
  // As the driver reads the address, not as it looks.
  const { hosts, srvHost, proxyHost, dbName } = client.options;
  if (srvHost || proxyHost || !hosts.length || !hosts.every(({ host }) => host && LOCAL.test(host))) {
    throw new Error("Refused: this script writes made-up photos, so the database must be on localhost");
  }
  if (!/^gdgcloudhanoi_\w+$/.test(dbName)) {
    throw new Error("Refused: the database must be named gdgcloudhanoi_<something>");
  }
  return client;
}

/** A coloured picture with a big number: easy to tell apart in a grid. */
async function draw(label: number, { width, height, type, path: file }: Variant) {
  const hue = (label * 137) % 360;
  const text = Math.round(Math.min(width, height) * 0.45);
  const picture = sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect width="100%" height="100%" fill="hsl(${hue} 55% 42%)"/>
      <circle cx="${width / 2}" cy="${height * 0.45}" r="${text}" fill="hsl(${hue} 55% 56%)"/>
      <text x="50%" y="45%" fill="#fff" font-family="Helvetica, Arial, sans-serif" font-weight="700"
        font-size="${text}" text-anchor="middle" dominant-baseline="central">${label}</text>
    </svg>`),
    { limitInputPixels: false },
  );
  return save(file, await (type === "image/jpeg" ? picture.jpeg() : picture.webp({ effort: 0 })).toBuffer());
}

async function save(file: string, bytes: Buffer) {
  const target = path.join(folder, file);
  if (!target.startsWith(folder + path.sep)) throw new Error(`Refused: ${file} is outside the folder`);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return bytes.length;
}

const client = openDatabase();
try {
  await client.connect();
  // A tunnel makes a remote server look local; the members it reports give it away.
  const { hosts = [] } = (await client.db().command({ hello: 1 })) as { hosts?: string[] };
  if (!hosts.every((host) => LOCAL.test(host.replace(/:\d+$/, "")))) {
    throw new Error("Refused: the server belongs to a replica set on another machine");
  }
  const collection = client.db().collection<Photo>("photos");

  const real = new Set(photos.map(({ id }) => id));
  const seeded = (await collection.find().sort({ uploadedAt: 1, _id: 1 }).toArray()).filter(
    ({ _id }) => !real.has(_id),
  );
  if (!seeded.length) throw new Error("The database has no photos: run pnpm db:seed in the backend");
  // The number is the one of the seed: photo 11 is the cover of the group of photos 10 to 13.
  for (const [label, { _id, files }] of seeded.entries()) {
    const [main, thumb] = await Promise.all([draw(label, files.main), draw(label, files.thumb)]);
    await collection.updateOne(
      { _id },
      {
        $set: { "files.main.size": main, "files.thumb.size": thumb },
        // No more than 20 photos can be pinned, and the real ones take every place.
        $unset: { pinned: "" },
      },
    );
  }

  for (const [pinned, { id, src, width, height, capturedAt }] of photos.entries()) {
    const file = await readFile(path.join(root, "public", src));
    const small = await sharp(file)
      .resize({ width: 640, height: 640, fit: "outside" })
      .webp()
      .toBuffer({ resolveWithObject: true });
    const uploadedAt = new Date(parseInt(id.replaceAll("-", "").slice(0, 12), 16));
    const copy = (name: string, size: number, w: number, h: number): Variant => ({
      path: `photos/${name}/${id}.webp`,
      type: "image/webp",
      size,
      width: w,
      height: h,
    });
    const main = copy("main", await save(`photos/main/${id}.webp`, file), width, height);
    const thumb = copy(
      "thumb",
      await save(`photos/thumb/${id}.webp`, small.data),
      small.info.width,
      small.info.height,
    );
    const name = `devfest-${pinned + 1}.jpg`;
    await collection.replaceOne(
      { _id: id },
      {
        name,
        nameSearch: name,
        hash: createHash("sha256").update(file).digest("hex"),
        width,
        height,
        capturedAt: new Date(capturedAt),
        uploadedAt,
        modifiedAt: uploadedAt,
        uploadedBy: { email: "dev-album@example.com" },
        metadata: {},
        files: {
          // There is no original here, and the site never asks for it.
          original: { path: `photos/original/${id}.jpg`, type: "image/jpeg", size: file.length },
          main,
          thumb,
        },
        faceCount: 0,
        tags: [],
        hidden: false,
        pinned,
      },
      { upsert: true },
    );
  }
  // The backend's sign that pins have changed (section 4 of its docs/DATA.md).
  await client
    .db()
    .collection<{ _id: string; revision: number; updatedAt: Date }>("settings")
    .updateOne(
      { _id: "photos" },
      { $inc: { revision: 1 }, $set: { updatedAt: new Date() } },
      { upsert: true },
    );
  console.log(`${seeded.length} made-up and ${photos.length} real photos, files in ${folder}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Failed");
  process.exitCode = 1;
} finally {
  await client.close();
}
