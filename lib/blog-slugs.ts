// Every post in posts/. The slugs are public URLs (/blog/<slug>): keep them, including the spelling.
// Kept apart from lib/blog.ts so proxy.ts can read them without bundling the articles.
export const postSlugs = [
  "xay-dung-ung-dung-tim-kiem-anh-chup-bang-khuon-mat-voi-mediapip-va-firebase",
  "building-a-face-search-photo-app-with-mediapipe-and-firebase",
] as const;

export type PostSlug = (typeof postSlugs)[number];
