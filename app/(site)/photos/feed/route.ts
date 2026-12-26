import type { NextRequest } from "next/server";

import { getAlbumPage, isAlbumCursor } from "@/lib/album";

/** The next tiles of the album, as an AlbumPage. A GET, so that the CDN and the browser keep it. */
export async function GET(request: NextRequest) {
  const after = request.nextUrl.searchParams.get("after");
  if (after === null || !isAlbumCursor(after)) {
    return Response.json({ error: "Invalid cursor" }, { status: 400 });
  }
  try {
    return Response.json(await getAlbumPage(after), {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=60" },
    });
  } catch {
    // Next has logged the reason.
    return Response.json(
      { error: "Temporarily unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "30" } },
    );
  }
}
