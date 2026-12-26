import { Registration } from "@/components/registration/registration";
import { TicketSection } from "@/components/registration/ticket-section";
import { findRegistrationEvent, getRegistrationStatus } from "@/lib/registration/window";

import { DevfestPage } from "../devfest-page";
import { devfestMetadata } from "../metadata";

const event = findRegistrationEvent("devfest-cloud-2026")!;

// The event page as it is now, at the address of the event: see proxy.ts. Rendered when it is
// requested, in one piece. React would send the content of a Suspense boundary as a hidden chunk
// that only JavaScript puts in place, and the form and the ticket have to work without it.
export const instant = false;

export async function generateMetadata() {
  return devfestMetadata(await getRegistrationStatus(event.id));
}

export default async function Page({ searchParams }: PageProps<"/events/devfest-cloud-2026/live">) {
  const { ticket } = await searchParams;
  const status = await getRegistrationStatus(event.id);
  const hasTicket = ticket !== undefined;

  return (
    <DevfestPage
      status={status}
      window={event.window}
      ticket={hasTicket && <TicketSection event={event} ticket={ticket} />}
      form={status === "open" && <Registration event={event} hasTicket={hasTicket} />}
    />
  );
}
