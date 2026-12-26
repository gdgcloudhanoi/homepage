import { z } from "zod";

/** `MONGODB_URI=` left empty in a .env file counts as not set. */
const databaseUri = () => process.env.MONGODB_URI?.trim() || undefined;

/** Without a database the site shows the 20 photos of lib/photos.ts. */
export const isDatabaseConfigured = () => databaseUri() !== undefined;

const uriSchema = z
  .string()
  .refine(
    (uri) => /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri),
    "must be mongodb://host/database: Firestore binds a connection to one database",
  )
  .refine(
    (uri) => new URLSearchParams(uri.split("?")[1]).get("retryWrites") === "false",
    "must contain retryWrites=false: Firestore has no retryable writes",
  );

/** Throws with the reason, never with the value: it can hold a password. */
export function requireDatabaseUri(): string {
  const parsed = uriSchema.safeParse(databaseUri());
  if (parsed.success) return parsed.data;
  throw new Error(`MONGODB_URI ${parsed.error.issues.map(({ message }) => message).join("; ")}`);
}
