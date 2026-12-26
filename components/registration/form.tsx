"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";

import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OptionGroup, OptionMarker } from "@/components/ui/option-marker";
import { StatusAlert } from "@/components/ui/status-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics";
import { register } from "@/lib/registration/action";
import {
  checkRegistration,
  emptyRegistration,
  eventField,
  genders,
  honeypotField,
  initialRegistration,
  levels,
  readRegistration,
  type RegistrationErrors,
  type RegistrationField,
  type RegistrationState,
  roles,
  topics,
} from "@/lib/registration/schema";

import { ContactLink } from "./contact-link";
import type { TicketEvent } from "./event-ticket";
import { Registered } from "./registered";

const errorsOf = (state: RegistrationState): RegistrationErrors =>
  state.status === "invalid" ? state.errors : {};

const errorId = (name: RegistrationField) => `registration-${name}-error`;

function trackAnswer(status: RegistrationState["status"], eventId: string) {
  if (status === "registered") track("sign_up", { method: eventId });
  else if (status === "invalid" || status === "duplicate") track(`register_${status}`);
  else track("register_failed");
}

/** Ties a control to its message. Written out, so that it is also in the HTML of the server. */
const errorProps = (name: RegistrationField, error?: string) =>
  error ? ({ "aria-invalid": true, "aria-describedby": errorId(name) } as const) : {};

/**
 * The form of an event, for the element with the id "register" of its page.
 *
 * It works without JavaScript, or before it has loaded: the browser posts the form, and the page
 * comes back with the answer. With JavaScript the action is called directly and not by React, which
 * would empty the fields afterwards and replace the page when the connection drops.
 */
