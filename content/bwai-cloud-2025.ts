// Build with AI Cloud Hanoi 2025. Translated copy is in messages/*.json under bwaiCloud2025.
export const bwaiCloud2025 = {
  paths: { en: "/events/bwai-cloud-2025", vi: "/events/bwai-cloud-2025/vi" },
  meta: {
    title: "Build with AI Cloud Hanoi 2025",
    description: "By GDG Cloud Hanoi",
    keywords: ["AI", "Cloud", "GDG", "Hanoi", "Google"],
    ogImage: "/bwai-cloud-2025/preview.jpg",
    icon: "/bwai-cloud-2025/icon.jpg",
  },
  // The event banner, which carries the date.
  banner: {
    src: "/bwai-cloud-2025/preview.jpg",
    width: 2500,
    height: 1500,
    alt: {
      en: "Build with AI Cloud Hanoi, Google Developer Groups, April 05, 2025",
      vi: "Build with AI Cloud Hanoi, Google Developer Groups, ngày 05/04/2025",
    },
  },
  // Local time in Hanoi.
  date: "2025-04-05",
  time: "08:30 - 12:00 (GMT+7)",
  /** For search engines. The place is not known. */
  startsAt: "2025-04-05T08:30:00+07:00",
  // Shown in this order. They are from Build with AI 2024 (see the screen and the standees), and the
  // old page used them to open the 2025 one.
  featured: [
    {
      src: "/bwai-cloud-2025/featured/featured_1.jpg",
      alt: {
        en: "Group photo of attendees below a Build with AI 2024 screen",
        vi: "Ảnh tập thể người tham dự dưới màn hình Build with AI 2024",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_2.jpg",
      alt: {
        en: "Attendees with laptops raising their hands",
        vi: "Người tham dự ngồi trước laptop đang giơ tay",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_3.jpg",
      alt: {
        en: "Two helpers leaning in to assist attendees at their laptops",
        vi: "Hai người hỗ trợ cúi xuống giúp người tham dự làm trên laptop",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_4.jpg",
      alt: {
        en: "A speaker on stage next to a slide about generative AI",
        vi: "Diễn giả trên sân khấu cạnh slide về AI tạo sinh",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_5.jpg",
      alt: {
        en: "Two presenters at a table under a slide about signing in to Google Cloud",
        vi: "Hai người trình bày ngồi ở bàn, dưới slide hướng dẫn đăng nhập Google Cloud",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_6.jpg",
      alt: {
        en: "A speaker presenting a diagram of generative AI tools",
        vi: "Diễn giả trình bày sơ đồ các công cụ AI tạo sinh",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_7.jpg",
      alt: {
        en: "Attendees working on laptops at long tables",
        vi: "Người tham dự làm việc trên laptop bên những dãy bàn dài",
      },
    },
    {
      src: "/bwai-cloud-2025/featured/featured_8.jpg",
      alt: {
        en: "A group holding cards in front of the Build with AI backdrop",
        vi: "Một nhóm cầm thẻ chụp trước phông Build with AI",
      },
    },
  ],
  // The videos below answer 403 to the public, so no page shows them yet (see bwai-page.tsx).
  recapVideo: {
    // DASH manifest in the old site's Storage bucket. The bucket denies public reads (403 on 2026-12-25).
    src: "https://storage.googleapis.com/gdg-cloud-hanoi/videos/recap/manifest.mpd",
    poster: "/bwai-cloud-2025/preview.jpg",
    alt: "Recap video",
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
