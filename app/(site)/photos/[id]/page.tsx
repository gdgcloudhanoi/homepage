import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { site } from "@/content/site";

import { galleryPhotos } from "../gallery-photos";
import { photoTitle } from "../photo-title";

// See the note in ../layout.tsx; the page has to opt out too.
export const instant = false;

// proxy.ts answers 404 for every other id.
export function generateStaticParams() {
  return galleryPhotos.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/photos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const photo = galleryPhotos.find((photo) => photo.id === id);
  if (!photo) notFound();
  const title = photoTitle(photo);
  const description = `${photo.alt}. Ảnh sự kiện của ${site.name}, chụp lúc ${photo.caption}.`;

  // Through the image optimizer: smaller, and JPEG for crawlers that don't accept WebP.
  // 1200 and 828 are widths it allows.
  const width = photo.width > photo.height ? 1200 : 828;
  const image = `/_next/image?url=${encodeURIComponent(photo.src)}&w=${width}&q=75`;

  return {
    title,
    description,
    alternates: { canonical: photo.href },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "vi_VN",
      url: photo.href,
      title,
      description,
      images: [
        {
          url: image,
          width,
          height: Math.round((width * photo.height) / photo.width),
          alt: photo.alt,
        },
      ],
    },
  };
}

// The gallery with this photo open is in ../layout.tsx.
export default function Page() {
  return null;
}
