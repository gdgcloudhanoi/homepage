import { type NextRequest, NextResponse } from "next/server";

import { postSlugs } from "@/lib/blog-slugs";

const postPaths = new Set<string>(postSlugs.map((slug) => `/blog/${slug}`));

// With Cache Components a page has already sent status 200 when it calls notFound(), and
// `dynamicParams = false` is not available. So unknown posts are turned away here, before rendering:
// rewriting to a path without a route serves app/not-found.tsx with status 404.
export function proxy(request: NextRequest) {
  if (postPaths.has(request.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_no-such-page", request.url));
}

export const config = { matcher: "/blog/:slug+" };
