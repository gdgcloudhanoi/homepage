import "server-only";

import type { RegistrationEvent } from "@/content/registration";

import { ConfigError } from "../config-error";
import { isDatabaseConfigured } from "../db/config";
import { logEmail } from "../db/emails";
import { DatabaseError } from "../db/errors";
import { countAttempt, type RateLimit } from "../db/rate-limits";
import { addRegistration } from "../db/registrations";
import { before, DeadlineError } from "../deadline";
import { MailError, type Message, sendMail } from "../mail";
import { ticketKeys } from "../tickets/keys";
import { issueTicket } from "../tickets/issue";
import { visitorAddress } from "../visitor-address";
import { registrationMail } from "./mail";
import {
  checkRegistration,
  eventField,
  honeypotField,
  readRegistration,
  type Registration,
  type RegistrationState,
  type RegistrationValues,
} from "./schema";
import { findRegistrationEvent, registrationStatus } from "./window";

const HOUR = 60 * 60_000;

/**
 * Only complete forms count. A lecture hall shares one address, and so do many phones of one mobile
 * network, so that limit is wide. It is there to stop programs, and no address gets a second mail
 * for the same event anyway.
 */
export const addressLimit: RateLimit = { scope: "registration.address", max: 300, window: HOUR };
export const emailLimit: RateLimit = { scope: "registration.email", max: 10, window: HOUR };

/** How long the visitor waits for the database, and then, after the mail, for its log. */
const DATABASE_TIME = 6_000;
const LOG_TIME = 1_500;

/**
 * Everything behind the Server Action. It never throws, and logs no personal data.
 * `forwardedFor` is the header of the request.
 */
export async function registerVisitor(
  form: FormData,
  forwardedFor: string | null,
): Promise<RegistrationState> {
  const event = findRegistrationEvent(form.get(eventField));
  if (!event || registrationStatus(event) !== "open") return { status: "closed" };

  const values = readRegistration(form);
  try {
    const { data, errors } = checkRegistration(values);
    if (errors) return { status: "invalid", errors, values };
    if (form.get(honeypotField)) {
      // The answer of a registration that worked, so that the program does not try another way.
      console.warn(`[registration] ${event.id}: refused a form with the hidden field filled in`);
      return { status: "registered", ...shown(data), mail: "sent" };
    }
    return await register(event, data, values, forwardedFor);
  } catch (error) {
    console.error(`[registration] ${event.id}: ${reason(error)}`);
    return { status: "unavailable", values };
  }
}

const shown = ({ name, email, role }: Registration) => ({ name, email, role });

async function register(
  event: RegistrationEvent,
  data: Registration,
  values: RegistrationValues,
  forwardedFor: string | null,
): Promise<RegistrationState> {
  // First, because a registration without a ticket would be of no use.
  ticketKeys();
  if (!isDatabaseConfigured()) throw new ConfigError("MONGODB_URI is not set");

  const deadline = Date.now() + DATABASE_TIME;
  // When an attempt cannot be counted it is refused: the registration needs the same database, so
  // going on would help nobody but a program that found a way to break the count. One after the
  // other: whoever has used up an address must not use up the emails of others with it.
  const allowed = async () =>
    (await countAttempt(addressLimit, visitorAddress(forwardedFor))) &&
    (await countAttempt(emailLimit, data.email));
  if (!(await before(deadline, allowed()))) return { status: "too_many", values };

  const registrationId = crypto.randomUUID();
  const result = await addRegistration(toDocument(registrationId, event.id, data), deadline);
  if (result === "duplicate") return { status: "duplicate", values };
  if (result === "no_event") throw new ConfigError("the event is not in the database");

  const ticket = await issueTicket(event.id, registrationId);
  // From here on the visitor is registered, whatever happens to the mail.
  const sent = await deliver(event.id, registrationMail(event, data, ticket));
  const registered = { status: "registered", ...shown(data) } as const;
  // Nobody has shown that the address is theirs, so the ticket goes to the mailbox and not to the
  // page. Without a mail, the page is the only place left.
  return sent ? { ...registered, mail: "sent" } : { ...registered, mail: "failed", ticket };
}

const toDocument = (_id: string, eventId: string, data: Registration) => ({
  _id,
  eventId,
  email: data.email,
  name: data.name,
  phone: data.phone || undefined,
  birthYear: data.birthYear,
  company: data.company || undefined,
  title: data.title || undefined,
  linkedin: data.linkedin || undefined,
  gender: data.gender,
  role: data.role,
  level: data.level,
  topics: data.topics,
  laptop: data.laptop,
  question: data.question || undefined,
  terms: data.terms,
  updates: data.updates,
  createdAt: new Date(),
});

/** Whether the mail was accepted. Never throws. */
async function deliver(eventId: string, message: Message): Promise<boolean> {
  let sent;
  try {
    sent = await sendMail(message);
  } catch (error) {
    console.error(`[mail] ${eventId}: ${reason(error)}`);
    return false;
  }
  try {
    const log = logEmail({
      _id: crypto.randomUUID(),
      kind: "registration",
      eventId,
      ...message,
      ...sent,
      sentAt: new Date(),
    });
    await before(Date.now() + LOG_TIME, log);
  } catch (error) {
    console.error(`[mail] ${eventId}: sent, but not in the log: ${reason(error)}`);
  }
  return true;
}

/** Messages of our own errors hold no personal data. Of any other error, only its name is told. */
function reason(error: unknown): string {
  const isOurs = [ConfigError, DatabaseError, DeadlineError, MailError].some(
    (type) => error instanceof type,
  );
  if (isOurs) return (error as Error).message;
  return error instanceof Error ? error.name : "failed";
}
