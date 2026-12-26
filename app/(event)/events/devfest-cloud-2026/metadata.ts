import type { Metadata } from "next";

import { devfestCloud2026 as event } from "@/content/devfest-cloud-2026";
import type { RegistrationStatus } from "@/content/registration";
import { site } from "@/content/site";

export function devfestMetadata(status: RegistrationStatus): Metadata {
  const { title } = event.meta;
  const description = `${event.meta.description} ${event.registration[status].description}`;
  return {
    title,
    description,
    // Also keeps the ?ticket= of a ticket out of the indexed URL.
    alternates: { canonical: event.path },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "vi_VN",
      url: event.path,
      title,
      description,
      // Setting openGraph here drops the inherited app/opengraph-image.jpg.
      images: [{ url: site.ogImage, width: 1200, height: 630, alt: title }],
    },
  };
}
