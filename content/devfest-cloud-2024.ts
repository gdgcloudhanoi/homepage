// Copied from the old /events/devfest-cloud-2024 page. English only.
// Section navigation labels are in messages/en.json under devfestCloud2024.
import type { Link, SocialLink, Stat } from "./types";

export const devfestCloud2024 = {
  path: "/events/devfest-cloud-2024",
  locale: "en",
  meta: {
    title: "DevFest Cloud Hanoi 2024 | GDG Cloud Hanoi",
    description: "Event by GDG Cloud Hanoi",
    ogImage: "/devfest-cloud-2024/opengraph-image.jpg",
    icon: "/devfest-cloud-2024/icon.svg",
  },
  logo: { src: "/devfest-cloud-2024/logos/logo_colorful.png", alt: "GDG Cloud Hanoi" },
  banner: {
    desktop: "/devfest-cloud-2024/banner/banner.svg",
    mobile: "/devfest-cloud-2024/banner/banner_mobile.svg",
    alt: "Google Cloud DevFest 2024",
  },
  decorations: [
    "/devfest-cloud-2024/icons/code.svg",
    "/devfest-cloud-2024/icons/sharp.svg",
    "/devfest-cloud-2024/icons/snow.svg",
  ],
  about: {
    title: "About",
    text: "Google Cloud DevFest Hanoi is one of the top tech events for developers in Hanoi, Vietnam. After four successful seasons, Google Cloud DevFest Hanoi 2024 is returning with a fresh format and many exciting activities that you won’t want to miss. Through in-depth discussions and hands-on workshops, you’ll have the opportunity to dive deep into topics such as Cloud Computing, AI and Data. Join us now!",
    stats: [
    {"value": "500+", "label": "Attendees"},
    {"value": "9", "label": "Sessions"},
    {"value": "5", "label": "Sponsorship\npartners"},
    {"value": "10", "label": "Tech experts\n(Googlers, GDEs)"},
  ] satisfies Stat[],
  },
  venue: {
    name: "Hotel du Parc HaNoi",
    time: "9:00 ~ 17:30, Nov 30",
    address: "84 P. Trần Nhân Tông, Nguyễn Du, Hai Bà Trưng, Hà Nội",
    mapUrl: "https://maps.app.goo.gl/2xd7ihaHqDyiQrkr6",
    latitude: 21.017830590027167,
    longitude: 105.84193181415745,
    zoom: 18,
    markerIcon: "/devfest-cloud-2024/icons/marker.svg",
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
  // The agenda exists only as these two pictures.
  agenda: {
    desktop: { src: "/devfest-cloud-2024/agenda.png", width: 3840, height: 4122 },
    mobile: { src: "/devfest-cloud-2024/agenda_mobile.png", width: 1456, height: 8146 },
  },
  // The form was display only: registration is closed.
  register: {
    title: "Register for Event Ticket",
    subtitle: "Don't miss out on this opportunity to be part of an exciting event!",
    closedLabel: "Registration closed",
  },
  galleryTitle: "Gallery",
  gallery: [
    "/devfest-cloud-2024/gallery/1.jpg",
    "/devfest-cloud-2024/gallery/10.jpg",
    "/devfest-cloud-2024/gallery/12.jpg",
    "/devfest-cloud-2024/gallery/4.jpg",
    "/devfest-cloud-2024/gallery/5.jpg",
    "/devfest-cloud-2024/gallery/9.jpg",
    "/devfest-cloud-2024/gallery/3.jpg",
    "/devfest-cloud-2024/gallery/11.jpg",
    "/devfest-cloud-2024/gallery/7.jpg",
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
  footer: {
    socials: [
    {"network": "facebook", "href": "https://www.facebook.com/GDGCloudHanoi"},
    {"network": "linkedin", "href": "https://www.linkedin.com/company/gdgcloudhanoi"},
    {"network": "x", "href": "https://x.com/GDGCloudHanoi"},
    {"network": "instagram", "href": "https://www.instagram.com/gdg.cloudhanoi/"},
    {"network": "youtube", "href": "https://www.youtube.com/@GDGCloudHanoi"},
  ] satisfies SocialLink[],
    linkGroups: [
    {
      category: "About",
      links: [
        { label: "GDG Cloud Hanoi", href: "https://gdgcloudhanoi.dev/" },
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
        { label: "Facebook", href: "https://www.facebook.com/GDGCloudHanoi" },
        { label: "Email", href: "mailto:hello@gdgcloudhanoi.dev" },
      ],
    },
  ] satisfies { category: string; links: Link[] }[],
    copyright: "© 2024 All rights reserved.",
  },
};
