import type { Metadata } from "next";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { JsonLd } from "@/components/json-ld";
import { Agenda } from "@/components/ui/agenda";
import { CheckRow } from "@/components/ui/check-row";
import { Section, SectionLabel } from "@/components/ui/section";
import { FacebookIcon, LinkedInIcon, XIcon } from "@/components/ui/social";
import { StatGroup, StatTile } from "@/components/ui/stat-tile";
import { devfestCloud2024 as event } from "@/content/devfest-cloud-2024";
import { site } from "@/content/site";
import { breadcrumbs, event as eventData } from "@/lib/structured-data";

const { title, description, ogImage, icon } = event.meta;

export const metadata: Metadata = {
  // The old title already names the group, so the site's template is not applied.
  title: { absolute: title },
  description,
  icons: { icon },
  alternates: { canonical: event.path },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_US",
    url: event.path,
    title,
    description,
    images: [{ url: ogImage, width: 1200, height: 630, alt: event.banner.alt }],
  },
};

const linkClass =
  "rounded-sm underline underline-offset-4 outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

// Rows of people: as many columns as fit, fewer when the reader enlarges the text.
const peopleGrid =
  "grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-x-4 gap-y-8 md:grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))]";

const socialNames = { x: "X", instagram: "Instagram", youtube: "YouTube" } as Record<string, string>;

function profile(href: string) {
  const host = new URL(href).hostname;
  if (host.endsWith("facebook.com")) return { name: "Facebook", Icon: FacebookIcon };
  if (host.endsWith("linkedin.com")) return { name: "LinkedIn", Icon: LinkedInIcon };
  return { name: "X", Icon: XIcon };
}

function Banner() {
  const { banner } = event;
  const common = { alt: banner.alt, sizes: "(min-width: 1080px) 918px, 100vw" };
  const {
    props: { srcSet, ...desktop },
  } = getImageProps({ ...common, ...banner.desktop });
  const {
    props: { srcSet: mobileSrcSet, ...mobile },
  } = getImageProps({ ...common, ...banner.mobile, fetchPriority: "high", loading: "eager" });

  return (
    <picture>
      {/* SVGs are served as they are, so there is no srcSet: src is the file. */}
      <source
        media="(min-width: 640px)"
        srcSet={srcSet ?? desktop.src}
        width={banner.desktop.width}
        height={banner.desktop.height}
      />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes with the spread props */}
      <img {...mobile} srcSet={mobileSrcSet} className="mt-8 h-auto w-full" />
    </picture>
  );
}