export function RegistrationForm({ event }: { event: TicketEvent }) {
  const [posted, post] = useActionState(
    register,
    initialRegistration,
    `/events/${event.id}#register`,
  );
  const [answer, setAnswer] = useState<RegistrationState>();
  const [errors, setErrors] = useState(() => errorsOf(posted));
  const [isPending, startTransition] = useTransition();
  // `isPending` is only known after the next rendering, and two submissions can come before it.
  const isSending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLHeadingElement & HTMLDivElement>(null);

  // The answer can be far from the button, so the focus goes there and screen readers read it.
  useEffect(() => {
    if (!answer) return;
    const wrong = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']");
    if (wrong) return wrong.focus();
    resultRef.current?.scrollIntoView({ block: answer.status === "registered" ? "start" : "nearest" });
    resultRef.current?.focus({ preventScroll: true });
  }, [answer]);

  function show(next: RegistrationState) {
    trackAnswer(next.status, event.id);
    setAnswer(next);
    setErrors(errorsOf(next));
  }

  function submit(submission: React.SyntheticEvent<HTMLFormElement>) {
    submission.preventDefault();
    if (isPending || isSending.current) return;
    const form = new FormData(submission.currentTarget);
    const values = readRegistration(form);
    const { errors } = checkRegistration(values);
    if (errors) return show({ status: "invalid", errors, values });
    isSending.current = true;
    startTransition(async () => {
      let next: RegistrationState;
      try {
        next = await register(initialRegistration, form);
      } catch {
        // No connection, or a new version of the site that does not know this page's action.
        next = { status: "unavailable", values };
      }
      isSending.current = false;
      startTransition(() => show(next));
    });
  }

  /** After a submission, a message changes or goes as soon as its field does. */
  function correct({ target, currentTarget }: React.ChangeEvent<HTMLFormElement>) {
    const name = target.name as RegistrationField;
    if (!errors[name]) return;
    const { errors: left } = checkRegistration(readRegistration(new FormData(currentTarget)));
    setErrors({ ...errors, [name]: left?.[name] });
  }

  const state = answer ?? posted;
  if (state.status === "registered") {
    return <Registered event={event} answer={state} headingRef={resultRef} />;
  }
  const message = <Message state={state} ref={resultRef} />;
  if (state.status === "closed") return message;

  // Only a page that comes back from the server has to fill the form again.
  const values = "values" in posted ? posted.values : emptyRegistration;
  const text = (name: "name" | "email" | "phone" | "birthYear" | "company" | "title" | "linkedin") => ({
    name,
    defaultValue: values[name],
    error: errors[name],
  });

  return (
    <form
      ref={formRef}
      action={post}
      onSubmit={submit}
      onChange={correct}
      // The messages are ours, with and without JavaScript.
      noValidate
      // Forced colours take away the borders and rings that show the focus.
      className="flex min-w-0 flex-col gap-6 forced-colors:[&_:focus-visible]:outline-2 forced-colors:[&_:focus-visible]:outline-solid"
    >
      <input type="hidden" name={eventField} value={event.id} />
      {/* For programs only. Not drawn at all, and marked for the password managers that fill a
          field named like this one. */}
      <div aria-hidden className="hidden">
        <input
          name={honeypotField}
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore
          data-bwignore
          data-lpignore="true"
        />
      </div>

      {/* A page that comes back starts at the top of the form. Otherwise the reader is at the button. */}
      {!answer && message}

      <p className="text-caption leading-normal text-muted-foreground">
        Các mục có dấu * là bắt buộc.
      </p>

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField {...text("name")} label="Họ và tên" required autoComplete="name" />
        <TextField {...text("email")} label="Email" type="email" required autoComplete="email" />
        <TextField {...text("phone")} label="Số điện thoại" type="tel" autoComplete="tel" />
        <TextField
          {...text("birthYear")}
          label="Năm sinh"
          inputMode="numeric"
          maxLength={4}
          required
          placeholder="yyyy"
          autoComplete="bday-year"
        />
        <TextField {...text("company")} label="Công ty / Trường học" autoComplete="organization" />
        <TextField
          {...text("title")}
          label="Chức danh / Chuyên ngành"
          autoComplete="organization-title"
        />
        <TextField
          {...text("linkedin")}
          label="LinkedIn"
          type="url"
          placeholder="https://www.linkedin.com/in/…"
          className="sm:col-span-2"
        />
      </div>

      <RadioGroup
        name="gender"
        legend="Giới tính"
        options={genders}
        value={values.gender}
        error={errors.gender}
        className="flex-wrap gap-x-6 sm:flex-row"
      />
      <RadioGroup
        name="role"
        legend="Vai trò của bạn"
        options={roles}
        value={values.role}
        error={errors.role}
      />
      <RadioGroup
        name="level"
        legend="Kinh nghiệm với Google Cloud"
        options={levels}
        value={values.level}
        error={errors.level}
      />

      <OptionGroup legend="Chủ đề bạn quan tâm">
        {topics.map(({ value, label }) => (
          <OptionMarker
            key={value}
            name="topics"
            value={value}
            defaultChecked={values.topics.includes(value)}
          >
            {label}
          </OptionMarker>
        ))}
        <OptionMarker name="laptop" defaultChecked={values.laptop}>
          Tôi sẽ mang laptop và tài khoản Google để tham gia các codelab thực hành.
        </OptionMarker>
      </OptionGroup>

      <div className="flex min-w-0 flex-col gap-1 border-t pt-4">
        <Label htmlFor="registration-question">Câu hỏi cho diễn giả hoặc ban tổ chức</Label>
        <Textarea
          id="registration-question"
          name="question"
          defaultValue={values.question}
          placeholder="Chủ đề bạn muốn nghe, câu hỏi, nhu cầu hỗ trợ tiếp cận…"
          className="min-h-32"
          {...errorProps("question", errors.question)}
        />
        <ErrorLine name="question" error={errors.question} />
      </div>

      <div className="flex min-w-0 flex-col border-t pt-4">
        <OptionMarker
          name="terms"
          required
          defaultChecked={values.terms}
          {...errorProps("terms", errors.terms)}
        >
          Tôi đồng ý với{" "}
          <a
            href="https://gdg.community.dev/participation-terms/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Điều khoản tham gia GDG
          </a>
          .<Star />
        </OptionMarker>
        <ErrorLine name="terms" error={errors.terms} />
        <OptionMarker name="updates" defaultChecked={values.updates}>
          Gửi cho tôi thông tin cập nhật về các sự kiện của GDG Cloud Hanoi.
        </OptionMarker>
      </div>

      {answer && answer.status !== "invalid" && message}

      <SubmitButton
        pending={isPending}
        pendingLabel="Đang gửi, bạn chờ một chút"
        className="h-auto min-h-9 max-w-full self-start motion-reduce:[&_[data-slot=spinner]]:animate-none"
      >
        {isPending ? "Đang đăng ký…" : "Đăng ký"}
      </SubmitButton>
    </form>
  );
}

