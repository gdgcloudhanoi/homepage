// Copied from the old /events/devfest-cloud-2024 page. English only.
// Section navigation labels are in messages/en.json under devfestCloud2024.
// The event is over: sentences that invited people to join were put in the past tense or removed.
import type { AgendaItem } from "../components/ui/agenda";
import type { Link, SocialLink, Stat } from "./types";

// The times of the two agenda pictures, in 24-hour form. Names and titles are spelled as printed.
const talk = (start: string, end: string, title: string, name?: string, role?: string): AgendaItem => ({
  start,
  end,
  title,
  speaker: name ? { name, role } : undefined,
});

export const devfestCloud2024 = {
  path: "/events/devfest-cloud-2024",
  locale: "en",
  name: "DevFest Cloud Hanoi 2024",
  meta: {
    title: "DevFest Cloud Hanoi 2024 | GDG Cloud Hanoi",
    description: "Event by GDG Cloud Hanoi",
    ogImage: "/devfest-cloud-2024/opengraph-image.jpg",
    icon: "/devfest-cloud-2024/icon.svg",
  },
  banner: {
    desktop: { src: "/devfest-cloud-2024/banner/banner.svg", width: 1580, height: 820 },
    mobile: { src: "/devfest-cloud-2024/banner/banner_mobile.svg", width: 1700, height: 1150 },
    alt: "Google Cloud DevFest 2024",
  },
  about: {
    title: "About",
    text: "Google Cloud DevFest Hanoi is one of the top tech events for developers in Hanoi, Vietnam. After four successful seasons, Google Cloud DevFest Hanoi 2024 returned with a fresh format and many exciting activities. Through in-depth discussions and hands-on workshops, attendees had the opportunity to dive deep into topics such as Cloud Computing, AI and Data.",
    stats: [
    {"value": "500+", "label": "Attendees"},
    {"value": "9", "label": "Sessions"},
    {"value": "5", "label": "Sponsorship\npartners"},
    {"value": "10", "label": "Tech experts\n(Googlers, GDEs)"},
  ] satisfies Stat[],
  },
  venueTitle: "Venue",
  /** `venue.time`, for search engines. */
  startsAt: "2024-11-30T09:00:00+07:00",
  endsAt: "2024-11-30T17:30:00+07:00",
  venue: {
    name: "Hotel du Parc HaNoi",
    time: "9:00 ~ 17:30, Nov 30",
    address: "84 P. Trần Nhân Tông, Nguyễn Du, Hai Bà Trưng, Hà Nội",
    mapUrl: "https://maps.app.goo.gl/2xd7ihaHqDyiQrkr6",
    mapLabel: "Google Maps",
  },
  speakersTitle: "Speakers",
  speakers: [
    {
      name: "Nhi Nguyễn",
      title: "Community Manager\n@ Google Developer Relations SEA",
      photo: "/devfest-cloud-2024/speakers/nhi_nguyen.png",
    },
    {
      name: "Võ Tự Đức",
      title: "CEO @ 2VO\nGoogle Developer Expert @ Google Workspace",
      photo: "/devfest-cloud-2024/speakers/vo_tu_duc.png",
    },
    {
      name: "Tú Phạm",
      title: "CEO @ AdFlex\nGoogle Developer Expert @ Google Cloud Platform",
      photo: "/devfest-cloud-2024/speakers/tu_pham.png",
    },
    {
      name: "Trường Nguyễn",
      title:
        "Founder @ GDG Cloud Hanoi\nGoogle Developer Expert @ Google Cloud Platform",
      photo: "/devfest-cloud-2024/speakers/truong_nguyen.png",
    },
    {
      name: "Hoan Lê",
      title: "Director of Corporate Customer @ Cloud Ace",
      photo: "/devfest-cloud-2024/speakers/hoan_le.png",
    },
    {
      name: "Nguyễn Xuân Hà",
      title: "Data Analytics Specialist Lead @ Google Cloud Vietnam",
      photo: "/devfest-cloud-2024/speakers/nguyen_xuan_ha.png",
    },
    {
      name: "Huy Đặng",
      title:
        "Co-Lead @ GDG Cloud Hanoi\nGoogle Developer Expert @ Google Cloud Platform",
      photo: "/devfest-cloud-2024/speakers/huy_dang.png",
    },
    {
      name: "Tuấn Vũ",
      title: "Solution Architect @ Cloud AZ",
      photo: "/devfest-cloud-2024/speakers/tuan_vu.png",
    },
    {
      name: "Tăng Trần",
      title: "Cloud Engineer @ BIDV",
      photo: "/devfest-cloud-2024/speakers/tang_tran.png",
    },
    {
      name: "Trần Minh Tú",
      title: "Data Scientist AAI-DnA @ Techcombank",
      photo: "/devfest-cloud-2024/speakers/tran_minh_tu.png",
    },
    {
      name: "Thái Hồ",
      title: "Solution Consultant Presales @ CMC Telecom",
      photo: "/devfest-cloud-2024/speakers/thai_ho.png",
    },
    {
      name: "Violet Đặng",
      title: "Customer Engineer @ Google",
      photo: "/devfest-cloud-2024/speakers/violet_dang.png",
    },
    {
      name: "Lê Thị Bích Thuận",
      title: "Udemy Instructor Founder & CEO @ UDECAREER",
      photo: "/devfest-cloud-2024/speakers/le_thi_bich_thuan.png",
    },
    {
      name: "Cleo Credo",
      title: "Digital MSME Engineering Lead Google Developer Expert @ Firebase",
      photo: "/devfest-cloud-2024/speakers/cleo.png",
    },
    {
      name: "Vũ Minh Hoàng",
      title:
        "Senior Data Scientist @ Viettel Solutions\nLecturer @ Thang Long University",
      photo: "/devfest-cloud-2024/speakers/vu_minh_hoang.png",
    },
  ],
  agendaTitle: "Agenda",
  agendaColumns: { time: "Time", session: "Session", speaker: "Speaker" },
  agenda: [
    {
      title: "Morning session",
      subtitle: "Leader Gathering",
      items: [
        talk("09:00", "09:10", "Rising together with community", "Nhi Nguyen", "Google"),
        talk("09:10", "09:30", "Supercharge Your Workflow: Google Gemini for GitHub Code Review", "Truong Nguyen", "GDG Cloud Hanoi"),
        talk("09:30", "09:50", 'Multimodal Search: "LLMs with vision" change businesses', "Tu Pham", "AdFlex"),
        talk("09:50", "10:10", "Fine tuning your model with Vertex AI", "Huy Dang", "GDG Cloud Hanoi"),
        talk("10:10", "10:30", "Transforming Feedback into Action", "Vo Tu Duc", "2VO"),
        talk("10:30", "10:45", "Share the opportunities of Public Cloud market", "Hoan Le", "Cloud Ace"),
        talk("10:45", "11:00", "Cloud Center of Excellence (CCoE)", "Tang Tran", "BIDV"),
        talk("11:00", "11:15", "Landing Zone - Standardized Architecture Helps Organize and Manage Environments on GCP", "Tuan Vu", "Cloud AZ"),
        talk("11:15", "11:30", "Transforming Retail through Data & AI: Unlocking Customer Insights with Google Cloud", "Nguyen Xuan Ha", "Google Cloud"),
        talk("11:30", "11:45", "Cutting to the chase with warm-start contextual bandits", "Tran Minh Tu", "Techcombank"),
        talk("11:45", "12:00", "AppSheet: The secret to digitalizing internal processes", "Thai Ho", "CMC Telecom"),
      ],
    },
    {
      title: "Afternoon session",
      subtitle: "Tech Conference",
      items: [
        talk("14:00", "14:10", "Core Partner Introduction & Opening", "Dr. Do Trung Anh", "PTIT"),
        talk("14:10", "14:20", "Recap DevFest 2024", "Nhi Nguyen", "Google"),
        talk("14:20", "14:50", "Idea to Impact: How Google build with Gemini", "Violet Dang", "Google"),
        talk("14:50", "15:20", "Reskilling and Upskilling in the Age of AI", "Le Thi Bich Thuan", "UDECAREER"),
        talk("15:20", "15:50", "Tea break & Networking"),
        talk("15:50", "16:20", "SQL on Firebase: Getting to know Data Connect", "Cleo Credo", "Security Bank"),
        talk("16:20", "16:50", "GenAI in Music Production", "Vu Minh Hoang", "Viettel Solutions"),
        talk("16:50", "17:10", "Closing & Photo time"),
      ],
    },
  ],
  // Registration is closed; the old form never submitted.
  register: {
    closedLabel: "Registration closed",
  },
  galleryTitle: "Gallery",
  // These are photos of the 2023 edition, as on the old page.
  galleryCaption: "DevFest Cloud Hanoi 2023",
  gallery: [
    { src: "/devfest-cloud-2024/gallery/1.jpg", alt: "The GDG Cloud Hanoi logo sculpture on a stand beside the stage" },
    { src: "/devfest-cloud-2024/gallery/10.jpg", alt: "Attendees seated in a wood-panelled auditorium" },
    { src: "/devfest-cloud-2024/gallery/12.jpg", alt: "Attendees listening from their seats, one with a laptop on their lap" },
    { src: "/devfest-cloud-2024/gallery/4.jpg", alt: "Leaflets and stickers laid out on a table next to a QR code" },
    { src: "/devfest-cloud-2024/gallery/5.jpg", alt: "Attendees near a booth, one taking a photo of a screen with a phone" },
    { src: "/devfest-cloud-2024/gallery/9.jpg", alt: "Group photo on stage in front of the Google Cloud @devfest Hanoi 2023 screen" },
    { src: "/devfest-cloud-2024/gallery/3.jpg", alt: "Six people, some holding gift bags, in front of the Google Cloud @devfest Hanoi 2023 screen" },
    { src: "/devfest-cloud-2024/gallery/11.jpg", alt: "Attendees around a booth table with stickers and leaflets, one reaching across it" },
    { src: "/devfest-cloud-2024/gallery/7.jpg", alt: "A crowded booth area with attendees around the tables" },
  ],
  teamTitle: "Core Team",
  team: [
    {
      name: "Truong Nguyen",
      photo: "/devfest-cloud-2024/teams/truong_nguyen.webp",
      role: "GDE / Lead",
      socialLinks: [
        "https://www.facebook.com/haitruong.bkhn",
        "https://twitter.com/truongnh92",
        "https://www.linkedin.com/in/truongnh1992/",
      ],
    },
    {
      name: "Huy Dang",
      photo: "/devfest-cloud-2024/teams/huy_dang.webp",
      role: "GDE / Co-Lead",
      socialLinks: [
        "https://www.facebook.com/dangduchuy1995",
        "https://twitter.com/Huyng68437057",
        "https://www.linkedin.com/in/huy-%C4%91%E1%BA%B7ng-b78963177/",
      ],
    },
    {
      name: "Amy Le",
      photo: "/devfest-cloud-2024/teams/amy_le.webp",
      role: "Partnership Lead",
      socialLinks: [
        "https://www.facebook.com/miu.espresso.1/",
        "https://www.linkedin.com/in/lethaomy/",
      ],
    },
    {
      name: "Minh Pham",
      photo: "/devfest-cloud-2024/teams/minh_pham.webp",
      role: "Design Lead",
      socialLinks: [
        "https://www.facebook.com/minhmasi17",
        "https://www.linkedin.com/in/minhptn01/",
      ],
    },
    {
      name: "Minh Quang",
      photo: "/devfest-cloud-2024/teams/nvqm.webp",
      role: "Team Tech",
      socialLinks: ["https://www.linkedin.com/in/quangminhnv/"],
    },
    {
      name: "Kim Ung",
      photo: "/devfest-cloud-2024/teams/kim_ung.webp",
      role: "Partnership & Operation Team",
      socialLinks: [
        "https://www.facebook.com/kistenchan/",
        "https://www.linkedin.com/in/kim-ung/",
      ],
    },
    {
      name: "Son Tran",
      photo: "/devfest-cloud-2024/teams/sownt.webp",
      role: "Tech Lead",
      socialLinks: [
        "https://www.facebook.com/thaison181/",
        "https://x.com/sowntt",
        "https://www.linkedin.com/in/sownt/",
      ],
    },
    {
      name: "My Hoa",
      photo: "/devfest-cloud-2024/teams/ltmh.webp",
      role: "PR Lead",
      socialLinks: [
        "https://www.facebook.com/huu.ngaan",
        "https://linkedin.com/in/huungan",
      ],
    },
    {
      name: "Hà Phạm",
      photo: "/devfest-cloud-2024/teams/ha_pham.webp",
      role: "Operation Lead",
      socialLinks: [],
    },
    {
      name: "Luong PH",
      photo: "/devfest-cloud-2024/teams/luong.jpeg",
      role: "Media Lead",
      socialLinks: ["https://www.linkedin.com/in/luongph151/"],
    },
  ],
  // Only what the shared footer does not already link to.
  footer: {
    socials: [
    {"network": "x", "href": "https://x.com/GDGCloudHanoi"},
    {"network": "instagram", "href": "https://www.instagram.com/gdg.cloudhanoi/"},
    {"network": "youtube", "href": "https://www.youtube.com/@GDGCloudHanoi"},
  ] satisfies SocialLink[],
    linkGroups: [
    {
      category: "About",
      links: [
        { label: "GDG Cloud Hanoi", href: "/" },
        { label: "GDG", href: "https://developers.google.com/community/gdg" },
        {
          label: "DevFest",
          href: "https://developers.google.com/community/devfest",
        },
      ],
    },
    {
      category: "Support",
      links: [
        { label: "Email", href: "mailto:hello@gdgcloudhanoi.dev" },
      ],
    },
  ] satisfies { category: string; links: Link[] }[],
  },
};