export default async function Page() {
  const t = await getTranslations({ locale: "en", namespace: "devfestCloud2024" });
  const { about, venue, footer } = event;

  return (
    <>
      <JsonLd
        data={eventData({
          name: event.name,
          description: about.text,
          path: event.path,
          lang: "en",
          image: ogImage,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          venue,
        })}
      />
      <JsonLd
        data={breadcrumbs({ name: t("Home"), path: "/" }, { name: event.name, path: event.path })}
      />

      <Section className="border-t-0 py-16 lg:py-24">
        <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
          <Link href="/" className={linkClass}>
            {t("Home")}
          </Link>
        </nav>
        <h1 className="text-[1.75rem] leading-normal font-bold text-balance wrap-break-word md:text-display">
          {event.name}
        </h1>
        <ul className="mt-4 flex flex-wrap gap-x-6">
          {[venue.time, venue.name].map((fact) => (
            <CheckRow key={fact} description={fact} className="py-1" />
          ))}
        </ul>
        <nav aria-label="On this page" className="mt-4">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {(["About", "Speakers", "Agenda"] as const).map((key) => (
              <li key={key}>
                <a href={`#${key.toLowerCase()}`} className={linkClass}>
                  {t(key)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Banner />
      </Section>

      <Section id="about">
        <SectionLabel>{about.title}</SectionLabel>
        <p className="max-w-2xl text-body">{about.text}</p>
      </Section>

      <StatGroup className="break-inside-avoid">
        {about.stats.map((stat) => (
          <StatTile
            key={stat.label}
            value={stat.value}
            label={stat.label}
            className="wrap-break-word"
          />
        ))}
      </StatGroup>

      <Section id="venue">
        <SectionLabel>{event.venueTitle}</SectionLabel>
        <ul>
          <CheckRow label={venue.name} />
          <CheckRow description={venue.time} />
          <CheckRow description={<span lang="vi">{venue.address}</span>} />
        </ul>
        <p className="mt-2">
          <a href={venue.mapUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {venue.mapLabel}
          </a>
        </p>
      </Section>

      <Section id="speakers">
        <SectionLabel>
          {event.speakersTitle}{" "}
          <span className="font-normal text-muted-foreground">[{event.speakers.length}]</span>
        </SectionLabel>
        <ul className={peopleGrid}>
          {event.speakers.map((speaker) => (
            <li key={speaker.name} className="min-w-0 break-inside-avoid wrap-break-word">
              {/* The name is right below, so the portrait adds nothing to read out. */}
              <Image
                src={speaker.photo}
                alt=""
                width={512}
                height={553}
                sizes="(min-width: 768px) 180px, 45vw"
                className="h-auto w-full"
              />
              <p className="mt-2 font-medium">{speaker.name}</p>
              <p className="text-caption whitespace-pre-line text-muted-foreground">{speaker.title}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="agenda">
        <SectionLabel>{event.agendaTitle}</SectionLabel>
        {event.agenda.map((session) => (
          <div key={session.title} className="mt-8 first-of-type:mt-0">
            <h3 className="mb-2 font-medium">
              {session.title}{" "}
              <span className="font-normal text-muted-foreground">· {session.subtitle}</span>
            </h3>
            <Agenda items={session.items} columns={event.agendaColumns} aria-label={session.title} />
          </div>
        ))}
      </Section>

      <Section id="gallery" className="px-0 pb-0 lg:px-0 lg:pb-0">
        <div className="px-6 lg:px-20">
          <SectionLabel className="mb-0">{event.galleryTitle}</SectionLabel>
          <p className="mb-4 text-caption text-muted-foreground">{event.galleryCaption}</p>
        </div>
        <ul className="grid grid-cols-2 gap-0.5 sm:gap-1 lg:grid-cols-3">
          {event.gallery.map(({ src, alt }, index) => (
            <li
              key={src}
              className="relative aspect-2048/1365 break-inside-avoid bg-muted text-caption first:col-span-2 lg:first:col-span-1"
            >
              <Image
                src={src}
                alt={alt}
                fill
                // The first photo spans both columns below lg.
                sizes={`(min-width: 1080px) 360px, (min-width: 1024px) 33vw, ${index === 0 ? "100vw" : "50vw"}`}
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="team">
        <SectionLabel>
          {event.teamTitle}{" "}
          <span className="font-normal text-muted-foreground">[{event.team.length}]</span>
        </SectionLabel>
        <ul className={peopleGrid}>
          {event.team.map((member) => (
            <li key={member.name} className="min-w-0 break-inside-avoid wrap-break-word">
              <Image
                src={member.photo}
                alt=""
                width={500}
                height={500}
                sizes="(min-width: 768px) 180px, 45vw"
                className="aspect-square h-auto w-full object-cover"
              />
              <p className="mt-2 font-medium">{member.name}</p>
              <p className="text-caption text-muted-foreground">{member.role}</p>
              {member.socialLinks.length > 0 && (
                <ul className="-ml-2 flex flex-wrap">
                  {member.socialLinks.map((href) => {
                    const { name, Icon } = profile(href);
                    return (
                      <li key={href}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${member.name} on ${name}`}
                          className="flex rounded-sm p-2 text-muted-foreground outline-none hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Icon aria-hidden className="size-5" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="register">
        <SectionLabel className="mb-0">{event.register.closedLabel}</SectionLabel>
      </Section>

      <Section className="grid gap-8 sm:grid-cols-3">
        {footer.linkGroups.map((group) => (
          <div key={group.category}>
            <SectionLabel className="mb-2">{group.category}</SectionLabel>
            <ul>
              {group.links.map(({ label, href }) => (
                <li key={href} className="py-1">
                  {href.startsWith("/") ? (
                    <Link href={href} className={linkClass}>
                      {label}
                    </Link>
                  ) : (
                    <a
                      href={href}
                      {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                      className={linkClass}
                    >
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {/* The footer below has Facebook and LinkedIn already. */}
        <ul className="self-end">
          {footer.socials.map(({ network, href }) => (
            <li key={href} className="py-1">
              <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {socialNames[network]}
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
