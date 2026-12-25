// Build with AI Cloud Hanoi 2025. Translated copy is in messages/*.json under bwaiCloud2025.
import type { ImageAsset } from "./types";

export const bwaiCloud2025 = {
  path: "/events/bwai-cloud-2025",
  // Unlike the rest of the site, this page was English unless the cookie said otherwise.
  defaultLocale: "en",
  localeCookie: "NEXT_LOCALE",
  languages: [
    { locale: "en", label: "English" },
    { locale: "vi", label: "Tiếng Việt" },
  ],
  meta: {
    title: "Build with AI Cloud Hanoi 2025",
    description: "By GDG Cloud Hanoi",
    keywords: ["AI", "Cloud", "GDG", "Hanoi", "Google"],
    ogImage: "/bwai-cloud-2025/preview.jpg",
    icon: "/bwai-cloud-2025/icon.jpg",
  },
  logo: {
    src: "/bwai-cloud-2025/gdg_cloud_hanoi.png",
    width: 192,
    height: 60,
    alt: "Logo",
  } satisfies ImageAsset,
  // Eight pictures, shown in random order in the hero.
  featured: Array.from({ length: 8 }, (_, i) => ({
    src: `/bwai-cloud-2025/featured/featured_${i + 1}.jpg`,
    alt: `Feature ${i + 1}`,
  })),
  recapVideo: {
    // DASH manifest in the old site's Storage bucket. The bucket denies public reads (403 on 2026-12-25).
    src: "https://storage.googleapis.com/gdg-cloud-hanoi/videos/recap/manifest.mpd",
    poster: "/bwai-cloud-2025/preview.jpg",
    alt: "Recap video",
  },
  // Local times in `timezone`.
  countdown: {
    timezone: "Asia/Ho_Chi_Minh",
    beforeStart: {
      from: "2025-04-01T00:00:00",
      until: "2025-04-05T08:29:59",
      target: "2025-04-05T08:29:59",
    },
    during: {
      from: "2025-04-05T08:30:00",
      until: "2025-04-05T11:59:59",
      target: "2025-04-05T11:59:59",
    },
    // Vietnamese in both languages on the old page.
    units: { days: "Ngày", hours: "Giờ", minutes: "Phút", seconds: "Giây" },
  },
  faq: {
    creditVideo: {
      // HLS playlist in the old site's Storage bucket. Also 403 for the public.
      src: "https://storage.googleapis.com/gdg-cloud-hanoi/videos/how-to-get-gcp-credit-bwaic-2025/playlist.m3u8",
      poster: "/bwai-cloud-2025/preview.jpg",
    },
    consoleUrl: "https://console.cloud.google.com/",
    billingPath: ["Billing", "Credits"],
    apiKeyUrl: "https://aistudio.google.com/apikey",
    apiKeyImage: { src: "/bwai-cloud-2025/ai_studio.jpg", width: 1280, height: 720 },
    notebookImage: { src: "/bwai-cloud-2025/notebook.jpg", width: 1280, height: 720 },
    email: "hello@gdgcloudhanoi.dev",
    telegramUrl: "https://t.me/GDGCloudHanoi/1",
  },
};
