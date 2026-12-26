import { connect, createServer, type Socket, type AddressInfo } from "node:net";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { ClientSession, MongoNetworkError, MongoServerError } from "mongodb";
import PostalMime from "postal-mime";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { closeDatabase } from "@/lib/db/client";
import { countAttempt } from "@/lib/db/rate-limits";
import { addressLimit, emailLimit, registerVisitor } from "@/lib/registration/register";
import { register } from "@/lib/registration/action";
import { initialRegistration, type RegistrationState } from "@/lib/registration/schema";
import { getRegistrationStatus } from "@/lib/registration/window";
import { openTicket } from "@/lib/tickets/issue";
import { visitorAddress } from "@/lib/visitor-address";
import { type FakeMail, startSmtp } from "@/scripts/support/fake-smtp.mts";

import { admin, resetRegistrations } from "./support/database";
import { event, OPEN_EVENT, registrationForm } from "./support/documents";
import vectors from "./support/ticket-vectors.json";

const hooks = vi.hoisted(() => ({
  /** Runs before an operation of the code under test. May throw, or return its result as `instead`. */
  before: undefined as undefined | ((operation: string) => unknown),
  headers: new Headers(),
}));

vi.mock("next/cache", () => ({ io: async () => {} }));
vi.mock("next/headers", () => ({ headers: async () => hooks.headers }));

vi.mock("@/content/registration", async (original) => {
  const actual = await original<typeof import("@/content/registration")>();
  const [devfest] = actual.registrationEvents;
  const open = { opensAt: "2020-01-01T00:00:00+07:00", closesAt: "2099-01-01T00:00:00+07:00" } as const;
  return {
    registrationEvents: [
      devfest,
      { ...devfest, id: "test-open-2099", name: "Sự kiện thử", window: open },
      { ...devfest, id: "test-not-stored", window: open },
      {
        ...devfest,
        id: "test-window",
        window: { opensAt: "2030-05-01T09:00:00+07:00", closesAt: "2030-05-02T00:00:00+07:00" },
      },
    ],
  };
});

vi.mock("@/lib/db/client", async (original) => {
  const actual = await original<typeof import("@/lib/db/client")>();
  type Operations = Record<string, (...args: unknown[]) => unknown>;
  return {
    ...actual,
    collection: (name: never) =>
      Object.fromEntries(
        Object.entries(actual.collection(name) as unknown as Operations).map(([operation, run]) => [
          operation,
          async (...args: unknown[]) => {
            const result = await hooks.before?.(`${name}.${operation}`);
            const { instead } = (result || {}) as { instead?: unknown };
            return instead ?? run(...args);
          },
        ]),
      ),
  };
});

const db = admin.db();
const events = db.collection<{ _id: string; registrationCount: number }>("events");
const registrations = db.collection("registrations");
const emails = db.collection("emails");
const limits = db.collection("rate_limits");

const stored = async (eventId = OPEN_EVENT) => ({
  documents: await registrations.countDocuments({ eventId }),
  count: (await events.findOne({ _id: eventId }))?.registrationCount,
});

let smtp: Awaited<ReturnType<typeof startSmtp>>;
let mails: FakeMail[];
let logs: string[];

beforeEach(async () => {
  await resetRegistrations([event(OPEN_EVENT), event("devfest-cloud-2026"), event("test-window")]);
  mails = [];
  logs = [];
  for (const level of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, level).mockImplementation((...args) => void logs.push(args.map(String).join(" ")));
  }
  smtp = await startSmtp({ onMail: (mail) => mails.push(mail) });
  vi.stubEnv("SMTP_EMAIL", "hello@example.com");
  vi.stubEnv("SMTP_ENDPOINT", "127.0.0.1");
  vi.stubEnv("SMTP_PORT", String(smtp.port));
  vi.stubEnv("TICKET_PRIVATE_KEY", `test1:${vectors.testPrivateKeys.test1}`);
});

