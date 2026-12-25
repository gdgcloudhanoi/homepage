// Facts shared by every page.
import type { ImageAsset, Link, SocialLink } from "./types";

export const site = {
  name: "GDG Cloud Hanoi",
  url: "https://gdgcloudhanoi.dev",
  description:
    "Cộng đồng phi lợi nhuận, độc lập của các lập trình viên Google Cloud tại Hà Nội từ 2019. Đơn vị tổ chức DevFest Cloud Hanoi, #QuanQuanGCP và Build with AI.",
  email: "hello@gdgcloudhanoi.dev",
  telegram: "https://t.me/GDGCloudHanoi/1",
  community: "https://gdg.community.dev/gdg-cloud-hanoi/",
  twitterHandle: "@GDGCloudHanoi",
  ogImage: "/opengraph-image.jpg",
};

export const logo: ImageAsset = {
  src: "/gdgcloudhanoi.png",
  width: 3646,
  height: 759,
  alt: "GDG Cloud Hanoi - Logo",
};

export const headerSocials: SocialLink[] = [
  { network: "github", href: "https://github.com/gdgcloudhanoi" },
  { network: "facebook", href: "https://www.facebook.com/GDGCloudHanoi" },
  { network: "instagram", href: "https://www.instagram.com/gdg.cloudhanoi/" },
  { network: "linkedin", href: "https://www.linkedin.com/company/gdgcloudhanoi" },
  { network: "x", href: "https://x.com/GDGCloudHanoi" },
];

// `meta` is the bracketed count after the label, hidden on phones.
export const footerLinks: (Link & { meta?: string })[] = [
  { label: "GitHub", href: "https://github.com/gdgcloudhanoi" },
  { label: "Facebook", href: "https://www.facebook.com/GDGCloudHanoi" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/gdgcloudhanoi" },
  { label: "Bevy", href: "https://gdg.community.dev/gdg-cloud-hanoi/", meta: "[8K]" },
];
