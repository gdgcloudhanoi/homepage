// The photo pages. The introduction is the one of the old site. Without a database only the 20
// photos of DevFest 2026 are here, so it names their event alone.
import type { Link } from "./types";

type Intro = {
  /** Each is set in bold, with commas between them. */
  events: string[];
  before: string;
  after: string;
};

const intros: Record<"full" | "selected", Intro> = {
  full: {
    before: "Khoảnh khắc tại ",
    events: [
      "DevFest Cloud Hanoi",
      "Build with AI Cloud Hanoi",
      "Google Cloud Next Extended Cloud Hanoi",
      "Google I/O Extended Cloud Hanoi",
    ],
    after: " và nhiều sự kiện khác cùng ",
  },
  selected: {
    before: "Khoảnh khắc chọn lọc tại ",
    events: ["DevFest Cloud Hanoi 2026"],
    after: " cùng ",
  },
};

export const photosPage = {
  path: "/photos",
  title: "Ảnh sự kiện",
  organizer: "GDG Cloud Hanoi",
  intro: (isFull: boolean) => intros[isFull ? "full" : "selected"],
  description(isFull: boolean) {
    const { before, events, after } = this.intro(isFull);
    return `${before}${events.join(", ")}${after}${this.organizer}.`;
  },
};

export const photosNotice: Link = {
  label: "Xây dựng ứng dụng tìm kiếm ảnh chụp bằng khuôn mặt với Mediapipe và Firebase",
  href: "/blog/xay-dung-ung-dung-tim-kiem-anh-chup-bang-khuon-mat-voi-mediapip-va-firebase",
};

/** Title of a photo's page, or of the album without one. Photos of the same minute are common. */
export function photoTitle(photo?: { caption?: string; alt?: string; isDescribed?: boolean }) {
  const title = photo?.caption ? `Ảnh ${photo.caption}` : photosPage.title;
  return photo?.isDescribed ? `${photo.alt} | ${title}` : title;
}
