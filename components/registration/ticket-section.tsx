import { Section, SectionLabel } from "@/components/ui/section";
import { StatusAlert } from "@/components/ui/status-alert";
import type { RegistrationEvent } from "@/content/registration";
import { openTicket } from "@/lib/tickets/issue";

import { ContactLink } from "./contact-link";
import { EventTicket } from "./event-ticket";

/**
 * The ticket of `?ticket=`, for the top of an event page. It says nothing about the person: the
 * ticket does not hold it, and this site may not read registrations.
 */
export async function TicketSection({
  event,
  ticket,
}: {
  event: RegistrationEvent;
  ticket: string | string[];
}) {
  const opened = await openTicket(typeof ticket === "string" ? ticket : "", event.id);

  if (!opened.ok) {
    return (
      <Section className="border-t-0 border-b py-6 lg:py-6">
        <StatusAlert
          status="info"
          announce={false}
          title={opened.problem === "unavailable" ? "Tạm thời chưa mở được vé" : "Không mở được vé"}
        >
          {opened.problem === "unavailable"
            ? "Bạn thử lại sau ít phút, hoặc liên hệ "
            : "Đường dẫn vé này không dùng được, bạn hãy mở lại từ email xác nhận hoặc liên hệ "}
          <ContactLink />.
        </StatusAlert>
      </Section>
    );
  }

  return (
    // The gutter is in px, so that large text leaves the code its width.
    <Section className="border-t-0 border-b px-[24px] lg:px-20">
      <SectionLabel>Vé của bạn</SectionLabel>
      {/* The ticket as signed now: one of an older key becomes one of the current key. */}
      <EventTicket event={event} ticket={opened.ticket} details={event.ticket.details} />
      <p className="mt-4 text-caption leading-normal text-muted-foreground print:hidden">
        Bạn có thể chụp màn hình hoặc in trang này để dùng khi không có mạng. Cần hỗ trợ? Liên hệ{" "}
        <ContactLink />.
      </p>
    </Section>
  );
}
