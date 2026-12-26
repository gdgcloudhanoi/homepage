import type { MetadataRoute } from "next";
import { io } from "next/cache";

import { site } from "@/content/site";
import { isPublicSite } from "@/lib/public-site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await io();
  // A crawler that may not open a page never sees its `noindex`, and can still list the address. So
  // a preview is open too: proxy.ts sends `noindex` with everything there.
  if (!isPublicSite()) return { rules: { userAgent: "*", allow: "/" } };
  return {
    // The same pictures as /media, as attachments. Nothing else is closed: pages need /_next, /media
    // and /photos/feed to render, and share images come from /_next/image and /media.
    rules: { userAgent: "*", allow: "/", disallow: "/photos/download/" },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
