import { buttonVariants } from "@/components/ui/button";
import { SectionLabel } from "@/components/ui/section";
import { StatusAlert } from "@/components/ui/status-alert";
import { type RegistrationState, roles } from "@/lib/registration/schema";

import { ContactLink } from "./contact-link";
import { EventTicket, type TicketEvent } from "./event-ticket";

const steps = [
  "Mở email xác nhận từ GDG Cloud Hanoi.",
  <>
    Bấm <span className="font-medium">Xem vé của bạn</span> để hiện mã QR.
  </>,
  "Xuất trình mã QR khi check-in tại sự kiện.",
];

/** The confirmation, in place of the form. */
export function Registered({
  event,
  answer,
  headingRef,
}: {
  event: TicketEvent;
  answer: Extract<RegistrationState, { status: "registered" }>;
  headingRef: React.Ref<HTMLHeadingElement>;
}) {
  const { name, email, role } = answer;
  const ticket = answer.mail === "failed" ? answer.ticket : undefined;

  return (
    <div className="min-w-0">
      <SectionLabel ref={headingRef} tabIndex={-1} className="scroll-mt-6 outline-none">
        Đăng ký thành công
      </SectionLabel>
      {ticket ? (
        <StatusAlert status="warning" announce={false} title="Chưa gửi được email xác nhận">
          Bạn đã có tên trong danh sách. Hãy giữ lại vé dưới đây: mở trang vé rồi lưu đường dẫn, hoặc
          chụp màn hình mã QR.
        </StatusAlert>
      ) : (
        <p className="text-body">Vé tham dự đã được gửi tới email của bạn.</p>
      )}

      <EventTicket
        event={event}
        ticket={ticket}
        badge="Đã đăng ký"
        details={[
          { label: "Người tham dự", value: name },
          { label: "Vai trò", value: roles.find(({ value }) => value === role)?.label },
          { label: "Email", value: email, mono: true },
        ]}
        steps={ticket ? undefined : steps}
        className="mt-6"
      />

      {ticket && (
        // Not a <Link>, which would fetch the address before anyone opens it.
        <a
          href={`/events/${event.id}?ticket=${ticket}`}
          className={buttonVariants({ className: "mt-6 h-auto min-h-9 whitespace-normal" })}
        >
          Mở trang vé
        </a>
      )}
      <p className="mt-4 text-caption leading-normal text-muted-foreground">
        {ticket
          ? "Cần hỗ trợ? Liên hệ "
          : "Không thấy email? Hãy kiểm tra mục Thư rác hoặc Quảng cáo, hoặc liên hệ "}
        <ContactLink />.
      </p>
    </div>
  );
}
