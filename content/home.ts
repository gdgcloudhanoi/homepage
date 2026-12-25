// The new home page (HOMEPAGE-PLAN.md, section 3, layout A). Vietnamese only.
// Wording that does not come from the plan or the old site was written for this page.
import type { Faq, Link, Stat } from "./types";

export const notice: Link = { label: "Xem lại DevFest Cloud Hanoi 2026", href: "/photos" };

export const hero = {
  badge: "Từ 2019",
  title: "Cộng đồng Google Cloud tại Hà Nội",
  description:
    "Cộng đồng phi lợi nhuận, độc lập của các lập trình viên Google Cloud tại Hà Nội. Đơn vị tổ chức DevFest Cloud Hanoi, #QuanQuanGCP và Build with AI.",
  cta: { label: "Tham gia cộng đồng", href: "https://gdg.community.dev/gdg-cloud-hanoi/" },
};

export const stats: Stat[] = [
  { value: "7", label: "Mùa DevFest Cloud" },
  { value: "80+", label: "Sự kiện cộng đồng từ 2019" },
  { value: "15.000+", label: "Thành viên & người theo dõi" },
];

export const eventsSection = {
  title: "Sự kiện",
  items: [
    { year: "2026", name: "DevFest Cloud Hanoi 2026", href: "/events/devfest-cloud-2026" },
    { year: "2025", name: "Build with AI Cloud Hanoi 2025", href: "/events/bwai-cloud-2025" },
    { year: "2024", name: "DevFest Cloud Hanoi 2024", href: "/events/devfest-cloud-2024" },
  ],
};

export const blogSection = { title: "Blog" };

export const about = {
  title: "GDG Cloud Hanoi là gì?",
  paragraphs: [
    "GDG Cloud Hanoi là một Google Developer Group (GDG): cộng đồng phi lợi nhuận, độc lập của những người làm Cloud tại Hà Nội, hoạt động từ 2019.",
    "Cộng đồng tổ chức DevFest Cloud Hanoi, #QuanQuanGCP và Build with AI.",
  ],
};

export const faqSection: { title: string; items: Faq[] } = {
  title: "Câu hỏi thường gặp",
  items: [
    {
      question: "Làm sao để tham gia cộng đồng?",
      answer:
        "Tham gia GDG Cloud Hanoi trên trang gdg.community.dev/gdg-cloud-hanoi, và theo dõi chúng mình trên Facebook và LinkedIn.",
    },
    {
      question: "Tôi không phải lập trình viên, có tham gia được không?",
      answer:
        "Được. DevFest Cloud Hanoi dành cho sinh viên, lập trình viên, kỹ sư Cloud/DevOps, Data/ML và bất kỳ ai quan tâm đến Google Cloud và AI.",
    },
    {
      question: "Tìm ảnh sự kiện ở đâu?",
      answer: "Ảnh DevFest Cloud Hanoi 2026 có tại trang gdgcloudhanoi.dev/photos.",
    },
    {
      question: "Liên hệ ban tổ chức bằng cách nào?",
      answer: "Gửi email tới hello@gdgcloudhanoi.dev hoặc nhắn qua Telegram t.me/GDGCloudHanoi.",
    },
  ],
};

export const legal = "GDG Cloud Hanoi";