afterEach(async () => {
  hooks.before = undefined;
  hooks.headers = new Headers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await smtp.close();
  await closeDatabase();
  // Whatever happened, the log must not tell who it was, their ticket, or a secret.
  const log = logs.join("\n");
  expect(log).not.toMatch(/@|private[.\d-]|Bí Mật|Kín|0912|T1\.|203\.0\.113/i);
  expect(log).not.toContain(vectors.testPrivateKeys.test1);
  expect(log).not.toContain("mongodb:");
});
afterAll(() => admin.close());

const send = (change?: Parameters<typeof registrationForm>[0], eventId?: string, address = "203.0.113.1") =>
  registerVisitor(registrationForm(change, eventId), address);
const guest = (n: number) => ({ email: `private${n}@example.com` });

describe("a registration", () => {
  it("is stored and counted, and the ticket is mailed and not shown", async () => {
    const before = Date.now();
    const result = await send();
    expect(result).toEqual({
      status: "registered",
      name: "Người Bí Mật",
      email: "private.person@example.com",
      role: "student",
      mail: "sent",
    });

    const [document] = await registrations.find().toArray();
    expect(document).toEqual({
      _id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4/),
      eventId: OPEN_EVENT,
      email: "private.person@example.com",
      name: "Người Bí Mật",
      phone: "0912 345 678",
      birthYear: 2001,
      company: "Công ty Kín",
      linkedin: "https://linkedin.com/in/private-person",
      gender: "unspecified",
      role: "student",
      level: "new",
      topics: ["agents", "rag"],
      laptop: true,
      question: "Dòng một\nDòng <b>hai</b>",
      terms: true,
      updates: false,
      createdAt: expect.any(Date),
    });
    expect(document.createdAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(await events.findOne({ _id: OPEN_EVENT })).toEqual({ ...event(OPEN_EVENT), registrationCount: 1 });

    expect(mails).toHaveLength(1);
    const { text, subject } = await PostalMime.parse(mails[0].raw);
    expect(subject).toBe("Xác nhận đăng ký Sự kiện thử");
    const ticket = /\?ticket=(\S+)/.exec(text!)![1];
    expect(await openTicket(ticket, OPEN_EVENT)).toEqual({ ok: true, ticket, registrationId: document._id });

    const [email] = await emails.find().toArray();
    expect(email).toEqual({
      _id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      kind: "registration",
      eventId: OPEN_EVENT,
      to: "private.person@example.com",
      subject,
      text: expect.stringContaining(ticket),
      html: expect.stringContaining(ticket),
      messageId: expect.stringMatching(/^<.+>$/),
      response: "250 2.0.0 Ok: queued as FAKE",
      sentAt: expect.any(Date),
    });
    expect(logs).toEqual([]);
  });

  const backend = process.env.BACKEND_DIR || path.resolve(import.meta.dirname, "../../backend");
  const schemas = path.join(backend, "src/database/documents.ts");
  it.skipIf(!existsSync(schemas))("writes documents the backend accepts", async () => {
    await send();
    // As little as the form allows.
    await send({
      ...guest(1), phone: "", company: null, linkedin: "", topics: null, laptop: null, question: " ", updates: "on",
    });
    const { registrationSchema, emailSchema, rateLimitSchema, eventSchema } = await import(
      /* @vite-ignore */ pathToFileURL(schemas).href
    );
    for (const [name, schema, count] of [
      ["registrations", registrationSchema, 2],
      ["emails", emailSchema, 2],
      ["rate_limits", rateLimitSchema, 3],
      ["events", eventSchema, 3],
    ]) {
      const documents = await db.collection(name).find().toArray();
      expect(documents, name).toHaveLength(count);
      for (const document of documents) schema.strict().parse(document);
    }
    const least = await registrations.findOne({ email: guest(1).email });
    for (const field of ["phone", "company", "title", "linkedin", "question"]) {
      expect(least).not.toHaveProperty(field);
    }
  });

  it("happens once per email, also in other letters", async () => {
    await send();
    const values = expect.objectContaining({ name: "Người Bí Mật" });
    expect(await send({ email: "PRIVATE.person@example.com" })).toEqual({ status: "duplicate", values });
    expect(await stored()).toEqual({ documents: 1, count: 1 });
    expect(mails).toHaveLength(1);
    expect(logs).toEqual([]);
  });

  it("is refused with the messages of the form, without touching the database", async () => {
    const touched = vi.fn();
    hooks.before = touched;
    const result = await send({ email: "x", terms: null });
    expect(result).toMatchObject({
      status: "invalid",
      errors: { email: "Email không hợp lệ", terms: "Bạn cần đồng ý với Điều khoản tham gia GDG" },
      values: { email: "x", name: "Người Bí Mật", topics: ["agents", "rag"], terms: false },
    });
    expect(touched).not.toHaveBeenCalled();
  });

  it("looks like a success to a program that fills in the hidden field, and is nothing", async () => {
    const real = await send(guest(1));
    const touched = vi.fn();
    hooks.before = touched;
    const fake = await send({ ...guest(2), website: "https://example.com" });
    expect(fake).toEqual({ ...real, ...guest(2) });
    expect(touched).not.toHaveBeenCalled();
    expect(mails).toHaveLength(1);
    expect(logs).toEqual([
      `[registration] ${OPEN_EVENT}: refused a form with the hidden field filled in`,
    ]);
  });
});

