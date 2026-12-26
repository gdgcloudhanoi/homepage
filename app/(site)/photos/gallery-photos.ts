import { photosPage } from "@/content/photos";
import { photos } from "@/lib/photos";

const capturedAtFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  /** When it was taken, such as "17:22 31/10/2026". */
  caption: string;
  href: string;
  position?: string;
  downloadUrl: string;
};

export const galleryPhotos: readonly GalleryPhoto[] = photos.map(
  ({ id, src, width, height, alt, capturedAt }) => ({
    id,
    src,
    alt: alt.vi,
    width,
    height,
    caption: capturedAtFormat.format(new Date(capturedAt)),
    href: `${photosPage.path}/${id}`,
    // Tiles crop portrait photos the most: keep the upper part, where the faces are.
    position: height > width ? "50% 25%" : undefined,
    downloadUrl: src,
  }),
);
