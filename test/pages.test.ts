import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";

import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { photos } from "@/lib/photos";

// Walks every page of the last `pnpm build`, without a database, as a program that makes link
// previews gets them.

const root = path.resolve(import.meta.dirname, "..");
const SITE = "https://gdgcloudhanoi.dev";
const POST_VI = "/blog/xay-dung-ung-dung-tim-kiem-anh-chup-bang-khuon-mat-voi-mediapip-va-firebase";
const POST_EN = "/blog/building-a-face-search-photo-app-with-mediapipe-and-firebase";
const BWAI = "/events/bwai-cloud-2025";
const DEVFEST = "/events/devfest-cloud-2026";

type Expected = { lang: "vi" | "en"; data: string[]; languages?: Record<string, string> };
const postLanguages = { vi: POST_VI, en: POST_EN, "x-default": POST_VI };
const bwaiLanguages = { en: BWAI, vi: `${BWAI}/vi`, "x-default": BWAI };

/** The pages search engines should list, but for the photos. The sitemap has exactly these. */
const listed: Record<string, Expected> = {
  "/": { lang: "vi", data: ["Organization", "WebSite"] },
  "/blog": { lang: "vi", data: ["BreadcrumbList"] },
  [POST_VI]: { lang: "vi", data: ["BlogPosting", "BreadcrumbList"], languages: postLanguages },
  [POST_EN]: { lang: "en", data: ["BlogPosting", "BreadcrumbList"], languages: postLanguages },
  [DEVFEST]: { lang: "vi", data: ["Event", "BreadcrumbList"] },
  [BWAI]: { lang: "en", data: ["Event", "BreadcrumbList"], languages: bwaiLanguages },
  [`${BWAI}/vi`]: { lang: "vi", data: ["Event", "BreadcrumbList"], languages: bwaiLanguages },
  "/events/devfest-cloud-2024": { lang: "en", data: ["Event", "BreadcrumbList"] },
  "/photos": { lang: "vi", data: ["BreadcrumbList"] },
};
/** Every page.tsx, and where the tests below open it. A new page has to be added here. */
const routes: Record<string, string[]> = {
  "/": ["/"],
  "/blog": ["/blog"],
  "/blog/[slug]": [POST_VI, POST_EN],
  [BWAI]: [BWAI],
  [`${BWAI}/vi`]: [`${BWAI}/vi`],
  "/events/devfest-cloud-2024": ["/events/devfest-cloud-2024"],
  [DEVFEST]: [DEVFEST],
  [`${DEVFEST}/live`]: [`${DEVFEST}/live`, `${DEVFEST}?ticket=T1.secret`],
  "/photos": ["/photos"],
  "/photos/[id]": photos.map(({ id }) => `/photos/${id}`),
  "/photos/after/[cursor]": [`/photos/after/none_${photos[0].id}`],
};

let origin: string;
let server: ChildProcess;

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });

const text = (value: string) =>
  value.replace(/&(amp|quot|lt|gt|#x27);/g, (_, name) =>
    ({ amp: "&", quot: '"', lt: "<", gt: ">", "#x27": "'" })[name as string]!,
  );

function attributes(tag: string) {
  const found = [...tag.matchAll(/([\w:-]+)="([^"]*)"/g)];
  return Object.fromEntries(found.map(([, name, value]) => [name.toLowerCase(), text(value)]));
}

async function read(address: string) {
  const response = await fetch(origin + address, { headers: { "user-agent": "Twitterbot/1.0" } });
  const html = await response.text();
  const head = html.slice(0, html.indexOf("</head>"));
  const metas = [...head.matchAll(/<meta [^>]*>/g)].map(([tag]) => attributes(tag));
  const links = [...head.matchAll(/<link [^>]*>/g)].map(([tag]) => attributes(tag));
  const all = (name: string) =>
    metas.filter((meta) => meta.name === name || meta.property === name).map(({ content }) => content);
  return {
    status: response.status,
    headers: response.headers,
    html,
    lang: /<html [^>]*lang="(\w+)"/.exec(html)?.[1],
    titles: [...head.matchAll(/<title>([^<]*)<\/title>/g)].map(([, title]) => text(title)),
    all,
    one(name: string) {
      const values = all(name);
      expect(values, `${name} of ${address}`).toHaveLength(1);
      return values[0];
    },
    canonicals: links.filter(({ rel }) => rel === "canonical").map(({ href }) => href),
    languages: Object.fromEntries(
      links.filter(({ hreflang }) => hreflang).map(({ hreflang, href }) => [hreflang, href]),
    ),
    data: [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
      ([, json]) => JSON.parse(json) as Record<string, unknown>,
    ),
  };
}

const onSite = (paths: Record<string, string> = {}) =>
  Object.fromEntries(Object.entries(paths).map(([lang, to]) => [lang, to === "/" ? SITE : SITE + to]));

describe.skipIf(!existsSync(path.join(root, ".next/BUILD_ID")))("the pages of the last build", () => {
  beforeAll(async () => {
    const port = await freePort();
    origin = `http://localhost:${port}`;
    server = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", `${port}`],
      {
        cwd: root,
        stdio: "ignore",
        // Set, so that a .env file does not fill them in.
        env: {
          ...process.env,
          NODE_ENV: "production",
          SITE_ENV: "production",
          MONGODB_URI: "",
          REGISTRATION_TRIAL_EVENT: "",
          GA_MEASUREMENT_ID: "",
        },
      },
    );
    await vi.waitFor(() => fetch(`${origin}/robots.txt`), { timeout: 20_000 });
  });
  afterAll(() => void server?.kill());

  it("are all known here", () => {
    const files = readdirSync(path.join(root, "app"), { recursive: true, encoding: "utf8" })
      .filter((file) => path.basename(file) === "page.tsx")
      .map((file) => path.dirname(file).split(path.sep).filter((part) => !/^(\.|\(.*\))$/.test(part)))
      .map((parts) => `/${parts.join("/")}`);
    expect(files.sort()).toEqual(Object.keys(routes).sort());
  });

  it("are in the sitemap when they are worth finding", async () => {
    const xml = await (await fetch(`${origin}/sitemap.xml`)).text();
    const urls = [...xml.matchAll(/<url>([^]*?)<\/url>/g)].map(([, url]) => ({
      path: new URL(/<loc>(.*?)<\/loc>/.exec(url)![1]).pathname,
      languages: Object.fromEntries(
        [...url.matchAll(/hreflang="([\w-]+)" href="([^"]+)"/g)].map(([, lang, href]) => [lang, href]),
      ),
      modified: /<lastmod>(.*?)<\/lastmod>/.exec(url)?.[1],
    }));
    expect(urls.map(({ path }) => path).sort()).toEqual(Object.keys(listed).sort());
    for (const { path, languages, modified } of urls) {
      expect(languages, path).toEqual(onSite(listed[path].languages));
      expect(modified, path).toBe(path.startsWith("/blog/") ? "2026-10-31" : undefined);
    }
    expect(await (await fetch(`${origin}/robots.txt`)).text()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it("have a title, a description and an address of their own, and an image to share", async () => {
    const titles = new Map<string, string>();
    const descriptions = new Map<string, string>();
    const photoPages = photos.map(({ id }): [string, Expected] => [`/photos/${id}`, { lang: "vi", data: [] }]);
    for (const [address, expected] of [...Object.entries(listed), ...photoPages]) {
      const page = await read(address);
      expect(page.status, address).toBe(200);
      expect(page.lang, address).toBe(expected.lang);
      expect(page.titles, address).toHaveLength(1);
      // Two languages of one page can share it: the event of 2025 has one name.
      const title = `${page.lang} ${page.titles[0]}`;
      expect(titles.get(title), `the title of ${address}`).toBeUndefined();
      titles.set(title, address);
      const description = page.one("description");
      expect(descriptions.get(description), `the description of ${address}`).toBeUndefined();
      descriptions.set(description, address);

      const url = address === "/" ? SITE : SITE + address;
      expect(page.canonicals, address).toEqual([url]);
      expect(page.languages, address).toEqual(onSite(expected.languages));
      expect(page.all("robots"), address).toEqual([]);
      expect(page.headers.has("x-robots-tag"), address).toBe(false);
      expect(page.data.map((data) => data["@type"]), address).toEqual(expected.data);

      expect(page.one("og:url")).toBe(url);
      expect(page.one("og:locale")).toBe({ vi: "vi_VN", en: "en_US" }[expected.lang]);
      expect(page.all("og:locale:alternate")).toHaveLength(expected.languages ? 1 : 0);
      for (const name of ["og:title", "og:description", "og:site_name", "og:type", "og:image:alt", "twitter:title"]) {
        expect(page.one(name), `${name} of ${address}`).toBeTruthy();
      }
      expect(page.one("twitter:card")).toBe("summary_large_image");
      const image = new URL(page.one("og:image"));
      const size = [Number(page.one("og:image:width")), Number(page.one("og:image:height"))];
      expect(page.one("twitter:image")).toBe(image.href);
      // The image of the posts is in the bucket of the old site.
      if (image.origin !== SITE) continue;
      const file = await fetch(origin + image.pathname + image.search);
      expect(file.status, image.href).toBe(200);
      const { width, height } = await sharp(await file.arrayBuffer()).metadata();
      expect([width, height], image.href).toEqual(size);
    }
  });

  it("have one main part, headings in order, alt texts, and ids that lead somewhere", async () => {
    for (const address of [...Object.values(routes).flat(), "/nope"]) {
      const { html } = await read(address);
      const body = html.slice(html.indexOf("<body")).replace(/<(script|style)\b[^]*?<\/\1>/g, "");
      const tags = [...body.matchAll(/<[a-z][^>]*>/g)].map(([tag]) => ({ tag, ...attributes(tag) }));
      const ids = tags.flatMap(({ id }: Record<string, string>) => id ?? []);
      expect(ids.filter((id, index) => ids.indexOf(id) !== index), `ids of ${address}`).toEqual([]);
      expect(ids, address).toContain("main");
      expect(body.match(/<main\b/g), address).toHaveLength(1);
      expect(body.match(/<h1\b/g), address).toHaveLength(1);

      const levels = [...body.matchAll(/<h([1-6])\b/g)].map(([, level]) => Number(level));
      const skipped = levels.filter((level, index) => level > (levels[index - 1] ?? 0) + 1);
      expect(skipped, `headings of ${address}: ${levels}`).toEqual([]);

      for (const { tag, ...values } of tags as Record<string, string>[]) {
        if (tag.startsWith("<img")) expect(tag, address).toMatch(/ alt="/);
        // Where links to this page, labels and descriptions lead.
        const targets = [values.for, values["aria-labelledby"], values["aria-describedby"]]
          .flatMap((value) => value?.split(" ") ?? [])
          .concat(/^#./.test(values.href) ? values.href.slice(1) : []);
        for (const target of targets) expect(ids, `${tag} of ${address}`).toContain(target);
      }
    }
  });

  it("stay out of search engines when they are not for them", async () => {
    const [after] = routes["/photos/after/[cursor]"];
    expect((await read(after)).one("robots")).toBe("noindex");
    for (const address of ["/nope", "/blog/nope", "/photos/nope", "/s/nope"]) {
      const page = await read(address);
      expect(page.status, address).toBe(404);
      expect(page.all("robots"), address).toContain("noindex");
      expect(page.canonicals, address).toEqual([]);
    }
  });

  it("name the event for its live copy, and never the ticket", async () => {
    for (const address of routes[`${DEVFEST}/live`]) {
      const page = await read(address);
      expect(page.canonicals, address).toEqual([SITE + DEVFEST]);
      expect(page.one("og:url")).toBe(SITE + DEVFEST);
      expect(page.headers.get("x-robots-tag")).toBe(address.includes("ticket") ? "noindex" : null);
      expect(page.html.slice(0, page.html.indexOf("</head>"))).not.toContain("T1.secret");
      expect(JSON.stringify(page.data)).not.toContain("T1.secret");
    }
  });
});