describe("the Server Action", () => {
  it("takes the state and the form, and the address from the request", async () => {
    hooks.headers = new Headers({ "x-forwarded-for": "198.51.100.7, 203.0.113.9" });
    expect(await register(initialRegistration, registrationForm())).toMatchObject({ status: "registered" });
    const now = Date.now();
    // The next one from that address is the second.
    expect(await countAttempt({ ...addressLimit, max: 2 }, "203.0.113.9")).toBe(true);
    expect(await countAttempt({ ...addressLimit, max: 2 }, "203.0.113.9")).toBe(false);
    expect(Date.now() - now).toBeLessThan(2_000);
  });

  it("answers anything else that is sent to it", async () => {
    for (const form of [undefined, null, "x", {}, [], { get: () => OPEN_EVENT }]) {
      expect(await register(initialRegistration, form as never)).toEqual({ status: "closed" });
    }
  });
});

describe("several at once", () => {
  it("two people both register", async () => {
    const results = await Promise.all([send(guest(1)), send(guest(2))]);
    expect(results.map(({ status }) => status)).toEqual(["registered", "registered"]);
    expect(await stored()).toEqual({ documents: 2, count: 2 });
  });

  it("one person registers once", async () => {
    for (let round = 0; round < 5; round++) {
      const results = await Promise.all([send(guest(round)), send(guest(round)), send(guest(round))]);
      expect(results.map(({ status }) => status).sort()).toEqual(["duplicate", "duplicate", "registered"]);
    }
    expect(await stored()).toEqual({ documents: 5, count: 5 });
    expect(mails).toHaveLength(5);
  });

  it("60 people from one address all register, and the count is exact", async () => {
    const results = await Promise.all(Array.from({ length: 60 }, (_, n) => send(guest(n))));
    expect(results.filter(({ status }) => status !== "registered")).toEqual([]);
    expect(await stored()).toEqual({ documents: 60, count: 60 });
    expect(mails).toHaveLength(60);
    expect(await emails.countDocuments()).toBe(60);
  });
});

