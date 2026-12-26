import "server-only";

import { type ClientSession, MongoError, MongoServerError } from "mongodb";

import { before, DeadlineError } from "../deadline";
import { startSession } from "./client";

/** Firestore's "Aborted": too much contention, or a conflict with another transaction. */
const WRITE_CONFLICT = 112;
const DUPLICATE_KEY = 11_000;
const MAX_RUNS = 40;
const LONGEST_PAUSE = 250;

/**
 * Runs `work` in a snapshot transaction and returns its result, or fails at `deadline`.
 *
 * `work` may run many times: after a conflict, and also after a commit whose result is not known,
 * so an earlier run may already be stored. It must only touch the database, through the session it
 * gets, and insert documents under the same `_id` every time: a duplicate `_id` in a later run
 * then says that an earlier one was stored.
 *
 * As runInTransaction of the backend, plus three things that matter when a visitor is waiting:
 *
 * - The driver starts again at once and for up to two minutes. Here runs are counted, and pause
 *   first, longer each time, so that many people registering at once let each other through.
 * - The driver repeats a commit for as long. Ending the session at the deadline stops that too.
 * - A commit that ends without a known result is settled by one more run, instead of an error.
 */
export async function runInTransaction<T>(
  deadline: number,
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = startSession();
  let runs = 0;
  const run = async () => {
    if (Date.now() >= deadline || runs >= MAX_RUNS) throw new DeadlineError("too much contention");
    if (runs++) await pause(runs);
    return work(session);
  };
  const attempts = async () => {
    for (;;) {
      try {
        return await session.withTransaction(run, {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        });
      } catch (error) {
        if (!canRunAgain(error)) throw error;
      }
    }
  };
  try {
    return await before(deadline, attempts());
  } finally {
    // Not awaited: it aborts what is still open, on a server that may not answer.
    void session.endSession().catch(() => {});
  }
}

const pause = (runs: number) =>
  new Promise((resolve) =>
    setTimeout(resolve, Math.random() * Math.min(10 * 2 ** runs, LONGEST_PAUSE)),
  );

/** Errors after which the driver gives up, although nothing speaks against another run. */
const canRunAgain = (error: unknown) =>
  error instanceof MongoError &&
  // Firestore documents the code, but not the label that makes the driver try again.
  (error.code === WRITE_CONFLICT || error.hasErrorLabel("UnknownTransactionCommitResult"));

/** Which unique value was already there: the `_id`, or that of another unique index. */
export function duplicateKey(error: unknown): "_id" | "other" | null {
  if (!(error instanceof MongoServerError) || error.code !== DUPLICATE_KEY) return null;
  // Firestore documents the code only, so the message is the second source.
  const fields = error.keyPattern as Record<string, unknown> | undefined;
  const isId = fields ? "_id" in fields : /index: _id_|dup key: \{ _id:/.test(error.message);
  return isId ? "_id" : "other";
}

/** The command did nothing, because another one was writing the same document. */
export const isConflict = (error: unknown) =>
  error instanceof MongoServerError && error.code === WRITE_CONFLICT;
