import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { closeDatabase } from "@/lib/db/client";
import { photos } from "@/lib/photos";
import { parseKey, parseTarget } from "@/lib/short-links";

import { admin, fill } from "./support/database";
import { links, photo, photoId } from "./support/documents";

const tasks = vi.hoisted((): (() => unknown)[] => []);
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => unknown) => void tasks.push(task),
}));

const SITE = "https://gdgcloudhanoi.dev";
const browser = {
  "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/142.0 Safari/537.36",
};

describe("targets", () => {
  it.each([
    ["https://example.com", "https://example.com/"],
    ["HTTP://Example.com/a?b=c#d", "http://example.com/a?b=c#d"],
    ["https://ví-dụ.vn/ảnh", "https://xn--v-d-rma6749a.vn/%E1%BA%A3nh"],
    ["/", `${SITE}/`],
    ["/photos?x=//y#z", `${SITE}/photos?x=//y#z`],
    ["/a//b", `${SITE}/a//b`],
  ])("allows %j", (target, url) => expect(parseTarget(target, `${SITE}/s/x`)?.href).toBe(url));

  it.each([
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/.//evil.example",
    "/a/..//evil.example",
    "/%2e//evil.example",
    `${SITE}//evil.example`,
    "\u0000https://example.com",
    " https://example.com",
    "https:evil.example",
    "https:///evil.example",
    "https://a.example\\@evil.example",
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,x",
    "ftp://example.com",
    "photos",
    "evil.example",
    "https://",
    "",
  ])("refuses %j", (target) => expect(parseTarget(target, `${SITE}/s/x`)).toBeNull());
});

describe("keys", () => {
  it("are decoded, and refused when no link can have them", () => {
    expect(parseKey("Bevy")).toBe("Bevy");
    expect(parseKey("%E1%BA%A3nh%20%C4%91%E1%BA%B9p%2F2026")).toBe("ảnh đẹp/2026");
    for (const bad of ["", "%", "%E1%BA", "%00", "a%0Ab", "__x__", "a".repeat(1501)]) {
      expect([bad, parseKey(bad)]).toEqual([bad, null]);
    }
  });
});

