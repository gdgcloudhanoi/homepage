import { afterEach, describe, expect, it, vi } from "vitest";

import { issueTicket, openTicket, ticketUrl } from "@/lib/tickets/issue";
import { ticketKeys } from "@/lib/tickets/keys";
import { signTicket, type TicketProblem, verifyTicket } from "@/lib/tickets/ticket";

import vectors from "./support/ticket-vectors.json";

const keys = vectors.keys.accepted;
const { test1, test2 } = vectors.testPrivateKeys;
const PUBLIC_2 = "PUAXw-hDiVqStwqnTRt-vJyYLM8uxJaMwM1V8Sr0Zgw";
// Made for this test and used nowhere.
const OWN = "k1:PZ8Yy0rYk3XoBqkq0c4yQx1b7mJ3v5oWc2n9sT6uR0E";
const { eventId, ticket } = vectors.valid[0];

const use = (privateKey: string, publicKeys = "") => {
  vi.stubEnv("TICKET_PRIVATE_KEY", privateKey);
  vi.stubEnv("TICKET_PUBLIC_KEY", publicKeys);
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("the sample tickets of the backend", () => {
  it.each(vectors.valid)("accepts and signs again: $name", async ({ text, eventId, ticket }) => {
    expect(await verifyTicket(text, { keys, eventId })).toEqual({ ok: true, ticket });
    expect(await signTicket(ticket, test1)).toBe(text);
  });

  it.each(vectors.invalid)("refuses: $name", async ({ text, eventId, problem }) => {
    expect(await verifyTicket(text, { keys, eventId })).toEqual({ ok: false, problem });
    use(`test1:${test1}`);
    expect(await openTicket(text, eventId)).toEqual({ ok: false, problem: problem as TicketProblem });
  });
});

describe("the keys", () => {
  it("are the private one and its public half, and older public ones", () => {
    use(` test1:${test1} `, `test1:${keys.test1}, test2:${PUBLIC_2}`);
    expect(ticketKeys()).toEqual({
      keyId: "test1",
      privateKey: test1,
      publicKeys: { test1: keys.test1, test2: PUBLIC_2 },
    });
    expect(ticketKeys()).toBe(ticketKeys());
  });

  it.each([
    ["nothing", "", "", /TICKET_PRIVATE_KEY is not set/],
    ["no id", test1, "", /TICKET_PRIVATE_KEY must be/],
    ["a wrong id", `K-1:${test1}`, "", /TICKET_PRIVATE_KEY must be/],
    ["a short key", `k1:${test1.slice(1)}`, "", /TICKET_PRIVATE_KEY must be/],
    ["a second spelling", `k1:${test1.slice(0, -1)}B`, "", /TICKET_PRIVATE_KEY must be/],
    ["a wrong older key", `k1:${test1}`, "k0:abc", /TICKET_PUBLIC_KEY must be/],
    ["one id for two keys", `k1:${test1}`, `k1:${PUBLIC_2}`, /another key under an id/],
  ])("refuse %s, without telling it", (_, own, older, message) => {
    use(own, older);
    expect(ticketKeys).toThrow(message);
    try {
      ticketKeys();
    } catch (error) {
      expect(String(error)).not.toContain(test1.slice(0, 12));
      expect(error).toMatchObject({ name: "ConfigError" });
    }
  });

  it("refuse the sample keys outside tests, also as older keys", () => {
    vi.stubEnv("NODE_ENV", "production");
    use(OWN);
    expect(ticketKeys().keyId).toBe("k1");
    for (const [own, older] of [[`k1:${test1}`, ""], [`k9:${test2}`, ""], [OWN, `k0:${keys.test1}`]]) {
      use(own, older);
      expect(ticketKeys).toThrow("must not be the sample keys");
    }
  });
});

describe("opening a ticket", () => {
  const { registrationId } = ticket;

  it("gives back a ticket of the current key as it is", async () => {
    use(`test1:${test1}`);
    const text = await issueTicket(eventId, registrationId);
    expect(text).toBe(vectors.valid[0].text);
    expect(await openTicket(text, eventId)).toEqual({ ok: true, ticket: text, registrationId });
  });

  it("gives a new ticket for one of an older key, as long as that key is listed", async () => {
    const old = vectors.valid[0].text;
    use(`test2:${test2}`);
    expect(await openTicket(old, eventId)).toEqual({ ok: false, problem: "unknown_key" });
    use(`test2:${test2}`, `test1:${keys.test1}`);
    const opened = await openTicket(old, eventId);
    expect(opened).toMatchObject({ ok: true, registrationId });
    expect(await verifyTicket((opened as { ticket: string }).ticket, { keys: { test2: PUBLIC_2 }, eventId }))
      .toMatchObject({ ok: true, ticket: { keyId: "test2", registrationId } });
  });

  it("says so without a key, in one line that does not hold the ticket", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await openTicket(vectors.valid[0].text, eventId)).toEqual({ ok: false, problem: "unavailable" });
    expect(log.mock.calls).toEqual([["[ticket] TICKET_PRIVATE_KEY is not set"]]);
  });

  it("is linked on the real site", () => {
    expect(ticketUrl(eventId, "T1.x")).toBe(`https://gdgcloudhanoi.dev/events/${eventId}?ticket=T1.x`);
  });
});
