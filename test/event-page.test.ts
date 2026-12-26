import { NextRequest } from "next/server";
import { getRewrittenUrl, isRewrite } from "next/experimental/testing/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { proxy } from "@/proxy";

vi.mock("next/cache", () => ({ io: async () => {} }));

vi.mock("@/content/registration", async (original) => {
  const actual = await original<typeof import("@/content/registration")>();
  const [devfest] = actual.registrationEvents;
  return {
    registrationEvents: [
      devfest,
      {
        ...devfest,
        id: "test-window",
        window: { opensAt: "2030-05-01T09:00:00+07:00", closesAt: "2030-05-02T00:00:00+07:00" },
      },
    ],
  };
});

const DEVFEST = "/events/devfest-cloud-2026";
const visit = (path: string, method = "GET") =>
  proxy(new NextRequest(`https://gdgcloudhanoi.dev${path}`, { method }));
/** The path of the live page when that one answers, or null for the prerendered page. */
const live = async (path: string, method?: string) => {
  const response = await visit(path, method);
  return isRewrite(response) ? getRewrittenUrl(response)!.replace("https://gdgcloudhanoi.dev", "") : null;
};

beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("an event page", () => {
  it("is the prerendered one after the event, and for pages without a registration", async () => {
    for (const path of [DEVFEST, `${DEVFEST}?utm_source=x`, "/events/devfest-cloud-2024", "/events/nope", "/events/__proto__"]) {
      const response = await visit(path);
      expect(response.headers.get("x-middleware-next"), path).toBe("1");
      expect(response.headers.has("referrer-policy")).toBe(false);
      expect(response.headers.has("cache-control")).toBe(false);
    }
    expect(await live("/events/devfest-cloud-2024?ticket=x")).toBeNull();
  });

  it("follows the clock: live from before the opening until the end", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    for (const [now, expected] of [
      ["2030-04-01T00:00:00Z", "/events/test-window/live"],
      ["2030-05-01T02:00:00.000Z", "/events/test-window/live"],
      ["2030-05-01T16:59:59.999Z", "/events/test-window/live"],
      ["2030-05-01T17:00:00.000Z", null],
    ]) {
      vi.setSystemTime(new Date(now!));
      expect(await live("/events/test-window"), now!).toBe(expected);
    }
  });

  it("is live on trial with a database on this machine, and not with another", async () => {
    vi.stubEnv("REGISTRATION_TRIAL_EVENT", "devfest-cloud-2026");
    expect(await live(DEVFEST)).toBe(`${DEVFEST}/live`);
    vi.stubEnv("MONGODB_URI", "mongodb://db.example.com/x?retryWrites=false");
    expect(await live(DEVFEST)).toBeNull();
  });

  it("answers a form after the end, because only the live page has its action", async () => {
    expect(await live(DEVFEST, "POST")).toBe(`${DEVFEST}/live`);
  });

  it("shows a ticket also after the event, tells nobody its address, and is stored nowhere", async () => {
    for (const path of [`${DEVFEST}?ticket=T1.x`, `${DEVFEST}?ticket=`, `${DEVFEST}?a=1&ticket=x&ticket=y`]) {
      const response = await visit(path);
      expect(getRewrittenUrl(response)).toBe(`https://gdgcloudhanoi.dev${path.replace("?", "/live?")}`);
      expect(response.headers.get("referrer-policy")).toBe("no-referrer");
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
  });

  it("does not send the live page to itself, and keeps its tickets as safe", async () => {
    const response = await visit(`${DEVFEST}/live?ticket=x`);
    expect(isRewrite(response)).toBe(false);
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });
});
