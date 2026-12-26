import Link from "next/link";

import { NoticeBar } from "@/components/ui/notice-bar";
import { Section } from "@/components/ui/section";
import { photosNotice, photosPage } from "@/content/photos";

import { galleryPhotos } from "./gallery-photos";
import { PhotoGrid, PhotoOverlay } from "./photo-browser";

// /photos and /photos/<id> are the same gallery, so it lives here and stays mounted when a photo
// opens or closes. The pages only add their metadata.
//
// PhotoOverlay reads the address, which a shell shared by all photos cannot know. In a Suspense
// boundary React may send it as a hidden chunk that only JavaScript puts in place, and the photo
// has to show without it. All 20 pages are prerendered, so nothing waits for data.
export const instant = false;

export default function PhotosLayout({ children }: LayoutProps<"/photos">) {
  return (
    <>
      <PhotoOverlay photos={galleryPhotos} />

      <NoticeBar label={photosNotice.label} href={photosNotice.href} linkComponent={Link} />

      <Section className="border-t-0">
        <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
          <Link
            href="/"
            className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Trang chủ
          </Link>
        </nav>
        <h1 className="text-[1.75rem] leading-normal font-bold md:text-display">
          {photosPage.title}{" "}
          <span className="font-normal text-muted-foreground">[{galleryPhotos.length}]</span>
        </h1>
        <p className="mt-2 max-w-xl text-body">
          Khoảnh khắc chọn lọc tại <strong>DevFest Cloud Hanoi 2026</strong> cùng{" "}
          <strong>GDG Cloud Hanoi</strong>.
        </p>
      </Section>

      <section aria-label={photosPage.title} className="border-t border-border">
        <PhotoGrid photos={galleryPhotos} />
      </section>

      {children}
    </>
  );
}
