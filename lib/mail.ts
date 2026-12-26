import "server-only";

import { createTransport } from "nodemailer";
import { z } from "zod";

import { ConfigError } from "./config-error";

export type Message = { to: string; subject: string; text: string; html: string };
export type SentMail = { messageId?: string; response?: string };

/** The mail was not accepted in time. The message is safe to log: it names no address. */
export class MailError extends Error {
  override name = "MailError";
}

/** From the connection to the server's answer, with someone waiting for it. */
const LONGEST_SEND = 7_000;

const text = z.string().trim().min(1, "is not set");
const schema = z.object({
  SMTP_EMAIL: text.regex(/^[^\r\n]+@[^\r\n]+$/, "must be an address"),
  SMTP_ENDPOINT: text,
  SMTP_PORT: text.regex(/^\d{1,5}$/, "must be a port").transform(Number),
  SMTP_USERNAME: z.string().trim().optional(),
  SMTP_PASSWORD: z.string().optional(),
});

const isLoopback = (host: string) => ["localhost", "127.0.0.1", "::1"].includes(host);

/** The sender and the options of the connection, from the environment. */
export function mailConfig(env: Record<string, string | undefined> = process.env) {
  const names = Object.keys(schema.shape) as (keyof typeof schema.shape)[];
  const parsed = schema.safeParse(Object.fromEntries(names.map((name) => [name, env[name] ?? ""])));
  if (!parsed.success) {
    const problems = parsed.error.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
    throw new ConfigError([...new Set(problems)].join("; "));
  }
  const { SMTP_EMAIL, SMTP_ENDPOINT, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD } = parsed.data;
  const local = isLoopback(SMTP_ENDPOINT);
  if (!local && !(SMTP_USERNAME && SMTP_PASSWORD)) {
    throw new ConfigError("SMTP_USERNAME and SMTP_PASSWORD must be set");
  }
  return {
    from: SMTP_EMAIL,
    transport: {
      host: SMTP_ENDPOINT,
      port: SMTP_PORT,
      // 465 speaks TLS from the start. Every other port has to change to it before the password
      // is sent, except on this machine, where a fake server has no certificate.
      secure: SMTP_PORT === 465,
      ...(local ? { ignoreTLS: true } : { requireTLS: true }),
      ...(SMTP_USERNAME && SMTP_PASSWORD && { auth: { user: SMTP_USERNAME, pass: SMTP_PASSWORD } }),
      connectionTimeout: 4_000,
      greetingTimeout: 4_000,
      socketTimeout: 5_000,
      socketCloseTimeout: 1_000,
      disableFileAccess: true,
      disableUrlAccess: true,
    },
  };
}

/** Throws a ConfigError or a MailError when the server has not accepted the mail. */
export async function sendMail({ to, ...message }: Message): Promise<SentMail> {
  const { from, transport } = mailConfig();
  try {
    const { messageId, response } = await createTransport(transport).sendMail({
      ...message,
      from,
      // An object is one address, where a text would be read as a list of them.
      to: { name: "", address: to },
      signal: AbortSignal.timeout(LONGEST_SEND),
    });
    return { messageId, response };
  } catch (error) {
    // The server's own words often repeat the address.
    const { code, responseCode, command } = error as Record<string, unknown>;
    const reason = code === "EABORT" ? ["took too long"] : [code, responseCode, command];
    throw new MailError(`the mail was not sent: ${reason.filter(Boolean).join(" ") || "failed"}`);
  }
}
