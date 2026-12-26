import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SITE = "https://gdgcloudhanoi.dev";
const ID = "G-TEST123456";

type Options = { address?: string; stored?: string; referrer?: string; id?: string | null; nodeEnv?: string };

/** The module as a page loads it, in as much of a browser as it needs. */
async function open({ address = "/", stored, referrer = "", id = ID, nodeEnv = "production" }: Options = {}) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", nodeEnv);
  const storage = new Map(stored ? [["analytics-consent", stored]] : []);
  const cookies = new Set(["_ga", "_ga_TEST123456", "other"]);
  const scripts: string[] = [];
  const events = new EventTarget();
  const page = { location: new URL(address, SITE) };
  const window: { dataLayer?: IArguments[] } = {};
  vi.stubGlobal("window", window);
  vi.stubGlobal("location", {
    get href() { return page.location.href; },
    get hostname() { return page.location.hostname; },
    get pathname() { return page.location.pathname; },
  });
  vi.stubGlobal("addEventListener", events.addEventListener.bind(events));
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
  });
  vi.stubGlobal("document", {
    referrer,
    title: "Title",
    readyState: "complete",
    get cookie() { return [...cookies].map((name) => `${name}=1`).join("; "); },
    set cookie(value: string) {
      if (value.includes("Max-Age=0")) cookies.delete(value.split("=")[0]);
    },
    createElement: () => ({}),
    head: { append: ({ src }: { src: string }) => void scripts.push(src) },
  });
  const fetched = vi.fn(async () => Response.json({ measurementId: id }));
  vi.stubGlobal("fetch", fetched);
  const analytics = await import("@/lib/analytics");
  return {
    analytics, storage, cookies, scripts, events, fetched,
    go: (path: string) => { page.location = new URL(path, SITE); },
    calls: (name?: string) => (window.dataLayer ?? []).map((call) => [...call]).filter(([command]) => !name || command === name),
  };
}

beforeEach(() => vi.spyOn(console, "debug").mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("addresses", () => {
  it("keep only the path and utm_*", async () => {
    const { cleanAddress } = (await open()).analytics;
    expect(cleanAddress(`${SITE}/a?ticket=T1.x&utm_source=fb&email=a%40b.c&utm_medium=x%20y#frag`)).toBe(
      `${SITE}/a?utm_source=fb&utm_medium=x+y`,
    );
    expect(cleanAddress(`${SITE}/?ticket=T1.x`)).toBe(`${SITE}/`);
    expect(cleanAddress("https://user:secret@gdgcloudhanoi.dev/")).toBe(`${SITE}/`);
  });

  it("of other sites keep only the site", async () => {
    const { cleanReferrer } = (await open()).analytics;
    expect(cleanReferrer("https://mail.example.com/inbox?q=private")).toBe("https://mail.example.com/");
    expect(cleanReferrer(`${SITE}/events/x?ticket=T1.x`)).toBe(`${SITE}/events/x`);
    expect(cleanReferrer("")).toBe("");
  });
});

describe("gtag.js", () => {
  it.each<[string, Options]>([
    ["without a measurement ID", { id: null }],
    ["on another host", { address: "https://preview.example.com/" }],
    ["on this machine", { address: "http://localhost:3000/" }],
    ["in development", { nodeEnv: "development" }],
    ["at the address of a ticket", { address: "/events/x?utm_source=mail&ticket=T1.x" }],
    ["at an empty ticket", { address: "/events/x?ticket" }],
    ["where Google would read a search", { address: "/?q=x" }],
  ])("is not loaded %s, and nobody is asked", async (_, options) => {
    const { analytics, scripts, calls } = await open(options);
    analytics.track("photo_view");
    analytics.trackPageView();
    await analytics.startAnalytics();
    analytics.track("photo_view");
    expect(scripts).toEqual([]);
    expect(calls()).toEqual([]);
    expect(analytics.isAskingConsent()).toBe(false);
    expect(analytics.isAnalyticsUnavailable()).toBe(true);
  });

  it("asks this site for the ID only where the site is measured", async () => {
    for (const address of ["https://preview.example.com/", "/events/x?ticket=x"]) {
      const { analytics, fetched } = await open({ address });
      await analytics.startAnalytics();
      expect(fetched).not.toHaveBeenCalled();
    }
  });

  it("starts with everything denied, before anything else", async () => {
    const { analytics, scripts, calls } = await open({ address: "/?utm_source=fb&x=secret", referrer: "https://a.example/b?c" });
    analytics.trackPageView();
    analytics.track("photo_view", { photo_id: "1" });
    await analytics.startAnalytics();
    await analytics.startAnalytics();

    expect(scripts).toEqual([`https://www.googletagmanager.com/gtag/js?id=${ID}`]);
    expect(calls().map(([command]) => command)).toEqual(["consent", "js", "set", "config", "set", "event", "event"]);
    expect(calls("consent")).toEqual([
      ["consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }],
    ]);
    const page = { page_location: `${SITE}/?utm_source=fb`, page_referrer: "https://a.example/", page_title: "Title" };
    expect(calls("set")[0]).toEqual(["set", page]);
    expect(calls("config")).toEqual([
      ["config", ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }],
    ]);
    expect(calls("event")).toEqual([
      ["event", "page_view", { ...page, page_path: "/" }],
      ["event", "photo_view", { page_location: page.page_location, photo_id: "1" }],
    ]);
    expect(JSON.stringify(calls())).not.toContain("secret");
  });

  it("gets one view for each page, with the page before it as the referrer", async () => {
    const { analytics, go, calls } = await open({ address: "/photos" });
    await analytics.startAnalytics();
    analytics.trackPageView();
    analytics.trackPageView();
    go("/photos/1");
    analytics.trackPageView();
    expect(calls("event").map(([, , params]) => [params.page_location, params.page_referrer])).toEqual([
      [`${SITE}/photos`, ""],
      [`${SITE}/photos/1`, `${SITE}/photos`],
    ]);
  });

  it("gets nothing more when the address becomes that of a ticket", async () => {
    const { analytics, go, calls } = await open();
    await analytics.startAnalytics();
    go("/events/x?ticket=T1.x");
    analytics.trackPageView();
    analytics.track("register_click");
    expect(calls("event")).toEqual([]);
  });

  it("does not break the page when gtag.js fails on what it is sent", async () => {
    const { analytics } = await open();
    await analytics.startAnalytics();
    const { dataLayer } = window as { dataLayer?: unknown[] };
    dataLayer!.push = () => { throw new Error("gtag.js broke"); };
    expect(() => analytics.trackPageView()).not.toThrow();
    expect(() => analytics.track("photo_view")).not.toThrow();
    // The question goes away too.
    expect(() => analytics.setConsent(false)).not.toThrow();
    expect(analytics.isAskingConsent()).toBe(false);
  });

  it("does not break the page when this site does not answer", async () => {
    const { analytics, scripts } = await open();
    vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); });
    await analytics.startAnalytics();
    expect(scripts).toEqual([]);
    expect(analytics.isAnalyticsUnavailable()).toBe(true);
  });
});

