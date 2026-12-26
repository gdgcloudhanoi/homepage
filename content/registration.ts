// The events people register for on this site: when that is possible, and what the mail says.
// With the extension, because pnpm check:content runs this file in Node.
import { devfestCloud2026 } from "./devfest-cloud-2026.ts";
import type { ImageAsset } from "./types";

export type RegistrationStatus = "upcoming" | "open" | "closed";

/** An instant with the offset of Hanoi, whatever the clock of the server is set to. */
export type HanoiTime = `${number}-${number}-${number}T${number}:${number}:${number}+07:00`;

export type RegistrationEvent = {
  /** `events._id` in the database, and the page: /events/<id>. */
  id: string;
  name: string;
  /** Open from the first instant until just before the second. Null: closed for good. */
  window: { opensAt: HanoiTime; closesAt: HanoiTime } | null;
  ticket: {
    tagline?: string;
    /** The date, the time and the place. */
    details: { label: string; value: string }[];
    /** Faint, in a corner. */
    picture?: ImageAsset;
  };
  mail: {
    /** As in "Hẹn gặp bạn lúc … tại …, …!" */
    time: string;
    venue: string;
    address: string;
    /** At https addresses anyone can open, because mail programs load them. */
    header: ImageAsset;
    footer: ImageAsset;
  };
};

export const registrationEvents: RegistrationEvent[] = [
  {
    id: "devfest-cloud-2026",
    name: "DevFest Cloud Hanoi 2026",
    // The event is over.
    window: null,
    ticket: {
      tagline: "Build, Secure, Scale",
      details: devfestCloud2026.details,
      picture: devfestCloud2026.hero.image,
    },
    mail: {
      time: "13:00 - 17:30, thứ Bảy, 31/10/2026",
      venue: "Khách sạn Mövenpick Living West Hanoi",
      address: "21 Duy Tân, Cầu Giấy, Hà Nội",
      // Still in the old site's Storage bucket.
      header: {
        src: "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/email-header-df26.png?alt=media&token=63c581eb-c219-4be9-9e66-740b43710224",
        width: 600,
        height: 228,
        alt: "DevFest Cloud Hanoi · October 31st, 2026",
      },
      footer: {
        src: "https://firebasestorage.googleapis.com/v0/b/gdg-cloud-hanoi.firebasestorage.app/o/email-footer-df26.png?alt=media&token=8bb4066e-902b-469c-8a75-11ffc0e589d7",
        width: 192,
        height: 40,
        alt: "GDG Cloud Hanoi",
      },
    },
  },
];
