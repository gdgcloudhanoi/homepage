import { noteFailure } from "./client";

/** The database could not answer. The message is safe to log, and there is no `cause`. */
export class DatabaseError extends Error {
  override name = "DatabaseError";
}

// The driver repeats a connection string it cannot read, and the server the values that a unique
// index refused.
const redact = (text: string) =>
  text
    .replace(/mongodb(\+srv)?:\/\/\S+/gi, "[MONGODB_URI]")
    .replace(/dup key:[^]*/i, "dup key")
    .replace(/[^\s"'<>]+@[^\s"'<>]+/g, "[email]");

/**
 * Runs one operation on the database. It does not log a failure: Next logs whatever leaves a
 * cached function, and proxy.ts, which has none, calls logDatabaseError.
 */
export async function guarded<T>(operation: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    noteFailure(error);
    const { name, message, code } = error as { name?: string; message?: string; code?: unknown };
    const reason = [name, code, redact(message ?? "")].filter(Boolean).join(" ");
    throw new DatabaseError(`${operation} failed: ${reason}`);
  }
}

export const logDatabaseError = (error: unknown) =>
  console.error(`[db] ${error instanceof Error ? error.message : "failed"}`);
