import type { Metadata } from "next";

import { photosPage } from "@/content/photos";
import { site } from "@/content/site";
import { isFullAlbum } from "@/lib/album";

import { PhotoOverlay } from "./photo-overlay";

// See the note in layout.tsx; the page has to opt out too.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { path, title } = photosPage;
  const description = photosPage.description(await isFullAlbum());
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "vi_VN",
      url: path,
      title,
      description,
      // Setting openGraph here drops the inherited app/opengraph-image.jpg.
      images: [{ url: site.ogImage, width: 1200, height: 630 }],
    },
  };
}

// The grid is in layout.tsx. A tile opens the viewer without leaving this page.
export default function Page() {
  return <PhotoOverlay />;
}
