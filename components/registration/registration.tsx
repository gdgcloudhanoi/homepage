import { buttonVariants } from "@/components/ui/button";
import type { RegistrationEvent } from "@/content/registration";

import { RegistrationForm } from "./form";

/** The form of an event that people can register for now, for its live page. */
export function Registration({
  event: { id, name, ticket },
  hasTicket,
}: {
  event: RegistrationEvent;
  /** Whether there is a `?ticket=` in the address, good or not. */
  hasTicket: boolean;
}) {
  if (!hasTicket) return <RegistrationForm event={{ id, name, ticket }} />;
  // That address has the referrer policy no-referrer, and with it a browser without JavaScript posts
  // a form without its origin, which Next refuses. So the form is one step away, at the address
  // without the ticket. Not a <Link>: it would keep this document and its policy.
  return (
    <a
      href={`/events/${id}#register`}
      className={buttonVariants({
        className: "h-auto min-h-9 max-w-full self-start justify-self-start whitespace-normal",
      })}
    >
      Mở form đăng ký
    </a>
  );
}
