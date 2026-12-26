import { bwaiCloud2025 } from "@/content/bwai-cloud-2025";

import { getPost, type Post } from "./blog";

// The language versions of a page, for hreflang in its metadata and in the sitemap. Each version
// names all of them, itself included.

/** This page has always been English unless the reader chose otherwise. */
export const bwaiLanguages = { ...bwaiCloud2025.paths, "x-default": bwaiCloud2025.paths.en };

export function postLanguages({ slug, meta }: Post): Record<string, string> | undefined {
  const translation = meta.translation ? getPost(meta.translation) : undefined;
  if (!translation) return;
  const versions: Record<string, string> = {
    [meta.lang]: `/blog/${slug}`,
    [translation.meta.lang]: `/blog/${translation.slug}`,
  };
  // Vietnamese is the site's language, so it also answers for readers of any other one.
  return { ...versions, "x-default": versions.vi };
}
