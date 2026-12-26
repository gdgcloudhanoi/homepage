import "server-only";

import { stat } from "node:fs/promises";

import { cacheLife, cacheTag } from "next/cache";

import { isDatabaseConfigured } from "../db/config";
import { findMediaFile, type MediaFile, type MediaVariant } from "../db/photos";
import { isPhotoId } from "../photo-id";
import { photos } from "../photos";
import { albumStorage, staticFolder, staticStorage } from "./config";
import { mediaResponse, notFound, unavailable } from "./response";

/** GET and HEAD of one copy of a photo. Never the original, and never a hidden photo. */
export async function serveMedia(
  request: Request,
  id: string,
  variant: MediaVariant,
  attachment = false,
): Promise<Response> {
  if (!isPhotoId(id)) return notFound();
  const name = attachment ? `gdg-cloud-hanoi-${id.slice(-12)}` : undefined;

  if (!isDatabaseConfigured()) {
    // Without a database both copies are the file in public/.
    if (!photos.some((photo) => photo.id === id)) return notFound();
    const path = `${id}.webp`;
    const { size } = await stat(`${staticFolder()}/${path}`);
    const file: MediaFile = { path, type: "image/webp", size };
    return mediaResponse(request, `${id}-${variant}`, file, staticStorage, name);
  }

  let file;
  try {
    file = await cachedFile(id, variant);
  } catch {
    // Next has logged it.
    return unavailable(503);
  }
  return file ? mediaResponse(request, `${id}-${variant}`, file, albumStorage, name) : notFound();
}

// Also bounds how long a hidden photo is still served here. See albumLife in lib/album.ts.
async function cachedFile(id: string, variant: MediaVariant) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 240 });
  cacheTag("album");
  return findMediaFile(id, variant);
}