describe("the event", () => {
  const closed = { status: "closed" };

  it("of DevFest 2026 is closed, whatever the clock says", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    for (const now of ["2026-01-01", "2026-10-31T06:00:00Z", "2026-12-27", "2050-01-01"]) {
      vi.setSystemTime(new Date(now));
      expect(await send({}, "devfest-cloud-2026")).toEqual(closed);
      expect(await getRegistrationStatus("devfest-cloud-2026")).toBe("closed");
    }
    expect(await registrations.countDocuments()).toBe(0);
    expect(await limits.countDocuments()).toBe(0);
  });

  it("opens and closes at the instants of Hanoi, checked at the call", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    for (const [now, status] of [
      ["2030-05-01T01:59:59.999Z", "upcoming"],
      ["2030-05-01T02:00:00.000Z", "open"],
      ["2030-05-01T16:59:59.000Z", "open"],
      ["2030-05-01T17:00:00.000Z", "closed"],
    ]) {
      vi.setSystemTime(new Date(now));
      expect(await getRegistrationStatus("test-window"), now).toBe(status);
      const result = await send(guest(Date.parse(now)), "test-window");
      expect(result.status, now).toBe(status === "open" ? "registered" : "closed");
    }
  });

  it("has to be one of this site", async () => {
    for (const id of ["", "nope", "__proto__", "a".repeat(100_000), `${OPEN_EVENT} `]) {
      expect(await send({}, id)).toEqual(closed);
      expect(await getRegistrationStatus(id)).toBe("closed");
    }
    const file = registrationForm();
    file.set("eventId", new File([OPEN_EVENT], "x"));
    expect(await registerVisitor(file, null)).toEqual(closed);
  });

  it("has to be in the database", async () => {
    expect((await send({}, "test-not-stored")).status).toBe("unavailable");
    expect(await registrations.countDocuments()).toBe(0);
    expect(logs).toEqual(["[registration] test-not-stored: the event is not in the database"]);
  });

  it.each(["registrations.insertOne", "events.updateOne"])(
    "takes the registration with it when it is deleted just before %s",
    async (operation) => {
      hooks.before = async (current) => {
        if (current === operation) await events.deleteOne({ _id: OPEN_EVENT, registrationCount: 0 });
      };
      expect((await send()).status).toBe("unavailable");
      expect(await registrations.countDocuments()).toBe(0);
      expect(mails).toEqual([]);
    },
  );

  it("undoes the registration when there was nothing to count it on", async () => {
    hooks.before = (operation) => operation === "events.updateOne" && { instead: { matchedCount: 0 } };
    expect((await send()).status).toBe("unavailable");
    expect(await stored()).toEqual({ documents: 0, count: 0 });
  });

  it("cannot be deleted by someone who saw it without registrations", async () => {
    await send();
    expect((await events.deleteOne({ _id: OPEN_EVENT, registrationCount: 0 })).deletedCount).toBe(0);
  });
});

describe("the event on trial", () => {
  const trial = (uri?: string) => {
    vi.stubEnv("REGISTRATION_TRIAL_EVENT", "devfest-cloud-2026");
    if (uri !== undefined) vi.stubEnv("MONGODB_URI", uri);
  };

  it("is open with a database on this machine, and no other event is", async () => {
    trial();
    expect(await getRegistrationStatus("devfest-cloud-2026")).toBe("open");
    expect(await getRegistrationStatus("test-window")).not.toBe("open");
    expect((await send({}, "devfest-cloud-2026")).status).toBe("registered");
    expect(logs).toEqual([]);
  });

  it("stays open while that database does not answer", async () => {
    trial("mongodb://127.0.0.1:9/x?retryWrites=false");
    // The first one finds out, and after it queries fail at once for a moment.
    expect((await send({}, "devfest-cloud-2026")).status).toBe("unavailable");
    expect((await send({}, "devfest-cloud-2026")).status).toBe("unavailable");
    expect(logs.join()).not.toContain("is ignored");
  });

  it("is ignored with any other database, or none, and the log says why once", async () => {
    for (const uri of [
      "",
      "mongodb://db.example.com/x?retryWrites=false",
      "mongodb://localhost.example.com/x?retryWrites=false",
      "mongodb://localhost,db.example.com/x?retryWrites=false",
      "mongodb://localhost%40x:p@db.example.com/x?retryWrites=false",
      "mongodb://localhost/x",
      "mongodb://localhost/x?retryWrites=false&proxyHost=proxy.example.com",
      "mongodb+srv://localhost.example.com/x?retryWrites=false",
      "mongodb://uid.asia.firestore.goog:443/x?loadBalanced=true&tls=true&retryWrites=false&authMechanism=MONGODB-OIDC&authMechanismProperties=ENVIRONMENT:gcp,TOKEN_RESOURCE:FIRESTORE",
    ]) {
      trial(uri);
      expect(await getRegistrationStatus("devfest-cloud-2026"), uri).toBe("closed");
      expect(await send({}, "devfest-cloud-2026"), uri).toEqual({ status: "closed" });
    }
    expect(logs).toEqual([expect.stringMatching(/^\[registration\] REGISTRATION_TRIAL_EVENT is ignored: /)]);
  });
});

