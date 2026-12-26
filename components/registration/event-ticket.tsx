import Image from "next/image";

import { QrCode } from "@/components/ui/qr-code";
import { TicketCard } from "@/components/ui/ticket-card";
import type { RegistrationEvent } from "@/content/registration";
import { logo } from "@/content/site";

/** What the form and the ticket need to know about an event. */
export type TicketEvent = Pick<RegistrationEvent, "id" | "name" | "ticket">;

/** The ticket card of an event, with a QR code when there is a ticket. */
export function EventTicket({
  event: { name, ticket: design },
  ticket,
  ...props
}: Omit<React.ComponentProps<typeof TicketCard>, "eventName" | "qr"> & {
  event: TicketEvent;
  ticket?: string;
}) {
  return (
    <TicketCard
      eventName={name}
      titleAs="h3"
      tagline={design.tagline}
      logo={<Image {...logo} alt={logo.alt} sizes="96px" loading="eager" />}
      picture={
        design.picture && <Image {...design.picture} alt="" sizes="160px" loading="eager" />
      }
      // The least width is in px: large text widens the card's padding, and a small code is hard to
      // scan. It may reach into that padding.
      qr={ticket && <QrCode value={ticket} label="Mã QR check-in" className="min-w-[240px]" />}
      {...props}
    />
  );
}
