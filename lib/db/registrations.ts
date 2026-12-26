import "server-only";

import type { ClientSession } from "mongodb";

import { before } from "../deadline";
import { collection } from "./client";
import type { RegistrationDocument } from "./collections";
import { guarded } from "./errors";
import { duplicateKey, runInTransaction } from "./transaction";

/** Undoes the transaction: the event is not there, or not any more. */
class NoEvent extends Error {}

// Everyone writes the same event document, so transactions side by side only undo each other: with
// 60 at once and a database 30 ms away, three were done in six seconds. In this process they take
// turns, and only those of other instances still conflict.
let last: Promise<unknown> = Promise.resolve();
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const turn = last.then(work);
  last = turn.catch(() => {});
  return turn;
}

/**
 * Stores a registration and counts it, both or neither. The event document is what everyone who
 * registers for the event writes, and also whoever deletes it: section 4 of the backend's
 * docs/DATA.md. The unique index on event and email refuses a second registration.
 */
export const addRegistration = (
  registration: RegistrationDocument,
  deadline: number,
): Promise<"added" | "duplicate" | "no_event"> =>
  guarded("registration", async () => {
    const event = { _id: registration.eventId };
    let runs = 0;
    try {
      const store = async (session: ClientSession) => {
        runs++;
        if (!(await collection("events").findOne(event, { session, projection: { _id: 1 } }))) {
          throw new NoEvent();
        }
        await collection("registrations").insertOne(registration, { session });
        const { matchedCount } = await collection("events").updateOne(
          event,
          { $inc: { registrationCount: 1 } },
          { session },
        );
        if (matchedCount !== 1) throw new NoEvent();
      };
      // Whoever is still waiting at the deadline is refused, and the transaction never starts.
      await before(deadline, inTurn(() => runInTransaction(deadline, store)));
      return "added";
    } catch (error) {
      if (error instanceof NoEvent) return "no_event";
      const duplicate = duplicateKey(error);
      if (duplicate === "other") return "duplicate";
      // An earlier run was stored, with the count, and its answer got lost.
      if (duplicate === "_id" && runs > 1) return "added";
      throw error;
    }
  });