describe("trouble in the database", () => {
  const conflict = (labels: string[]) => {
    const error = new MongoServerError({ message: "Aborted", code: 112 });
    for (const label of labels) error.addErrorLabel(label);
    return error;
  };

  it.each([
    ["with the label of the driver", ["TransientTransactionError"]],
    ["without a label, as Firestore may", []],
  ])("a conflict is tried again, %s", async (_, labels) => {
    let left = 3;
    hooks.before = (operation) => {
      if (operation === "events.updateOne" && left-- > 0) throw conflict(labels);
    };
    expect((await send()).status).toBe("registered");
    expect(await stored()).toEqual({ documents: 1, count: 1 });
  });

  it("a conflict with a real transaction is tried again", async () => {
    const session = admin.startSession();
    session.startTransaction();
    await events.updateOne({ _id: OPEN_EVENT }, { $inc: { registrationCount: 1 } }, { session });
    const result = send();
    await new Promise((resolve) => setTimeout(resolve, 300));
    await session.commitTransaction();
    await session.endSession();
    expect((await result).status).toBe("registered");
    expect(await stored()).toEqual({ documents: 1, count: 2 });
  });

  it("conflicts without an end are given up in time, and nothing is stored", async () => {
    let runs = 0;
    hooks.before = (operation) => {
      if (operation !== "events.updateOne") return;
      runs++;
      throw conflict(["TransientTransactionError"]);
    };
    const start = Date.now();
    expect((await send()).status).toBe("unavailable");
    expect(Date.now() - start).toBeLessThan(7_000);
    expect(runs).toBeLessThanOrEqual(40);
    expect(await stored()).toEqual({ documents: 0, count: 0 });
    expect(logs).toEqual([expect.stringMatching(/^\[registration\] test-open-2099: registration failed: DeadlineError/)]);
  });

  /** The commit works, and the caller is told `error`. */
  const spoilCommit = (error: () => Error, times: number) => {
    const commit = ClientSession.prototype.commitTransaction;
    vi.spyOn(ClientSession.prototype, "commitTransaction").mockImplementation(async function (this: ClientSession) {
      await commit.call(this);
      if (times-- > 0) throw error();
    });
  };
  const labelled = (label: string, error: MongoServerError | MongoNetworkError) => {
    error.addErrorLabel(label);
    return error;
  };

  it.each([
    ["unknown", () => labelled("UnknownTransactionCommitResult", new MongoNetworkError("closed"))],
    ["failed for a while, wrongly", () => labelled("TransientTransactionError", conflict([]))],
    [
      "unknown, and the driver gives up",
      () =>
        labelled(
          "UnknownTransactionCommitResult",
          new MongoServerError({ message: "MaxTimeMSExpired", code: 50 }),
        ),
    ],
  ])("a commit that worked counts once when its result is %s", async (_, error) => {
    spoilCommit(error, 1);
    expect((await send()).status).toBe("registered");
    expect(await stored()).toEqual({ documents: 1, count: 1 });
    expect(mails).toHaveLength(1);
  });

  it("a commit that failed leaves nothing behind before the next run", async () => {
    let times = 2;
    const commit = ClientSession.prototype.commitTransaction;
    vi.spyOn(ClientSession.prototype, "commitTransaction").mockImplementation(async function (this: ClientSession) {
      if (times-- <= 0) return commit.call(this);
      await this.abortTransaction();
      throw labelled("TransientTransactionError", conflict([]));
    });
    expect((await send()).status).toBe("registered");
    expect(await stored()).toEqual({ documents: 1, count: 1 });
  });

  it("an error nobody thought of is told by its name only", async () => {
    vi.spyOn(crypto, "randomUUID").mockImplementation(() => {
      throw new TypeError("private@example.com");
    });
    expect((await send()).status).toBe("unavailable");
    expect(logs).toEqual([`[registration] ${OPEN_EVENT}: TypeError`]);
  });

  it("a commit whose answer is lost on the way counts once", async () => {
    let lost = 0;
    const sockets = new Set<Socket>();
    const proxy = createServer((socket) => {
      const upstream = connect(27017, "127.0.0.1");
      for (const one of [socket, upstream]) {
        sockets.add(one);
        one.on("error", () => {}).on("close", () => (socket.destroy(), upstream.destroy()));
      }
      let losing = false;
      socket.on("data", (data) => {
        if (!lost && data.includes("commitTransaction")) {
          lost++;
          losing = true;
        }
        upstream.write(data);
      });
      upstream.on("data", (data) => (losing ? socket.destroy() : socket.write(data)));
    });
    await new Promise<void>((resolve) => proxy.listen(0, "127.0.0.1", resolve));
    const { port } = proxy.address() as AddressInfo;
    const name = new URL(process.env.MONGODB_URI!).pathname;
    vi.stubEnv("MONGODB_URI", `mongodb://127.0.0.1:${port}${name}?directConnection=true&retryWrites=false`);
    try {
      expect((await send()).status).toBe("registered");
      expect(lost).toBe(1);
      expect(await stored()).toEqual({ documents: 1, count: 1 });
    } finally {
      await closeDatabase();
      for (const socket of sockets) socket.destroy();
      await new Promise((resolve) => proxy.close(resolve));
    }
  });

  it("an _id that is taken is not taken for a registration, nor for a duplicate email", async () => {
    const taken = "00000000-0000-4000-8000-000000000000";
    vi.spyOn(crypto, "randomUUID").mockReturnValue(taken);
    await send(guest(1));
    expect((await send(guest(2))).status).toBe("unavailable");
    expect(await stored()).toEqual({ documents: 1, count: 1 });
    expect(logs.at(-1)).toMatch(/registration failed: MongoServerError 11000/);
  });

  it("a database that is silent does not keep the visitor waiting", async () => {
    hooks.before = (operation) => operation === "events.findOne" && new Promise(() => {});
    const start = Date.now();
    expect((await send()).status).toBe("unavailable");
    expect(Date.now() - start).toBeLessThan(7_000);
  });

  it("a registration that hangs does not take the next ones with it", async () => {
    let hang = true;
    hooks.before = (operation) => {
      if (operation !== "events.updateOne" || !hang) return;
      hang = false;
      return new Promise(() => {});
    };
    const first = send(guest(1));
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    const next = await Promise.all([send(guest(2)), send(guest(3))]);
    expect((await first).status).toBe("unavailable");
    expect(next.map(({ status }) => status)).toEqual(["registered", "registered"]);
    expect(await stored()).toEqual({ documents: 2, count: 2 });
  });

  it.each([
    ["MONGODB_URI", "MONGODB_URI is not set"],
    ["TICKET_PRIVATE_KEY", "TICKET_PRIVATE_KEY is not set"],
  ])("nothing is stored without %s", async (name, message) => {
    vi.stubEnv(name, "");
    expect((await send()).status).toBe("unavailable");
    expect(await stored()).toEqual({ documents: 0, count: 0 });
    expect(logs).toEqual([`[registration] ${OPEN_EVENT}: ${message}`]);
  });
});

