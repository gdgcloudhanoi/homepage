// The photo pages. Only the 20 pinned photos are here for now, so the introduction names their
// event instead of every event of the old album.
import type { Link } from "./types";

export const photosPage = {
  path: "/photos",
  title: "Ảnh sự kiện",
  description: "Khoảnh khắc chọn lọc tại DevFest Cloud Hanoi 2026 cùng GDG Cloud Hanoi.",
};

export const photosNotice: Link = {
  label: "Xây dựng ứng dụng tìm kiếm ảnh chụp bằng khuôn mặt với Mediapipe và Firebase",
  href: "/blog/xay-dung-ung-dung-tim-kiem-anh-chup-bang-khuon-mat-voi-mediapip-va-firebase",
};
