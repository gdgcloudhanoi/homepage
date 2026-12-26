import "server-only";

import { createHash } from "node:crypto";

import { collection } from "./client";
import { guarded } from "./errors";
import { duplicateKey, isConflict } from "./transaction";

export type RateLimit = {
  /** Never starting with "auth.": those belong to the backend. */
  scope: string;
  max: number;
  /** In milliseconds, from the first attempt. */
  window: number;
};

const TRIES = 4;

/**
 * Counts an attempt, and tells whether it is within the limit. `key` is what is counted by, an
 * address or an email, and only its hash is stored.
 */
export const countAttempt = ({ scope, max, window }: RateLimit, key: string): Promise<boolean> =>
  guarded("rate limit", async () => {
    const _id = createHash("sha256").update(`${scope}:${key}`).digest("hex");
    const limits = collection("rate_limits");
    for (let tries = 1; ; tries++) {
      const now = Date.now();
      try {
        // An expired count can stay for a day before the database deletes it.
        const counted = await limits.findOneAndUpdate(
          { _id, expiresAt: { $gt: new Date(now) } },
          { $inc: { count: 1 } },
          { returnDocument: "after", projection: { _id: 0, count: 1 } },
        );
        if (counted) return counted.count <= max;
        // Only over an expired count: of several first attempts at once, one starts the count, and
        // the others are refused as a duplicate and add to it.
        await limits.updateOne(
          { _id, expiresAt: { $lte: new Date(now) } },
          { $set: { scope, count: 1, expiresAt: new Date(now + window) } },
          { upsert: true },
        );
        return max >= 1;
      } catch (error) {
        // Refused because of another attempt at the same moment, so this one was not counted.
        if (tries >= TRIES || !(duplicateKey(error) || isConflict(error))) throw error;
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 30 * tries));
      }
    }
  });
