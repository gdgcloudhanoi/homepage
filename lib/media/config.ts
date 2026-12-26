import path from "node:path";
import { z } from "zod";

import { metadataToken } from "./google-token";
import { BucketStorage, FolderStorage, type MediaStorage } from "./storage";

// Shared by all requests, which then share the token.
const accessToken = metadataToken();

const text = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const schema = z
  .object({
    STORAGE_BUCKET: text.refine(
      (value) => !value || /^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/.test(value),
      "must be the name of a bucket, without gs://",
    ),
    MEDIA_DIR: text,
    MEDIA_DIR_IN_PRODUCTION: text,
    NODE_ENV: z.string().optional(),
  })
  .refine(({ STORAGE_BUCKET, MEDIA_DIR }) => !STORAGE_BUCKET !== !MEDIA_DIR, {
    path: ["STORAGE_BUCKET"],
    message: "or MEDIA_DIR must be set when MONGODB_URI is, and not both",
  })
  .refine(
    (env) =>
      !env.MEDIA_DIR || env.NODE_ENV !== "production" || env.MEDIA_DIR_IN_PRODUCTION === "true",
    {
      path: ["MEDIA_DIR"],
      message: "is for development; set MEDIA_DIR_IN_PRODUCTION=true to use it with pnpm start",
    },
  );

/** Where the photo files of the album are, from the environment. Throws when that is wrong. */
export function albumStorage(env: Record<string, string | undefined> = process.env): MediaStorage {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
    throw new Error(problems.join("; "));
  }
  const { STORAGE_BUCKET, MEDIA_DIR } = parsed.data;
  return STORAGE_BUCKET
    ? new BucketStorage(STORAGE_BUCKET, accessToken)
    : new FolderStorage(path.resolve(/* turbopackIgnore: true */ MEDIA_DIR!));
}

/** The files of the 20 photos of lib/photos.ts. */
export const staticFolder = () => path.join(process.cwd(), "public/photos");
export const staticStorage = () => new FolderStorage(staticFolder());
