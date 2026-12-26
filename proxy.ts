import { after, type NextRequest, NextResponse, userAgent } from "next/server";

import { decodeCursor } from "@/lib/album-cursor";
import { postSlugs } from "@/lib/blog-slugs";
import { isDatabaseConfigured } from "@/lib/db/config";
import { countClick, findLink, type ShortLink } from "@/lib/db/links";
import { logDatabaseError } from "@/lib/db/errors";
import { isShown } from "@/lib/db/photos";
import { isPhotoId } from "@/lib/photo-id";
import { photos } from "@/lib/photos";
import { findRegistrationEvent, registrationStatus } from "@/lib/registration/window";
import { parseKey, resolveLink } from "@/lib/short-links";
import { TtlCache } from "@/lib/ttl-cache";

// With Cache Components a page has already sent status 200 when it calls notFound(), and
// `dynamicParams = false` is not available. So unknown posts and photos are turned away here, before
// rendering: rewriting to a path without a route serves app/not-found.tsx with status 404.
// Short links are here for the same reason, a route handler cannot serve that page.

const postPaths = new Set<string>(postSlugs.map((slug) => `/blog/${slug}`));
// The files of the 20 photos in public/. The home page shows them, whatever the album holds.
const photoFiles = new Set<string>(photos.map(({ src }) => src));
const staticIds = new Set<string>(photos.map(({ id }) => id));

const MINUTE = 60_000;
const shownPhotos = new TtlCache<boolean>(MINUTE, 5_000);
const links = new TtlCache<ShortLink | null>(MINUTE, 1_000);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/s" || pathname.startsWith("/s/")) return shortLink(request);
  if (pathname.startsWith("/events/")) return eventPage(request);
  const found = pathname.startsWith("/blog/") ? postPaths.has(pathname) : await hasPhoto(pathname);
  return found ? NextResponse.next() : notFound(request);
}

const notFound = (request: NextRequest) =>
  NextResponse.rewrite(new URL("/_no-such-page", request.url));

/**
 * An event page is prerendered as it is when nobody can register. The copy in its `live` folder is
 * rendered for each request, and answers instead while the form is there or about to be, and when
 * there is a ticket in the address. So the clock decides at every visit, and all other visits stay
 * as fast as a file.
 */
function eventPage(request: NextRequest) {
  const { nextUrl, method } = request;
  const [, , id, live] = nextUrl.pathname.split("/");
  const event = findRegistrationEvent(id);
  if (!event) return NextResponse.next();

  const hasTicket = nextUrl.searchParams.has("ticket");
  // A form can arrive after the end, and only the live page knows its action.
  const needsLive = hasTicket || method === "POST" || registrationStatus(event) !== "closed";
  const url = nextUrl.clone();
  url.pathname = `/events/${id}/live`;
  // The live page can be asked for by its own address too. `next start -H 127.0.0.1` does so for
  // every rewrite: Next takes this machine for another one and sends itself a request.
  const response = needsLive && !live ? NextResponse.rewrite(url) : NextResponse.next();
  if (hasTicket) {
    // Whoever has the address has the ticket. A header and not a <meta>, which would come after the
    // first files of the page have been requested.
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

async function hasPhoto(pathname: string): Promise<boolean> {
  if (photoFiles.has(pathname)) return true;
  // Route handlers, with a 404 of their own.
  if (pathname === "/photos/feed" || /^\/photos\/download\/[^/]+$/.test(pathname)) return true;
  const cursor = /^\/photos\/after\/([^/]+)$/.exec(pathname)?.[1];
  if (cursor) return decodeCursor(cursor) !== null;
  const id = pathname.slice("/photos/".length);
  if (!isPhotoId(id)) return false;
  if (!isDatabaseConfigured()) return staticIds.has(id);
  try {
    return await shownPhotos.get(id, () => isShown(id));
  } catch (error) {
    logDatabaseError(error);
    // The page reads the album too, and says what is wrong.
    return true;
  }
}

async function shortLink(request: NextRequest) {
  const segment = request.nextUrl.pathname.slice("/s/".length);
  if (!segment) return NextResponse.redirect(new URL("/", request.url));

  const key = parseKey(segment);
  if (!key || !isDatabaseConfigured()) return notFound(request);
  let link;
  try {
    link = await links.get(key, () => findLink(key));
  } catch (error) {
    logDatabaseError(error);
    return new NextResponse("Liên kết tạm thời chưa mở được. Bạn thử lại sau ít phút nhé.", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "30",
      },
    });
  }
  const target = link && resolveLink(link, request.url);
  if (!target) return notFound(request);

  if (isVisit(request)) {
    // After the response, and a failure is only logged: the visitor is on the way.
    after(() => countClick(key).catch(logDatabaseError));
  }
  // Any link can be edited or expire, and browsers keep a 308 for good unless told otherwise.
  // Visits also have to reach the server to be counted.
  return NextResponse.redirect(target.url, {
    status: target.code,
    headers: { "Cache-Control": "no-store" },
  });
}

/** Someone opening the link: not a crawler, a link preview or a prefetch. */
function isVisit(request: NextRequest) {
  if (request.method !== "GET" || userAgent(request).isBot) return false;
  const { headers } = request;
  const purpose = ["sec-purpose", "purpose", "x-purpose", "x-moz"].map((name) => headers.get(name));
  if (/prefetch|preview/i.test(purpose.join())) return false;
  // Next hides its own prefetch headers from the proxy, but the browser marks those as fetches.
  const destination = headers.get("sec-fetch-dest");
  return !destination || destination === "document";
}

export const config = {
  matcher: ["/blog/:slug+", "/events/:id", "/events/:id/live", "/photos/:path+", "/s", "/s/:key"],
};
