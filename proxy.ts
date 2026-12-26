import { type NextRequest, NextResponse } from "next/server";

import { postSlugs } from "@/lib/blog-slugs";
import { photos } from "@/lib/photos";

const postPaths = new Set<string>(postSlugs.map((slug) => `/blog/${slug}`));
// The page of each photo, and its file in public/.
const photoPaths = new Set<string>(photos.flatMap(({ id, src }) => [`/photos/${id}`, src]));

// With Cache Components a page has already sent status 200 when it calls notFound(), and
// `dynamicParams = false` is not available. So unknown posts and photos are turned away here, before
// rendering: rewriting to a path without a route serves app/not-found.tsx with status 404.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (postPaths.has(pathname) || photoPaths.has(pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_no-such-page", request.url));
}

export const config = { matcher: ["/blog/:slug+", "/photos/:path+"] };