describe("consent", () => {
  const storageOf = (calls: unknown[][]) =>
    calls.map(([, kind, settings]) => [kind, (settings as { analytics_storage: string }).analytics_storage]);

  it("is asked for once, and kept under the key of the old site", async () => {
    const { analytics, storage, cookies, calls } = await open();
    const listener = vi.fn();
    analytics.subscribeAnalytics(listener);
    expect(analytics.isAskingConsent()).toBe(false);
    await analytics.startAnalytics();
    expect(analytics.isAskingConsent()).toBe(true);
    analytics.setConsent(true);
    expect(analytics.isAskingConsent()).toBe(false);
    expect(storage.get("analytics-consent")).toBe("granted");
    expect(storageOf(calls("consent"))).toEqual([["default", "denied"], ["update", "granted"]]);
    // The site has no ads, whatever the answer.
    expect(calls("consent")[1][2]).toMatchObject({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    expect(cookies.has("_ga")).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it.each(["granted", "denied"])("%s on an earlier visit is not asked again", async (stored) => {
    const { analytics, calls } = await open({ stored });
    await analytics.startAnalytics();
    expect(analytics.isAskingConsent()).toBe(false);
    expect(storageOf(calls("consent"))).toEqual([["default", stored]]);
  });

  it("refused removes the cookies of Google and no other", async () => {
    const { analytics, storage, cookies, calls } = await open({ stored: "granted" });
    await analytics.startAnalytics();
    analytics.setConsent(false);
    expect([...cookies]).toEqual(["other"]);
    expect(storage.get("analytics-consent")).toBe("denied");
    expect(storageOf(calls("consent"))).toEqual([["default", "granted"], ["update", "denied"]]);
  });

  it("holds until there is another answer when the question is opened again", async () => {
    const { analytics, storage, calls } = await open({ stored: "granted" });
    await analytics.startAnalytics();
    analytics.reopenConsent();
    expect(analytics.isAskingConsent()).toBe(true);
    expect(storage.get("analytics-consent")).toBe("granted");
    expect(calls("consent")).toHaveLength(1);
    analytics.setConsent(true);
    expect(analytics.isAskingConsent()).toBe(false);
  });

  it("follows the answer given in another tab", async () => {
    const { analytics, storage, events, cookies, calls } = await open({ stored: "granted" });
    await analytics.startAnalytics();
    storage.set("analytics-consent", "denied");
    events.dispatchEvent(Object.assign(new Event("storage"), { key: "analytics-consent" }));
    expect(storageOf(calls("consent")).at(-1)).toEqual(["update", "denied"]);
    expect([...cookies]).toEqual(["other"]);
  });

  it("holds for the page when the browser stores nothing", async () => {
    const { analytics } = await open();
    const refuse = () => { throw new DOMException("denied", "SecurityError"); };
    vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
    await analytics.startAnalytics();
    expect(analytics.isAskingConsent()).toBe(true);
    analytics.setConsent(false);
    expect(analytics.isAskingConsent()).toBe(false);
  });
});

describe("the measurement ID", () => {
  it.each([
    [undefined, null],
    ["", null],
    [" G-ABC123 ", "G-ABC123"],
    ["UA-1-1", null],
    ["G-1');alert(1)", null],
  ])("from %j is %j", async (value, expected) => {
    vi.resetModules();
    vi.doMock("next/cache", () => ({ io: async () => {} }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("GA_MEASUREMENT_ID", value);
    const { GET } = await import("@/app/measurement-id/route");
    expect(await (await GET()).json()).toEqual({ measurementId: expected });
  });
});
