import type { Metadata } from "next";

import { photosPage } from "@/content/photos";
import { site } from "@/content/site";

const { path, title, description } = photosPage;

export const metadata: Metadata = {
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

// The gallery is in layout.tsx.
export default function Page() {
  return null;
}