describe("a mail that is not sent", () => {
  const expectTicketShown = async (result: RegistrationState) => {
    expect(result).toMatchObject({ status: "registered", mail: "failed" });
    const [document] = await registrations.find().toArray();
    expect(await openTicket((result as { ticket: string }).ticket, OPEN_EVENT)).toMatchObject({
      ok: true,
      registrationId: document._id,
    });
    expect(await stored()).toEqual({ documents: 1, count: 1 });
    expect(await emails.countDocuments()).toBe(0);
  };

  it("because the address is refused: the ticket is shown", async () => {
    smtp.mode = "refuse";
    await expectTicketShown(await send());
    expect(logs).toEqual([`[mail] ${OPEN_EVENT}: the mail was not sent: EENVELOPE 550 RCPT TO`]);
  });

  it.each(["silent", "no_answer"] as const)(
    "because the server is %s: the ticket is shown in time",
    async (mode) => {
      smtp.mode = mode;
      const start = Date.now();
      await expectTicketShown(await send());
      expect(Date.now() - start).toBeLessThan(8_000);
      expect(logs).toEqual([expect.stringMatching(/^\[mail\] test-open-2099: the mail was not sent: /)]);
    },
  );

  it("because nobody listens, or nothing is configured: the ticket is shown", async () => {
    await smtp.close();
    await expectTicketShown(await send());
    vi.stubEnv("SMTP_ENDPOINT", "");
    expect(await send(guest(1))).toMatchObject({ mail: "failed", ticket: expect.stringMatching(/^T1\./) });
    expect(logs.at(-1)).toBe(`[mail] ${OPEN_EVENT}: SMTP_ENDPOINT is not set`);
  });

  it("is not what a failing log of mails means", async () => {
    hooks.before = (operation) => {
      if (operation === "emails.insertOne") throw new Error("private@example.com");
    };
    const result = await send();
    expect(result).toMatchObject({ status: "registered", mail: "sent" });
    expect(result).not.toHaveProperty("ticket");
    hooks.before = (operation) => operation === "emails.insertOne" && new Promise(() => {});
    const start = Date.now();
    expect(await send(guest(1))).toMatchObject({ mail: "sent" });
    expect(Date.now() - start).toBeLessThan(2_500);
    expect(logs).toEqual([
      expect.stringMatching(/^\[mail\] test-open-2099: sent, but not in the log: email log failed: /),
      `[mail] ${OPEN_EVENT}: sent, but not in the log: took too long`,
    ]);
  });
});

