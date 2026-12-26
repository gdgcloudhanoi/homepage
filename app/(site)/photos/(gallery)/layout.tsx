import { NoticeBar } from "@/components/ui/notice-bar";
import { Section } from "@/components/ui/section";
import { photosNotice, photosPage } from "@/content/photos";
import { countAlbumPhotos, getAlbumPage, ifAvailable, isFullAlbum } from "@/lib/album";
import Link from "next/link";

import { PhotosBreadcrumb } from "../breadcrumb";
import { AlbumProvider } from "./album";
import { PhotoGrid } from "./photo-grid";
import { Unavailable } from "./unavailable";

// /photos and /photos/<id> are the same gallery, so it lives here and stays mounted when a photo
// opens or closes. The pages add their metadata and the viewer.
//
// Everything is rendered in one piece when the page is requested. React would send the content of
// a Suspense boundary as a hidden chunk that only JavaScript puts in place, and the photos have to
// show without it. The album comes from a cache in memory, so there is little to wait for.
export const instant = false;

const number = new Intl.NumberFormat("vi-VN");

export default async function GalleryLayout({ children }: LayoutProps<"/photos">) {
  const [first, count, isFull] = await Promise.all([
    ifAvailable(getAlbumPage()),
    ifAvailable(countAlbumPhotos()),
    isFullAlbum(),
  ]);
  const { before, events, after } = photosPage.intro(isFull);

  return (
    <AlbumProvider first={first} total={count?.tiles}>
      {children}

      <NoticeBar label={photosNotice.label} href={photosNotice.href} linkComponent={Link} />

      <Section className="border-t-0">
        <PhotosBreadcrumb />
        <h1 className="text-[1.75rem] leading-normal font-bold md:text-display">
          {photosPage.title}
          {count && (
            <span className="font-normal text-muted-foreground">
              {" "}
              [{number.format(count.photos)}]
            </span>
          )}
        </h1>
        <p className="mt-2 max-w-xl text-body">
          {before}
          {events.map((event, index) => (
            <span key={event}>
              {index > 0 && ", "}
              <strong>{event}</strong>
            </span>
          ))}
          {after}
          <strong>{photosPage.organizer}</strong>.
        </p>
      </Section>

      {first ? (
        <section aria-label={photosPage.title} className="border-t border-border">
          <PhotoGrid />
        </section>
      ) : (
        <Unavailable>Chưa mở được album ảnh.</Unavailable>
      )}
    </AlbumProvider>
  );
}
