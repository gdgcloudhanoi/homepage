import "server-only";

import { collection } from "./client";
import type { EmailDocument } from "./collections";
import { guarded } from "./errors";

/** Adds a mail that was sent to the log the CMS shows, from where it can be sent again. */
export const logEmail = (email: EmailDocument): Promise<void> =>
  guarded("email log", async () => {
    await collection("emails").insertOne(email);
  });