describe("the limits", () => {
  it("stop one address, without using up the email, and leave other addresses alone", async () => {
    for (let n = 0; n < addressLimit.max; n++) await countAttempt(addressLimit, "203.0.113.1");
    expect(await send()).toMatchObject({ status: "too_many", values: { name: "Người Bí Mật" } });
    expect(await limits.countDocuments()).toBe(1);
    expect(await stored()).toEqual({ documents: 0, count: 0 });
    expect((await send({}, OPEN_EVENT, "203.0.113.2")).status).toBe("registered");
  });

  it("stop one email from any address", async () => {
    const statuses = [];
    for (let n = 0; n <= emailLimit.max; n++) {
      statuses.push((await send({}, OPEN_EVENT, `203.0.113.${n}`)).status);
    }
    expect(statuses).toEqual(["registered", ...Array(emailLimit.max - 1).fill("duplicate"), "too_many"]);
  });

  it("end, also while the old count is still in the database", async () => {
    const limit = { scope: "registration.test", max: 2, window: 60_000 };
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2030-01-01T00:00:00Z") });
    const count = () => countAttempt(limit, "private");
    expect([await count(), await count(), await count()]).toEqual([true, true, false]);
    expect(await limits.find().toArray()).toEqual([
      {
        _id: expect.stringMatching(/^[0-9a-f]{64}$/),
        scope: "registration.test",
        count: 3,
        expiresAt: new Date("2030-01-01T00:01:00Z"),
      },
    ]);
    vi.setSystemTime(new Date("2030-01-01T00:01:00Z"));
    expect([await count(), await count(), await count()]).toEqual([true, true, false]);
  });

  it("hold for many attempts at the same moment, also over an old count", async () => {
    const limit = { scope: "registration.test", max: 10, window: 60_000 };
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2030-01-01T00:00:00Z") });
    const burst = async () => {
      const allowed = await Promise.all(Array.from({ length: 40 }, () => countAttempt(limit, "x")));
      return allowed.filter(Boolean).length;
    };
    expect(await burst()).toBe(limit.max);
    vi.setSystemTime(new Date("2030-01-01T00:01:00Z"));
    expect(await burst()).toBe(limit.max);
  });

  it("count again after losing to another attempt", async () => {
    const limit = { scope: "registration.test", max: 1, window: 60_000 };
    const errors = [
      ["rate_limits.findOneAndUpdate", 112],
      ["rate_limits.updateOne", 11_000],
    ];
    hooks.before = (operation) => {
      if (operation !== errors[0]?.[0]) return;
      throw new MongoServerError({ message: "lost", code: errors.shift()![1] });
    };
    expect(await countAttempt(limit, "x")).toBe(true);
    expect(errors).toEqual([]);
    expect(await countAttempt(limit, "x")).toBe(false);
  });

  it("refuse the registration when they cannot be counted", async () => {
    hooks.before = (operation) => {
      if (operation === "rate_limits.findOneAndUpdate") throw new Error("down");
    };
    expect((await send()).status).toBe("unavailable");
    expect(await stored()).toEqual({ documents: 0, count: 0 });
  });

  it("never store an address or an email", async () => {
    await send();
    expect(JSON.stringify(await limits.find().toArray())).not.toMatch(/203\.0|private|@/);
  });
});

