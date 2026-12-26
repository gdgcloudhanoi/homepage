import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { photosPage, photoTitle } from "@/content/photos";
import { site } from "@/content/site";
import { getAlbumTile, ifAvailable } from "@/lib/album";
import { findPhoto, type GalleryPhoto, isResizable, toGalleryPhoto } from "@/lib/gallery";

import { PhotoOverlay } from "../photo-overlay";

// See the note in ../layout.tsx; the page has to opt out too.
export const instant = false;

/**
 * The tile of a public photo, or null when the album is not available. proxy.ts has answered 404
 * for other ids, except for one that was hidden within the last minute.
 */
async function loadTile(id: string): Promise<GalleryPhoto | null> {
  const found = await ifAvailable(getAlbumTile(id).then((tile) => tile ?? notFound()));
  return found && toGalleryPhoto(found);
}

/** The large copy. Through the image optimizer if it may: smaller, and JPEG for those who need it. */
function shareImage({ src, width, height, alt }: GalleryPhoto) {
  if (!isResizable(src)) return { url: src, width, height, alt };
  // 1200 and 828 are widths it allows.
  const drawn = width > height ? 1200 : 828;
  return {
    url: `/_next/image?url=${encodeURIComponent(src)}&w=${drawn}&q=75`,
    width: drawn,
    height: Math.round((drawn * height) / width),
    alt,
  };
}

export async function generateMetadata({ params }: PageProps<"/photos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const tile = await loadTile(id);
  // The tile shows the cover of a group, and the address may be that of another photo in it.
  const photo = tile && findPhoto([tile], id);
  if (!photo) return { title: photosPage.title, robots: { index: false } };

  const title = photoTitle(photo);
  const { alt, caption, href } = photo;
  const about = `Ảnh sự kiện của ${site.name}${caption ? `, chụp lúc ${caption}` : ""}.`;
  // An alt that only repeats the time adds nothing.
  const description = photo.isDescribed ? `${alt}. ${about}` : about;

  return {
    title,
    description,
    alternates: { canonical: href },
    // Thousands of pages that differ in nothing but the time are of no use to a search engine.
    robots: photo.isDescribed ? undefined : { index: false },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "vi_VN",
      url: href,
      title,
      description,
      images: [shareImage(photo)],
    },
  };
}

// The gallery behind the photo is in ../layout.tsx.
export default async function Page({ params }: PageProps<"/photos/[id]">) {
  const tile = await loadTile((await params).id);
  return <PhotoOverlay tile={tile ?? undefined} failed={!tile} />;
}