describe("proxy", () => {
  let proxy: (request: NextRequest) => Promise<Response>;
  // Its caches live as long as the module.
  beforeEach(async () => {
    vi.resetModules();
    ({ proxy } = await import("@/proxy"));
    tasks.length = 0;
    await fill({ links, photos: [photo(1), photo(2, { hidden: true })] });
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
    await closeDatabase();
  });
  afterAll(() => admin.close());

  const get = (path: string, headers: Record<string, string> = browser, method = "GET") =>
    proxy(new NextRequest(SITE + path, { headers, method }));
  const outcome = (response: Response) =>
    response.headers.get("location") ??
    (response.headers.get("x-middleware-rewrite")?.endsWith("/_no-such-page") ? 404 : null) ??
    (response.headers.get("x-middleware-next") ? "next" : response.status);
  const clicks = async (key: string) => {
    for (const task of tasks.splice(0)) await task();
    const link = await admin.db().collection<{ _id: string }>("links").findOne({ _id: key });
    return (link as unknown as { clicks: number }).clicks;
  };

  it("sends short links on with their code, and no cache keeps them", async () => {
    const response = await get("/s/bevy?utm=1");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://example.com/gdg?a=1#x");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const other = await get("/s/Bevy");
    expect([other.status, other.headers.get("location")]).toEqual([308, "https://example.com/upper"]);
    expect(other.headers.get("cache-control")).toBe("no-store");
    expect(outcome(await get("/s/album"))).toBe(`${SITE}/photos?from=s`);
    expect(outcome(await get("/s/later"))).toBe(`${SITE}/photos`);
    expect(outcome(await get("/s/%E1%BA%A3nh%20%C4%91%E1%BA%B9p%2F2026"))).toBe(`${SITE}/photos`);
    expect(outcome(await get("/s"))).toBe(`${SITE}/`);
    expect(outcome(await get("/s/"))).toBe(`${SITE}/`);
  });

  it("answers 404 for unknown, expired, malformed and unsafe links", async () => {
    for (const key of ["nope", "BEVY", "expired", "elsewhere", "script", "%", "%00", "__x__"]) {
      expect([key, outcome(await get(`/s/${key}`))]).toEqual([key, 404]);
    }
    expect(tasks).toHaveLength(0);
  });

  it("sees a link expire while it is cached", async () => {
    const expiresAt = new Date(Date.now() + 30_000);
    await fill({ links: [{ _id: "soon", url: "/photos", code: 308, expiresAt, clicks: 0 }] });
    expect(outcome(await get("/s/soon"))).toBe(`${SITE}/photos`);
    vi.useFakeTimers({ now: expiresAt, toFake: ["Date"] });
    expect(outcome(await get("/s/soon"))).toBe(404);
  });

  it("counts visits after the response, and nothing else", async () => {
    await get("/s/bevy");
    await get("/s/bevy", { ...browser, "sec-fetch-dest": "document" });
    await get("/s/bevy", {});
    expect(tasks).toHaveLength(3);
    expect(await clicks("bevy")).toBe(3);

    await get("/s/bevy", browser, "HEAD");
    await get("/s/bevy", { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" });
    await get("/s/bevy", { ...browser, "sec-purpose": "prefetch;prerender" });
    await get("/s/bevy", { ...browser, purpose: "prefetch" });
    await get("/s/bevy", { ...browser, "sec-fetch-dest": "empty" });
    expect(tasks).toHaveLength(0);
  });

  it("counts every one of many visits at once", async () => {
    await Promise.all(Array.from({ length: 40 }, () => get("/s/bevy")));
    await Promise.all(tasks.splice(0).map((task) => task()));
    expect(await clicks("bevy")).toBe(40);
  });

  it("redirects from its cache while the database is away, and the failed count stays silent", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await get("/s/bevy")).status).toBe(307);
    vi.stubEnv("MONGODB_URI", "mongodb://localhost:1/x");
    expect((await get("/s/bevy")).status).toBe(307);
    await Promise.all(tasks.splice(0).map((task) => task()));
    // The two counts.
    expect(log.mock.calls.map(([line]) => line)).toEqual(
      Array(2).fill(expect.stringContaining("[db] click count failed: ")),
    );

    const response = await get("/s/Bevy");
    expect([response.status, response.headers.get("cache-control")]).toEqual([503, "no-store"]);
    // The failure is not cached.
    vi.unstubAllEnvs();
    expect((await get("/s/Bevy")).status).toBe(308);
  });

  it("lets public photos through, and turns the others away", async () => {
    expect(outcome(await get(`/photos/${photoId(1)}`))).toBe("next");
    for (const id of [photoId(2), photoId(3), photos[0].id, "x", "download", `${photoId(1)}/x`]) {
      expect([id, outcome(await get(`/photos/${id}`))]).toEqual([id, 404]);
    }
    const later = `/photos/after/none_${photoId(1)}`;
    for (const path of ["/photos/feed", "/photos/download/x", photos[0].src, later]) {
      expect([path, outcome(await get(path))]).toEqual([path, "next"]);
    }
    expect(outcome(await get("/photos/unknown.webp"))).toBe(404);
    expect(outcome(await get("/photos/after/x"))).toBe(404);
    expect(outcome(await get("/blog/unknown"))).toBe(404);
  });

  it("asks about a photo once a minute, and never about a malformed id", async () => {
    const photosCollection = admin.db().collection<{ _id: string }>("photos");
    const hide = (hidden: boolean) =>
      photosCollection.updateOne({ _id: photoId(1) }, { $set: { hidden } });
    expect(outcome(await get(`/photos/${photoId(1)}`))).toBe("next");
    await hide(true);
    expect(outcome(await get(`/photos/${photoId(1)}`))).toBe("next");
    vi.useFakeTimers({ now: Date.now() + 61_000, toFake: ["Date"] });
    expect(outcome(await get(`/photos/${photoId(1)}`))).toBe(404);

    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("MONGODB_URI", "mongodb://localhost:1/x");
    expect(outcome(await get("/photos/not-a-photo"))).toBe(404);
    expect(log).not.toHaveBeenCalled();
    // The page has to say that the album is away: this is not a 404.
    expect(outcome(await get(`/photos/${photoId(9)}`))).toBe("next");
  });

  it("knows the 20 photos and no link without a database", async () => {
    vi.stubEnv("MONGODB_URI", "");
    expect(outcome(await get(`/photos/${photos[0].id}`))).toBe("next");
    expect(outcome(await get(`/photos/${photoId(1)}`))).toBe(404);
    expect(outcome(await get("/s/bevy"))).toBe(404);
    expect(outcome(await get("/s"))).toBe(`${SITE}/`);
  });
});
