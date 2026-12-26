import PostalMime from "postal-mime";
import { afterEach, describe, expect, it, vi } from "vitest";

import { registrationEvents } from "@/content/registration";
import { mailConfig, sendMail } from "@/lib/mail";
import { registrationMail } from "@/lib/registration/mail";
import { checkRegistration, readRegistration } from "@/lib/registration/schema";
import { type FakeMail, startSmtp } from "@/scripts/support/fake-smtp.mts";

import { registrationForm } from "./support/documents";

afterEach(() => vi.unstubAllEnvs());

const remote = {
  SMTP_EMAIL: "hello@example.com",
  SMTP_ENDPOINT: "smtp.example.com",
  SMTP_PORT: "587",
  SMTP_USERNAME: "user",
  SMTP_PASSWORD: "hunter2",
};

describe("the mail server", () => {
  it("has to speak TLS, unless it is on this machine", () => {
    expect(mailConfig(remote).transport).toMatchObject({
      secure: false,
      requireTLS: true,
      auth: { user: "user", pass: "hunter2" },
    });
    expect(mailConfig({ ...remote, SMTP_PORT: "465" }).transport).toMatchObject({ secure: true, requireTLS: true });
    // Looks local, and is not.
    expect(mailConfig({ ...remote, SMTP_ENDPOINT: "localhost.example.com" }).transport).toMatchObject({
      requireTLS: true,
    });
    const local = { SMTP_EMAIL: "a@example.com", SMTP_ENDPOINT: "127.0.0.1", SMTP_PORT: "1025" };
    expect(mailConfig(local).transport).not.toHaveProperty("requireTLS");
    expect(mailConfig(local).transport).not.toHaveProperty("auth");
  });

  it.each([
    [{ SMTP_EMAIL: "" }, "SMTP_EMAIL"],
    [{ SMTP_EMAIL: "a@example.com\r\nBcc: b@example.com" }, "SMTP_EMAIL must be an address"],
    [{ SMTP_ENDPOINT: undefined }, "SMTP_ENDPOINT is not set"],
    [{ SMTP_PORT: "smtp" }, "SMTP_PORT must be a port"],
    [{ SMTP_PASSWORD: "" }, "SMTP_USERNAME and SMTP_PASSWORD must be set"],
  ])("is refused with %j, without telling the values", (change, message) => {
    const wrong = () => mailConfig({ ...remote, ...change });
    expect(wrong).toThrow(message);
    expect(wrong).not.toThrow(/hunter2|Bcc|smtp\.example/);
  });

  it("gets no password and no mail when it does not offer TLS", async () => {
    const mails: FakeMail[] = [];
    const smtp = await startSmtp({ onMail: (mail) => mails.push(mail) });
    // The loopback exception goes by the name. This one reaches the server and is not on the list.
    for (const [name, value] of Object.entries({ ...remote, SMTP_ENDPOINT: "::ffff:127.0.0.1" })) {
      vi.stubEnv(name, value);
    }
    vi.stubEnv("SMTP_PORT", String(smtp.port));
    await expect(sendMail({ to: "a@example.com", subject: "x", text: "x", html: "x" })).rejects.toThrow(
      /^the mail was not sent: ETLS/,
    );
    expect(mails).toEqual([]);
    await smtp.close();
  });
});

describe("the confirmation", () => {
  const nasty = {
    name: `<img src=x onerror="alert(1)"> & 'Bí'`,
    company: "\r\nBcc: victim@example.com",
    question: "a\r\n\r\n.\r\nDATA\r\n<script>x</script>",
  };
  const mail = (change = {}, event = registrationEvents[0]) =>
    registrationMail(event, checkRegistration(readRegistration(registrationForm(change))).data!, "T1.ticket");

  it("escapes everything a visitor typed, and everything of the event", () => {
    const event = structuredClone(registrationEvents[0]);
    event.name = "<b>Event</b>";
    event.mail.venue = event.mail.address = event.mail.time = event.mail.header.alt = `"<b>x`;
    const { html, text } = mail(nasty, event);
    expect(html).not.toMatch(/<img src=x|<script|<b>|"<|alert\("/);
    expect(html).toContain("&#60;img src=x onerror=&#34;alert(1)&#34;&#62; &#38; &#39;Bí&#39;");
    expect(text).toContain("- Công ty / Trường học: Bcc: victim@example.com\n");
  });

  it("arrives as written, at one address, whatever was typed", async () => {
    const mails: FakeMail[] = [];
    const smtp = await startSmtp({ onMail: (mail) => mails.push(mail) });
    vi.stubEnv("SMTP_EMAIL", "GDG Cloud Hanoi <hello@example.com>");
    vi.stubEnv("SMTP_ENDPOINT", "localhost");
    vi.stubEnv("SMTP_PORT", String(smtp.port));
    const message = mail(nasty);
    const sent = await sendMail(message);
    await smtp.close();

    expect(sent.response).toContain("queued as FAKE");
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({ from: "hello@example.com", to: ["private.person@example.com"] });
    const { from, to, bcc, subject, html, text, messageId } = await PostalMime.parse(mails[0].raw);
    expect({ from, to, bcc, subject, messageId }).toEqual({
      from: { name: "GDG Cloud Hanoi", address: "hello@example.com" },
      to: [{ name: "", address: "private.person@example.com" }],
      bcc: undefined,
      subject: "Xác nhận đăng ký DevFest Cloud Hanoi 2026",
      messageId: sent.messageId,
    });
    expect(html?.trim()).toBe(message.html);
    expect(text?.trim()).toBe(message.text);
    expect(text).toContain(
      "Vé của bạn: https://gdgcloudhanoi.dev/events/devfest-cloud-2026?ticket=T1.ticket\n",
    );
  });
});
