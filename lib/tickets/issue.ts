import "server-only";

import { site } from "@/content/site";

import { ConfigError } from "../config-error";
import { ticketKeys } from "./keys";
import { signTicket, type TicketProblem, verifyTicket } from "./ticket";

/** The same registration always gets the same ticket, until the key changes. */
export function issueTicket(eventId: string, registrationId: string): Promise<string> {
  const { keyId, privateKey } = ticketKeys();
  return signTicket({ keyId, eventId, registrationId }, privateKey);
}

export type OpenedTicket =
  | { ok: true; ticket: string; registrationId: string }
  /** `unavailable`: this site has no usable key. The other problems are those of the ticket. */
  | { ok: false; problem: TicketProblem | "unavailable" };

/**
 * The ticket to show for the `?ticket=` of a page. A genuine ticket is signed again, so one with an
 * older key of TICKET_PUBLIC_KEY becomes one with the current key. Whether the registration still
 * exists is for the backend to say at the door.
 */
export async function openTicket(text: string, eventId: string): Promise<OpenedTicket> {
  try {
    const { publicKeys } = ticketKeys();
    const result = await verifyTicket(text, { keys: publicKeys, eventId });
    if (!result.ok) return result;
    const { registrationId } = result.ticket;
    return { ok: true, ticket: await issueTicket(eventId, registrationId), registrationId };
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    console.error(`[ticket] ${error.message}`);
    return { ok: false, problem: "unavailable" };
  }
}

/** For the mail. The origin is fixed: one from the request would let its sender choose the site. */
export const ticketUrl = (eventId: string, ticket: string) =>
  `${site.url}/events/${eventId}?ticket=${ticket}`;
