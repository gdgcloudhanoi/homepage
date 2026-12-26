import type { MetadataRoute } from "next";

import { bwaiCloud2025 } from "@/content/bwai-cloud-2025";
import { devfestCloud2024 } from "@/content/devfest-cloud-2024";
import { devfestCloud2026 } from "@/content/devfest-cloud-2026";
import { photosPage } from "@/content/photos";
import { site } from "@/content/site";
import { posts } from "@/lib/blog";
import { bwaiLanguages, postLanguages } from "@/lib/languages";

const absolute = (path: string) => new URL(path, site.url).href;

const page = (path: string, languages?: Record<string, string>) => ({
  url: absolute(path),
  ...(languages && {
    alternates: {
      languages: Object.fromEntries(
        Object.entries(languages).map(([lang, version]) => [lang, absolute(version)]),
      ),
    },
  }),
});

/**
 * The pages worth finding. Not the photos: there are thousands, most have nothing to read but a
 * time, and a hidden one has to be gone within a minute. Without the database this is also
 * prerendered. Only posts have a date that is known.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    page("/"),
    page("/blog"),
    ...posts.map((post) => ({
      ...page(`/blog/${post.slug}`, postLanguages(post)),
      lastModified: post.meta.publishedAt,
    })),
    page(devfestCloud2026.path),
    ...Object.values(bwaiCloud2025.paths).map((path) => page(path, bwaiLanguages)),
    page(devfestCloud2024.path),
    page(photosPage.path),
  ];
}