const Star = () => <span aria-hidden> *</span>;

/** Without role="alert": several can appear at once, and the focus goes to the first one's field. */
const ErrorLine = ({ name, error }: { name: RegistrationField; error?: string }) => (
  <FieldError id={errorId(name)} role={undefined}>
    {error}
  </FieldError>
);

function TextField({
  name,
  label,
  error,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "name"> & {
  name: RegistrationField;
  label: string;
  error?: string;
}) {
  const id = `registration-${name}`;
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className ?? ""}`}>
      <Label htmlFor={id} className="block">
        {label}
        {props.required && <Star />}
      </Label>
      <Input id={id} name={name} {...props} {...errorProps(name, error)} />
      <ErrorLine name={name} error={error} />
    </div>
  );
}

function RadioGroup({
  name,
  legend,
  options,
  value,
  error,
  className,
}: {
  name: RegistrationField;
  legend: string;
  options: readonly { value: string; label: string; hint?: string }[];
  value: string;
  error?: string;
  className?: string;
}) {
  return (
    <OptionGroup
      legend={
        <>
          {legend}
          <Star />
        </>
      }
    >
      <div className={`flex min-w-0 flex-col ${className ?? ""}`}>
        {options.map((option) => (
          <OptionMarker
            key={option.value}
            type="radio"
            name={name}
            value={option.value}
            required
            hint={option.hint}
            // The hint goes below a label that has no room beside it.
            className={option.hint && "flex-wrap"}
            defaultChecked={value === option.value}
            {...errorProps(name, error)}
          >
            <span className="font-medium text-foreground">{option.label}</span>
          </OptionMarker>
        ))}
      </div>
      <ErrorLine name={name} error={error} />
    </OptionGroup>
  );
}

/** What came of a submission that did not register anyone. */
function Message({ state, ref }: { state: RegistrationState; ref: React.Ref<HTMLDivElement> }) {
  const props = { ref, tabIndex: -1, className: "scroll-my-6 self-start outline-none" };
  switch (state.status) {
    case "invalid":
      // With JavaScript the focus is at the first wrong field instead.
      return (
        <StatusAlert {...props} status="error" title="Chưa gửi được đăng ký.">
          Bạn xem lại các mục có dấu [!] bên dưới nhé.
        </StatusAlert>
      );
    case "duplicate":
      return (
        <StatusAlert {...props} status="warning" title="Email này đã được dùng để đăng ký.">
          Vé nằm trong email xác nhận gửi tới địa chỉ đó. Nếu không tìm thấy, kể cả trong mục Thư rác,
          hãy liên hệ <ContactLink />.
        </StatusAlert>
      );
    case "too_many":
      return (
        <StatusAlert {...props} status="warning" title="Có quá nhiều lượt đăng ký từ email hoặc mạng của bạn.">
          Thông tin bạn nhập vẫn còn ở đây. Bạn thử lại sau khoảng một giờ, hoặc liên hệ{" "}
          <ContactLink />.
        </StatusAlert>
      );
    case "unavailable":
      return (
        <StatusAlert {...props} status="error" title="Không thể gửi đăng ký. Vui lòng thử lại.">
          Thông tin bạn nhập vẫn còn ở đây. Nếu vẫn không được, bạn tải lại trang nhé. Nếu trang báo
          email đã được dùng mà bạn chưa nhận được vé, hãy liên hệ <ContactLink />.
        </StatusAlert>
      );
    case "closed":
      return (
        <StatusAlert {...props} status="info" title="Đã đóng đăng ký.">
          Đăng ký của bạn chưa được ghi nhận. Cần hỗ trợ? Liên hệ <ContactLink />.
        </StatusAlert>
      );
    default:
      return null;
  }
}
