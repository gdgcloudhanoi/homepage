import type { MDXContent } from "mdx/types";

import type { AppLocale } from "@/i18n/config";
import * as faceSearchEn from "@/posts/building-a-face-search-photo-app-with-mediapipe-and-firebase.mdx";
import * as faceSearchVi from "@/posts/xay-dung-ung-dung-tim-kiem-anh-chup-bang-khuon-mat-voi-mediapip-va-firebase.mdx";
import { type PostMeta, postMetaSchema } from "./blog-schema";
import { type PostSlug, postSlugs } from "./blog-slugs";

export type { PostMeta };

export type Post = { slug: string; meta: PostMeta; Content: MDXContent };

function toPost(slug: string, file: { default: MDXContent }): Post {
  const meta = postMetaSchema.parse((file as { metadata?: unknown }).metadata);
  return { slug, meta, Content: file.default };
}

// A slug in postSlugs without its file here is a type error.
const files: Record<PostSlug, { default: MDXContent }> = {
  "xay-dung-ung-dung-tim-kiem-anh-chup-bang-khuon-mat-voi-mediapip-va-firebase": faceSearchVi,
  "building-a-face-search-photo-app-with-mediapipe-and-firebase": faceSearchEn,
};

export const posts: readonly Post[] = postSlugs.map((slug) => toPost(slug, files[slug]));

export function getPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

export type PostPair = Partial<Record<AppLocale, Post>>;

// Each article once, with its language versions; newest first.
export function getPostPairs(): PostPair[] {
  const seen = new Set<string>();
  const pairs: PostPair[] = [];
  for (const post of posts.toSorted((a, b) => b.meta.publishedAt.localeCompare(a.meta.publishedAt))) {
    if (seen.has(post.slug)) continue;
    const pair: PostPair = { [post.meta.lang]: post };
    seen.add(post.slug);
    const { translation, lang } = post.meta;
    if (translation) {
      const other = getPost(translation);
      if (!other || other.meta.lang === lang || other.meta.translation !== post.slug) {
        throw new Error(`Post "${post.slug}" and "${translation}" do not point at each other`);
      }
      pair[other.meta.lang] = other;
      seen.add(other.slug);
    }
    pairs.push(pair);
  }
  return pairs;
}
