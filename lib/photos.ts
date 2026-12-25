// The 20 pinned photos of DevFest Cloud Hanoi 2026, in pinned order (HOMEPAGE-PLAN.md, section 4).
// Resized copies of gdgcloudhanoi.dev/media/<id>; capture times as published on /photos.

export type Photo = {
  id: string;
  src: string;
  width: number;
  height: number;
  // ISO 8601, Hanoi time, to the minute.
  capturedAt: string;
  alt: { vi: string; en: string };
};

export const photos: readonly Photo[] = [
  {
    id: "01a1a140-f994-769b-bd0f-e83794a577e7",
    src: "/photos/01a1a140-f994-769b-bd0f-e83794a577e7.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T17:22+07:00",
    alt: {
      vi: "Ảnh tập thể đông người trước màn hình DevFest Cloud Hanoi trong hội trường",
      en: "A large group photo in the hall in front of the DevFest Cloud Hanoi screen",
    },
  },
  {
    id: "01a1a140-f994-70e4-bd7d-7c0323f70bd0",
    src: "/photos/01a1a140-f994-70e4-bd7d-7c0323f70bd0.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T17:27+07:00",
    alt: {
      vi: "Một nhóm mặc áo DevFest ngồi và đứng ở mép sân khấu, tạo dáng trước màn hình DevFest Cloud Hanoi",
      en: "A group in DevFest shirts sitting and standing at the edge of the stage, posing before the DevFest Cloud Hanoi screen",
    },
  },
  {
    id: "01a1a7a1-e83a-7d97-aba2-0d15cbbdaa45",
    src: "/photos/01a1a7a1-e83a-7d97-aba2-0d15cbbdaa45.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T13:28+07:00",
    alt: {
      vi: "Năm người đứng trên sân khấu, bốn người cầm hộp quà lưu niệm, trước màn hình DevFest Cloud Hanoi",
      en: "Five people standing on stage, four of them holding boxed keepsakes, in front of the DevFest Cloud Hanoi screen",
    },
  },
  {
    id: "01a1a140-f992-7a36-ba0b-11d9fe215ecb",
    src: "/photos/01a1a140-f992-7a36-ba0b-11d9fe215ecb.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T13:54+07:00",
    alt: {
      vi: "Toàn cảnh hội trường: khán giả hướng lên sân khấu, người trình bày đứng ở bục bên phải",
      en: "Wide view of the hall: the audience faces the stage, where a presenter stands at the lectern on the right",
    },
  },
  {
    id: "01a1a140-f992-7f35-bde3-2afa22061c83",
    src: "/photos/01a1a140-f992-7f35-bde3-2afa22061c83.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T13:39+07:00",
    alt: {
      vi: "Khán giả theo dõi phiên trình bày, màn hình hiện slide Options to use MCP",
      en: "The audience watching a talk, with a slide titled Options to use MCP on the screen",
    },
  },
  {
    id: "01a1a140-f992-7a89-b65f-3dda75dc312d",
    src: "/photos/01a1a140-f992-7a89-b65f-3dda75dc312d.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T13:54+07:00",
    alt: {
      vi: "Khán giả ngồi kín hội trường nhìn lên màn hình đang hiện chữ WebMCP",
      en: "A seated audience looking up at a screen that reads WebMCP",
    },
  },
  {
    id: "01a1a140-f992-7df8-93c5-6fec44c0f018",
    src: "/photos/01a1a140-f992-7df8-93c5-6fec44c0f018.webp",
    width: 1440,
    height: 2160,
    capturedAt: "2026-10-31T13:33+07:00",
    alt: {
      vi: "Người trình bày đội mũ đỏ đứng nói sau bục Google for Developers",
      en: "A presenter in a red cap speaking behind the Google for Developers lectern",
    },
  },
  {
    id: "01a1a140-f992-72ea-b6cc-e7c478c4e6ad",
    src: "/photos/01a1a140-f992-72ea-b6cc-e7c478c4e6ad.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T14:10+07:00",
    alt: {
      vi: "Người trình bày mặc vest, cầm micro, đứng cạnh bục trước màn hình lớn",
      en: "A presenter in a suit holding a microphone beside the lectern, in front of a large screen",
    },
  },
  {
    id: "01a1a140-f992-7367-b3a1-e82f6613e23f",
    src: "/photos/01a1a140-f992-7367-b3a1-e82f6613e23f.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T14:44+07:00",
    alt: {
      vi: "Người trình bày cầm micro, đứng sau bục có đặt laptop",
      en: "A presenter holding a microphone behind a lectern with a laptop on it",
    },
  },
  {
    id: "01a1a140-f993-7e10-a945-c2e2272ea0c1",
    src: "/photos/01a1a140-f993-7e10-a945-c2e2272ea0c1.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T16:08+07:00",
    alt: {
      vi: "Người trình bày đeo kính đang nói ở bục, bên cạnh màn hình trình chiếu",
      en: "A presenter wearing glasses speaking at the lectern next to the projection screen",
    },
  },
  {
    id: "01a1a140-f994-7509-863a-86ede554f867",
    src: "/photos/01a1a140-f994-7509-863a-86ede554f867.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T16:39+07:00",
    alt: {
      vi: "Người trên sân khấu giơ một chiếc laptop đang mở bằng hai tay",
      en: "A person on stage holding up an open laptop with both hands",
    },
  },
  {
    id: "01a1a140-f993-78b7-ac4a-2eb855da0eab",
    src: "/photos/01a1a140-f993-78b7-ac4a-2eb855da0eab.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T15:26+07:00",
    alt: {
      vi: "Bốn người đứng trên sân khấu, ba người cầm quà, trước màn hình DevFest Cloud Hanoi",
      en: "Four people standing on stage, three of them holding gifts, in front of the DevFest Cloud Hanoi screen",
    },
  },
  {
    id: "01a1a140-f993-77eb-b169-de6691407b04",
    src: "/photos/01a1a140-f993-77eb-b169-de6691407b04.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T14:11+07:00",
    alt: {
      vi: "Khán giả ngồi sau dãy bàn, vài người đang cười và trò chuyện",
      en: "Attendees seated behind rows of tables, a few of them smiling and chatting",
    },
  },
  {
    id: "01a1a140-f993-702a-a0b1-a546f7689919",
    src: "/photos/01a1a140-f993-702a-a0b1-a546f7689919.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T14:12+07:00",
    alt: {
      vi: "Một người tham dự tóc bạc đang ghi chép giữa khán phòng",
      en: "A white-haired attendee taking notes among the audience",
    },
  },
  {
    id: "01a1a140-f994-754f-83fb-db879d241885",
    src: "/photos/01a1a140-f994-754f-83fb-db879d241885.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T16:33+07:00",
    alt: {
      vi: "Nhóm người tham dự đứng và ngồi xổm thành hai hàng trước phông DevFest",
      en: "A group of attendees in two rows, standing and crouching, before the DevFest backdrop",
    },
  },
  {
    id: "01a1a140-f993-7049-b860-4701c4269bb8",
    src: "/photos/01a1a140-f993-7049-b860-4701c4269bb8.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T15:39+07:00",
    alt: {
      vi: "Bốn người đeo thẻ tham dự tạo dáng tay trước phông DevFest",
      en: "Four people with event lanyards making hand poses before the DevFest backdrop",
    },
  },
  {
    id: "01a1a140-f992-78aa-8a54-816767ddf710",
    src: "/photos/01a1a140-f992-78aa-8a54-816767ddf710.webp",
    width: 1440,
    height: 2160,
    capturedAt: "2026-10-31T12:54+07:00",
    alt: {
      vi: "Hai người tham dự đeo thẻ tạo dáng tay trước phông DevFest",
      en: "Two attendees wearing badges and making hand poses before the DevFest backdrop",
    },
  },
  {
    id: "01a1a140-f992-7631-903c-cc214558f6ca",
    src: "/photos/01a1a140-f992-7631-903c-cc214558f6ca.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T13:01+07:00",
    alt: {
      vi: "Một người tham dự cầm biển biểu tượng Google Cloud trước phông DevFest",
      en: "An attendee holding a Google Cloud logo sign before the DevFest backdrop",
    },
  },
  {
    id: "01a1a140-f992-792e-9515-b60e6e407664",
    src: "/photos/01a1a140-f992-792e-9515-b60e6e407664.webp",
    width: 1440,
    height: 2160,
    capturedAt: "2026-10-31T12:55+07:00",
    alt: {
      vi: "Một người tham dự đeo ba lô giơ ngón cái, tay cầm tấm thẻ DevFest trước phông",
      en: "An attendee with a backpack giving a thumbs up and holding a DevFest card before the backdrop",
    },
  },
  {
    id: "01a1a140-f992-729b-bb71-2aa119a3dcb4",
    src: "/photos/01a1a140-f992-729b-bb71-2aa119a3dcb4.webp",
    width: 2160,
    height: 1440,
    capturedAt: "2026-10-31T12:55+07:00",
    alt: {
      vi: "Một người tham dự giơ ngón cái, cầm biển GDG Cloud Hanoi trước phông DevFest",
      en: "An attendee giving a thumbs up and holding a GDG Cloud Hanoi sign before the DevFest backdrop",
    },
  },
];
