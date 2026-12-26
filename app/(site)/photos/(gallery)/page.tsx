import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { photosPage } from "@/content/photos";
import { site } from "@/content/site";
import { getAlbumPage, ifAvailable, isFullAlbum } from "@/lib/album";
import { breadcrumbs } from "@/lib/structured-data";

import { PhotoOverlay } from "./photo-overlay";

// See the note in layout.tsx; the page has to opt out too.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { path, title } = photosPage;
  const description = photosPage.description(await isFullAlbum());
  const album = await ifAvailable(getAlbumPage());
  return {
    title,
    description,
    alternates: { canonical: path },
    // The page then only says that the album is away.
    robots: album ? undefined : { index: false },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "vi_VN",
      url: path,
      title,
      description,
      // Setting openGraph here drops the inherited app/opengraph-image.jpg.
      images: [{ url: site.ogImage, width: 1200, height: 630, alt: title }],
    },
  };
}

// The grid is in layout.tsx. A tile opens the viewer without leaving this page.
export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbs(
          { name: "Trang chủ", path: "/" },
          { name: photosPage.title, path: photosPage.path },
        )}
      />
      <PhotoOverlay />
    </>
  );
}
