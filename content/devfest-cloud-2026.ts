// Copied from the old /events/devfest-cloud-2026 page. Vietnamese only.
// The event is over: wording that invited people to register now says registration is closed.
// What changes with the registration is in `registration` at the end.
import type { RegistrationStatus } from "./registration";
import type { Faq, ImageAsset, Link, Stat } from "./types";

export type AgendaItem = {
  start: string;
  end: string;
  title: string;
  kind?: string;
  speaker?: { name: string; role?: string };
};

/** What the page says while people cannot register yet, can, or no longer can. */
export type RegistrationWording = {
  badge: string;
  /** Beside the badge. */
  note?: string;
  /** The label of the link to the form. */
  cta?: string;
  /** Above the form, or in its place. */
  text: string;
  /** The end of the description for search engines. */
  description: string;
  /** The end of the first answer. */
  faq: string;
};

const date = "Thứ Bảy, 31 tháng 10, 2026";
const time = "13:00 - 17:30";
const venue = { name: "Khách sạn Mövenpick Living West Hanoi", address: "21 Duy Tân, Cầu Giấy, Hà Nội" };

export const devfestCloud2026 = {
  path: "/events/devfest-cloud-2026",
  /** `date` and `time`, for search engines. */
  startsAt: "2026-10-31T13:00:00+07:00",
  endsAt: "2026-10-31T17:30:00+07:00",
  venue,
  meta: {
    title: "DevFest Cloud Hanoi 2026",
    description: "Hội nghị Google Cloud và AI thường niên của GDG Cloud Hanoi. 13:00 - 17:30, Thứ Bảy, 31/10/2026 tại Mövenpick Living West Hanoi. Talk, codelab thực hành và networking.",
  },
  notice: {
    label: "Xem lại khoảnh khắc của bạn tại DevFest Cloud Hanoi 2026",
    href: "/photos",
  } satisfies Link,
  hero: {
    title: "Google DevFest Cloud Hanoi 2026",
    subtitle: "Build, Secure, Scale: Developers and Builders in the Agentic Era.",
    facts: [date, time, "Mövenpick Living West Hanoi"],
    image: { src: "/hero-df26.png", width: 683, height: 745, alt: "" } satisfies ImageAsset,
  },
  agendaTitle: "Agenda",
  agendaColumns: { time: "Thời gian", session: "Phiên", speaker: "Diễn giả" },
  agenda: [
    {"start": "12:30", "end": "13:20", "title": "Check-in & Networking"},
    {"start": "13:30", "end": "14:10", "title": "MCP? I Hardly Know Her!", "kind": "Techtalk", "speaker": {"name": "Mr. Weiyuan Liu", "role": "Director of Engineering @ Ascenda; Google Developer Expert @ Cloud and AI"}},
    {"start": "14:10", "end": "14:25", "title": "Google Antigravity - The Enterprise Agent-first Developer Platform", "kind": "Techtalk", "speaker": {"name": "Mr. Huy Nguyen", "role": "Customer Solutions Consultant @ Google Cloud"}},
    {"start": "14:25", "end": "14:55", "title": "Build an AI Agent with Google ADK", "kind": "Codelab", "speaker": {"name": "Mr. Nguyen Anh Duong", "role": "Founder & CEO @ ZenAI; Google Developer Expert @ ML"}},
    {"start": "14:55", "end": "15:15", "title": "Tea Break & Networking"},
    {"start": "15:15", "end": "15:55", "title": "Untrusted Devices, Trusted AI with Firebase AI Logic", "kind": "Techtalk", "speaker": {"name": "Ms. Cleo", "role": "Google Developer Expert @ Firebase, Cloud AI and Google Maps; Engineering Manager @ Factory"}},
    {"start": "15:55", "end": "16:40", "title": "Gemini, What Am I Looking At? Shipping a Spatial AI App with AI Studio, Gemini 3.8 Flash and Cloud Run", "kind": "Techtalk", "speaker": {"name": "Ms. Nguyen Khanh Linh", "role": "Google Developer Expert @ AI/ML; Head of AI @ Obello"}},
    {"start": "16:40", "end": "17:15", "title": "DevFest Cloud Buildathon: Top 3 Project Presentations & Awards", "kind": "Buildathon", "speaker": {"name": "Top 3 Selected Teams"}},
    {"start": "17:15", "end": "17:30", "title": "Closing Session & Group Photo"},
  ] satisfies AgendaItem[],
  stats: [
    {"value": "7", "label": "Mùa DevFest Cloud"},
    {"value": "80+", "label": "Sự kiện cộng đồng từ 2019"},
    {"value": "15.000+", "label": "Thành viên & người theo dõi"},
  ] satisfies Stat[],
  // Remote files in the old site's Storage bucket, 2048x1365.
  carousel: [
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/1.jpg?alt=media&token=d1fa0f6d-8090-440a-8a06-5a8ceb1ee708",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/2.jpg?alt=media&token=e8f4dacf-8923-4b44-91ee-80894c948e9a",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/3.jpg?alt=media&token=59b4488d-7622-4875-8784-3b857199e585",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/4.jpg?alt=media&token=9a78e779-8ccb-4850-9201-b66d9d46dbe1",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/5.jpg?alt=media&token=6a502831-6316-481b-89b2-409538531793",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/6.jpg?alt=media&token=94a3699b-8670-4802-9ad8-968ced077b11",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/7.jpg?alt=media&token=a0895edf-6e3d-4aec-93c5-1368a2905b40",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/8.jpg?alt=media&token=5e5a5a2b-d754-47f4-aeae-4cbfa52011f1",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/9.jpg?alt=media&token=61a1cac1-a440-4dfd-a5d6-5c7dd87f12cd",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/10.jpg?alt=media&token=7e82ab17-dec0-484d-88de-ff5761ba3bc9",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/11.jpg?alt=media&token=68dded5b-6cdc-4f90-96e8-e37e698f232d",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/12.jpg?alt=media&token=d6eb198b-6665-4478-b0f9-7f2f41c67ca8",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/13.jpg?alt=media&token=a19f3965-fb5d-4e07-951a-48cce9a3ea10",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/14.jpg?alt=media&token=316bafd8-206b-4a57-b1b5-4d2554f833e3",
    "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/15.jpg?alt=media&token=0e50c571-2bd7-41c1-9fa4-32cf838cbd10",
  ],
  about: {
    title: "DevFest Cloud là gì?",
    text: "DevFest là chuỗi hội nghị công nghệ do cộng đồng tổ chức lớn nhất thế giới, diễn ra hằng năm tại hàng trăm thành phố và do các nhóm Google Developer Groups (GDG) địa phương tự tổ chức. DevFest Cloud Hanoi là phiên bản tập trung vào Google Cloud và AI tại Hà Nội, do GDG Cloud Hanoi – cộng đồng phi lợi nhuận của những người làm Cloud – tổ chức. Năm nay, sự kiện xoay quanh cách xây dựng, bảo mật và mở rộng ứng dụng trong kỷ nguyên AI agent.",
  },
  features: [
    {"label": "Talk chuyên sâu", "description": "Chia sẻ từ các Google Developer Expert và chuyên gia trong ngành về Google Cloud, Gemini và AI agent."},
    {"label": "Codelab thực hành", "description": "Tự tay xây dựng ứng dụng với Gemini và các công cụ mới nhất của Google Cloud."},
    {"label": "Kết nối", "description": "Gặp gỡ, trao đổi với lập trình viên, kỹ sư và những người yêu công nghệ tại Hà Nội."},
    {"label": "Minigame & quà tặng", "description": "Tham gia minigame và nhận những phần quà nhỏ dành cho người tham dự."},
  ],
  faqTitle: "Câu hỏi thường gặp",
  faqs: [
    {"question": "Tham dự sự kiện có mất phí không?", "answer": "Không. Sự kiện hoàn toàn miễn phí, nhưng bạn cần đăng ký trước để được check-in."},
    {"question": "Sự kiện diễn ra khi nào và ở đâu?", "answer": "Sự kiện diễn ra từ 13:00 đến 17:30, thứ Bảy, 31/10/2026 tại Khách sạn Mövenpick Living West Hanoi, 21 Duy Tân, Cầu Giấy, Hà Nội."},
    {"question": "Tôi không phải lập trình viên, có tham gia được không?", "answer": "Hoàn toàn được. Sự kiện dành cho sinh viên, lập trình viên, kỹ sư Cloud/DevOps, Data/ML và bất kỳ ai quan tâm đến Google Cloud và AI, dù bạn mới bắt đầu hay đã có nhiều kinh nghiệm."},
    {"question": "Tôi có cần mang theo laptop không?", "answer": "Nên mang theo nếu bạn muốn tham gia các phiên codelab thực hành. Hãy sạc đầy pin và chuẩn bị sẵn một tài khoản Google."},
    {"question": "Người tham dự sẽ nhận được gì?", "answer": "Kiến thức và kinh nghiệm thực tế từ các diễn giả, cơ hội kết nối với cộng đồng, cùng những phần quà nhỏ dành cho người tham dự."},
    {"question": "Làm sao để nhận thông tin mới nhất về sự kiện?", "answer": "Theo dõi GDG Cloud Hanoi trên Facebook và LinkedIn, hoặc chọn nhận thông tin cập nhật khi đăng ký. Nếu có thắc mắc khác, hãy gửi email tới hello@gdgcloudhanoi.dev."},
  ] satisfies Faq[],
  registerTitle: "Đăng ký",
  detailsTitle: "Thông tin",
  details: [
    { label: "Ngày", value: date },
    { label: "Thời gian", value: time },
    {
      label: "Địa điểm",
      value: `${venue.name} - ${venue.address}`,
    },
  ],
  legal: "DevFest Cloud Hanoi 2026",
  registration: {
    upcoming: {
      badge: "Sắp mở đăng ký",
      text: "Đăng ký chưa mở. Bạn quay lại sau nhé.",
      description: "Miễn phí. Sắp mở đăng ký.",
      faq: "Đăng ký chưa mở.",
    },
    open: {
      badge: "Mới",
      note: "Đăng ký tham dự miễn phí đã mở",
      cta: "Đăng ký ngay",
      text: "Giữ chỗ chỉ trong vài phút. Bạn sẽ nhận được xác nhận ngay khi đăng ký thành công.",
      description: "Miễn phí, đăng ký ngay.",
      faq: "Số lượng chỗ có hạn, vì vậy hãy đăng ký sớm.",
    },
    closed: {
      badge: "Đã đóng đăng ký",
      text: "Đã đóng đăng ký",
      description: "Miễn phí. Đã đóng đăng ký.",
      faq: "Đã đóng đăng ký.",
    },
  } satisfies Record<RegistrationStatus, RegistrationWording>,
};
