import "server-only";

import { z } from "zod";

import { collection } from "./client";
import { guarded } from "./errors";

const linkDocument = z.object({
  url: z.string().min(1),
  code: z.union([z.literal(307), z.literal(308)]),
  expiresAt: z.date().optional(),
});
export type ShortLink = z.infer<typeof linkDocument>;

/** The link as stored: the caller checks `expiresAt` and the target. */
export const findLink = (key: string): Promise<ShortLink | null> =>
  guarded("short link", async () => {
    const document = await collection("links").findOne(
      { _id: key },
      { projection: { _id: 0, url: 1, code: 1, expiresAt: 1 } },
    );
    if (!document) return null;
    const parsed = linkDocument.safeParse(document);
    if (parsed.success) return parsed.data;
    console.error(`[db] short link ${JSON.stringify(key)} is invalid`);
    return null;
  });

export const countClick = (key: string): Promise<void> =>
  guarded("click count", async () => {
    await collection("links").updateOne({ _id: key }, { $inc: { clicks: 1 } });
  });
