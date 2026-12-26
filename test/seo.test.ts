import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import { JsonLd } from "@/components/json-ld";
import { closeDatabase } from "@/lib/db/client";
import { photos } from "@/lib/photos";
import { blogPosting, breadcrumbs, event, organization, website } from "@/lib/structured-data";
import { proxy } from "@/proxy";

import { admin } from "./support/database";

vi.mock("next/cache", () => ({ io: async () => {} }));

const SITE = "https://gdgcloudhanoi.dev";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const visit = (path: string, headers = {}) => proxy(new NextRequest(`${SITE}${path}`, { headers }));
const json = (value: unknown) => JSON.parse(JSON.stringify(value));

beforeEach(() => vi.stubEnv("SITE_ENV", "production"));
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await closeDatabase();
});
afterAll(() => admin.close());

describe("search engines", () => {
  it("are welcome on the public site, and find the sitemap", async () => {
    expect(await robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: "/photos/download/" },
      sitemap: `${SITE}/sitemap.xml`,
    });
    for (const path of ["/", "/blog", "/photos", "/events/devfest-cloud-2026", "/sitemap.xml"]) {
      expect((await visit(path)).headers.has("x-robots-tag"), path).toBe(false);
    }
  });

  // On the address of the site too: it says nothing about which deployment answers.
  it.each([undefined, "", "preview", "staging", "Production"])(
    "may list nothing when SITE_ENV is %j",
    async (value) => {
      vi.stubEnv("SITE_ENV", value);
      // Open, or they would never see the header.
      expect(await robots()).toEqual({ rules: { userAgent: "*", allow: "/" } });
      for (const path of ["/", "/robots.txt", "/opengraph-image.jpg", "/media/x", "/photos/nope", "/s/nope",
        "/events/devfest-cloud-2026", "/events/devfest-cloud-2026?ticket=x", photos[0].src]) {
        expect((await visit(path)).headers.get("x-robots-tag"), path).toBe("noindex, nofollow");
      }
    },
  );

  it("may not list the address of a ticket", async () => {
    const response = await visit("/events/devfest-cloud-2026?ticket=x");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("are told to come back while the album is away, and visitors get the page", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:1/x?retryWrites=false&serverSelectionTimeoutMS=100");
    for (const path of ["/photos", `/photos/${photos[1].id}`]) {
      const bot = await visit(path, { "user-agent": GOOGLEBOT });
      expect(bot.status, path).toBe(503);
      expect(bot.headers.get("retry-after")).toBe("30");
      expect(bot.headers.get("cache-control")).toBe("no-store");
      expect((await visit(path)).headers.get("x-middleware-next"), path).toBe("1");
    }
    expect(log).toHaveBeenCalled();
    // Without a database there is nothing to wait for.
    vi.stubEnv("MONGODB_URI", "");
    expect((await visit("/photos", { "user-agent": GOOGLEBOT })).status).toBe(200);
  });
});

describe("structured data", () => {
  const facts = {
    name: "DevFest",
    description: "Một ngày",
    path: "/events/x",
    lang: "vi",
    image: "/x.jpg",
    startsAt: "2026-10-31T13:00:00+07:00",
  } as const;

  it("cannot end its script", () => {
    const { props } = JsonLd({ data: { "@type": "Event", name: "</script><script>alert(1)" } });
    const { __html } = props.dangerouslySetInnerHTML;
    expect(__html).not.toContain("<");
    expect(JSON.parse(__html)).toEqual({
      "@context": "https://schema.org",
      "@type": "Event",
      name: "</script><script>alert(1)",
    });
  });

  it("leaves out what is not known about an event", () => {
    const data = json(event(facts));
    expect(data).toMatchObject({ startDate: facts.startsAt, url: `${SITE}/events/x`, image: `${SITE}/x.jpg` });
    for (const key of ["endDate", "location", "eventAttendanceMode", "offers", "isAccessibleForFree"]) {
      expect(data).not.toHaveProperty(key);
    }
  });

  it("offers places only while people can register", () => {
    const window = { opensAt: "2026-10-01T09:00:00+07:00", closesAt: "2026-10-31T12:00:00+07:00" } as const;
    for (const status of ["upcoming", "closed"] as const) {
      expect(event({ ...facts, registration: { status, window } })).not.toHaveProperty("offers");
    }
    expect(event({ ...facts, registration: { status: "open", window } }).offers).toMatchObject({
      price: 0,
      priceCurrency: "VND",
      url: `${SITE}/events/x`,
      validFrom: window.opensAt,
    });
  });

  it("names the group, the site, a post and the way to a page", () => {
    expect(organization).toMatchObject({ "@type": "Organization", url: `${SITE}/`, foundingDate: "2019" });
    expect(website.publisher).toEqual({ "@id": organization["@id"] });
    const post = blogPosting({
      slug: "x",
      meta: { title: "T", description: "D", author: "A", publishedAt: "2026-10-31", lang: "en" },
      Content: () => null,
    } as unknown as Parameters<typeof blogPosting>[0]);
    expect(json(post)).toMatchObject({
      headline: "T",
      datePublished: "2026-10-31",
      author: { "@type": "Person", name: "A" },
      image: `${SITE}/opengraph-image.jpg`,
    });
    expect(json(post)).not.toHaveProperty("dateModified");
    expect(breadcrumbs({ name: "A", path: "/" }, { name: "B", path: "/b" }).itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "A", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "B", item: `${SITE}/b` },
    ]);
  });
});