describe("the address of a visitor", () => {
  it.each([
    ["203.0.113.5", "1", "203.0.113.5"],
    ["1.1.1.1, 2.2.2.2, 203.0.113.5", "", "203.0.113.5"],
    ["1.1.1.1, 203.0.113.5, 10.0.0.1", "2", "203.0.113.5"],
    ["::ffff:203.0.113.5", "1", "203.0.113.5"],
    ["2001:db8:1:2:3:4:5:6", "1", "2001:db8:1:2::/64"],
    ["2001:0DB8:1:2::9", "1", "2001:db8:1:2::/64"],
    ["2001:db8::1", "1", "2001:db8:0:0::/64"],
    ["::1", "1", "0:0:0:0::/64"],
    ["fe80::1%en0", "1", "fe80:0:0:0::/64"],
    ["1.1.1.1, nonsense", "1", "unknown"],
    ["203.0.113.5", "2", "unknown"],
    [null, "1", "unknown"],
  ])("in %j behind %j proxies is %s", (header, proxies, address) => {
    vi.stubEnv("TRUSTED_PROXIES", proxies);
    expect(visitorAddress(header)).toBe(address);
  });

  it("cannot be made up to get more attempts", async () => {
    for (let n = 0; n < addressLimit.max; n++) await countAttempt(addressLimit, "203.0.113.1");
    for (const forged of ["9.9.9.9, 203.0.113.1", "x, y, 203.0.113.1", ", 203.0.113.1"]) {
      expect((await send({}, OPEN_EVENT, forged)).status).toBe("too_many");
    }
  });

  it("is an error of the deployment when the number of proxies is", async () => {
    vi.stubEnv("TRUSTED_PROXIES", "none");
    expect((await send()).status).toBe("unavailable");
    expect(logs).toEqual([`[registration] ${OPEN_EVENT}: TRUSTED_PROXIES must be 1 or more`]);
  });
});
