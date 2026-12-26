import { headerSocials, logo, site } from "@/content/site";
import type { RegistrationEvent, RegistrationStatus } from "@/content/registration";
import type { AppLocale } from "@/i18n/config";

import type { Post } from "./blog";

// Facts for search engines, in the words of schema.org. Only what the pages say: a fact that is not
// known is left out, also when Google asks for it.

export type StructuredData = { "@type": string } & Record<string, unknown>;

const absolute = (path: string) => new URL(path, site.url).href;

const organizationId = absolute("/#organization");

const publisher = { "@type": "Organization", "@id": organizationId, name: site.name, url: absolute("/") };

export const organization: StructuredData = {
  ...publisher,
  description: site.description,
  logo: { "@type": "ImageObject", url: absolute(logo.src), width: logo.width, height: logo.height },
  email: site.email,
  foundingDate: "2019",
  sameAs: [site.community, ...headerSocials.map(({ href }) => href)],
};

export const website: StructuredData = {
  "@type": "WebSite",
  "@id": absolute("/#website"),
  name: site.name,
  url: absolute("/"),
  description: site.description,
  inLanguage: "vi",
  publisher: { "@id": organizationId },
};

/** The pages above this one in its breadcrumb, and the page itself. */
export const breadcrumbs = (...trail: { name: string; path: string }[]): StructuredData => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(({ name, path }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: absolute(path),
  })),
});

type EventFacts = {
  name: string;
  description: string;
  path: string;
  lang: AppLocale;
  image: string;
  startsAt: string;
  endsAt?: string;
  venue?: { name: string; address: string };
  isFree?: boolean;
  /** For an event people register for on this site. */
  registration?: { status: RegistrationStatus; window: RegistrationEvent["window"] };
};

/**
 * An event is over once its dates are: schema.org has no status for that, and "scheduled" goes on to
 * mean that it was neither cancelled nor moved.
 */
export function event(facts: EventFacts): StructuredData {
  const { name, description, path, lang, image, startsAt, endsAt, venue, isFree, registration } = facts;
  const url = absolute(path);
  return {
    "@type": "Event",
    name,
    description,
    url,
    inLanguage: lang,
    image: absolute(image),
    startDate: startsAt,
    endDate: endsAt,
    eventStatus: "https://schema.org/EventScheduled",
    organizer: publisher,
    ...(venue && {
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: venue.name,
        address: { "@type": "PostalAddress", streetAddress: venue.address, addressCountry: "VN" },
      },
    }),
    isAccessibleForFree: isFree,
    ...(registration?.status === "open" && {
      offers: {
        "@type": "Offer",
        price: 0,
        priceCurrency: "VND",
        availability: "https://schema.org/InStock",
        url,
        validFrom: registration.window?.opensAt,
      },
    }),
  };
}

export function blogPosting({ slug, meta }: Post): StructuredData {
  const url = absolute(`/blog/${slug}`);
  return {
    "@type": "BlogPosting",
    headline: meta.title,
    description: meta.description,
    url,
    mainEntityOfPage: url,
    inLanguage: meta.lang,
    image: absolute(meta.image ?? site.ogImage),
    datePublished: meta.publishedAt,
    author: {
      "@type": "Person",
      name: meta.author,
      sameAs: meta.socials && Object.values(meta.socials),
    },
    publisher,
  };
}
