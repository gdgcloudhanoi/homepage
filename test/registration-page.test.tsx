import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RegistrationForm } from "@/components/registration/form";
import { TicketSection } from "@/components/registration/ticket-section";
import { registrationEvents } from "@/content/registration";
import {
  checkRegistration,
  emptyRegistration,
  genders,
  levels,
  type RegistrationState,
  roles,
  topics,
} from "@/lib/registration/schema";

import vectors from "./support/ticket-vectors.json";

const answer = vi.hoisted(() => ({ current: { status: "idle" } as unknown }));

vi.mock("@/lib/registration/action", () => ({ register: vi.fn() }));
// The answer to a form that was posted without JavaScript is there from the first rendering.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useActionState: () => [answer.current, "/post", false],
}));

const [event] = registrationEvents;
const form = (state: RegistrationState = { status: "idle" }) => {
  answer.current = state;
  return renderToStaticMarkup(<RegistrationForm event={event} />);
};
const tags = (html: string, name: string) =>
  [...html.matchAll(/<(?:input|textarea)[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes(` name="${name}"`));

describe("the form without JavaScript", () => {
  it("has a control for every field, and for every choice", () => {
    const html = form();
    const choices = { gender: genders, role: roles, level: levels, topics };
    for (const name of Object.keys(emptyRegistration)) {
      const count = name in choices ? choices[name as keyof typeof choices].length : 1;
      expect(tags(html, name), name).toHaveLength(count);
    }
    expect(tags(html, "eventId")[0]).toContain(`value="${event.id}"`);
    expect(tags(html, "website")[0]).toMatch(/tabindex="-1".*autoComplete="off"/i);
    expect(html).not.toContain('aria-invalid="');
  });

  it("comes back with every value, and with every message tied to its control", () => {
    const values = {
      name: 'A "quoted" <name>',
      email: "x",
      phone: "1",
      birthYear: "1",
      company: "c".repeat(101),
      title: "t".repeat(101),
      linkedin: "example.com",
      gender: "",
      role: "",
      level: "certified",
      topics: ["rag"],
      laptop: true,
      question: "q".repeat(1001),
      terms: false,
      updates: true,
    };
    const errors = checkRegistration(values).errors!;
    const html = form({ status: "invalid", errors, values });
    expect(Object.keys(errors)).toHaveLength(10);
    for (const [name, message] of Object.entries(errors)) {
      const id = `registration-${name}-error`;
      for (const tag of tags(html, name)) {
        expect(tag, name).toContain('aria-invalid="true"');
        expect(tag, name).toContain(`aria-describedby="${id}"`);
      }
      expect(html.split(`id="${id}"`)[1], name).toContain(message);
    }
    expect(tags(html, "name")[0]).toContain('value="A &quot;quoted&quot; &lt;name&gt;"');
    for (const [name, value] of [["level", "certified"], ["topics", "rag"]]) {
      const checked = tags(html, name).filter((tag) => tag.includes(" checked"));
      expect(checked).toEqual([expect.stringContaining(`value="${value}"`)]);
    }
    expect(tags(html, "laptop")[0]).toContain(" checked");
    expect(tags(html, "terms")[0]).not.toContain(" checked");
  });

  it.each(["duplicate", "too_many", "unavailable"] as const)("keeps the values and names the contact: %s", (status) => {
    const html = form({ status, values: { ...emptyRegistration, name: "Người Thử" } });
    expect(tags(html, "name")[0]).toContain('value="Người Thử"');
    expect(html).toContain("mailto:hello@gdgcloudhanoi.dev");
  });

  it("says that registration is closed in place of the form", () => {
    const html = form({ status: "closed" });
    expect(html).toContain("Đã đóng đăng ký");
    expect(html).not.toContain("<form");
  });

  it("shows the ticket only when the mail did not go out", () => {
    const person = { status: "registered", name: "Người Thử", email: "a@example.com", role: "student" } as const;
    const sent = form({ ...person, mail: "sent" });
    expect(sent).toContain("Mở email xác nhận");
    expect(sent).not.toContain('data-slot="qr-code"');
    const failed = form({ ...person, mail: "failed", ticket: "T1.x" });
    expect(failed).toContain("Chưa gửi được email xác nhận");
    expect(failed).toContain('data-slot="qr-code"');
    expect(failed).toContain(`href="/events/${event.id}?ticket=T1.x"`);
    for (const html of [sent, failed]) {
      expect(html).toContain("Sinh viên");
      expect(html).toContain("mailto:hello@gdgcloudhanoi.dev");
    }
  });
});

describe("the ticket of ?ticket=", () => {
  const section = async (ticket: string | string[]) =>
    renderToStaticMarkup(await TicketSection({ event, ticket }));

  beforeEach(() => {
    vi.stubEnv("TICKET_PRIVATE_KEY", `test1:${vectors.testPrivateKeys.test1}`);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("is shown with the date, the time and the place, and is in no link", async () => {
    const { text } = vectors.valid[0];
    const html = await section(text);
    expect(html).toContain('data-slot="qr-code"');
    for (const { value } of event.ticket.details) expect(html).toContain(value);
    expect(html).not.toContain(text);
  });

  it("is one calm sentence when it is no good", async () => {
    const bad = vectors.invalid.map(({ text }) => text);
    for (const ticket of [...bad, "", ["a", "b"], [vectors.valid[0].text]]) {
      const html = await section(ticket);
      expect(html).toContain("Không mở được vé");
      expect(html).not.toContain('data-slot="qr-code"');
    }
    expect(console.error).not.toHaveBeenCalled();
  });

  it("asks to come back when this site has no key", async () => {
    vi.stubEnv("TICKET_PRIVATE_KEY", "");
    expect(await section(vectors.valid[0].text)).toContain("Tạm thời chưa mở được vé");
    expect(console.error).toHaveBeenCalledExactlyOnceWith("[ticket] TICKET_PRIVATE_KEY is not set");
  });
});
