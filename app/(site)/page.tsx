import type { Metadata } from "next";
import Link from "next/link";

import { BlogList } from "@/components/blog-list";
import { FaqAnswer } from "@/components/faq-answer";
import { JsonLd } from "@/components/json-ld";
import { TileImage } from "@/components/tile-image";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EventRow } from "@/components/ui/event-row";
import { NoticeBar } from "@/components/ui/notice-bar";
import { PhotoMosaic } from "@/components/ui/photo-mosaic";
import { Section, SectionLabel } from "@/components/ui/section";
import { StatGroup, StatTile } from "@/components/ui/stat-tile";
import { about, blogSection, eventsSection, faqSection, hero, notice, stats } from "@/content/home";
import { site } from "@/content/site";
import { getPinnedTiles } from "@/lib/album";
import { toGalleryPhoto } from "@/lib/gallery";
import { organization, website } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "vi_VN",
    url: "/",
    title: site.name,
    description: site.description,
    // Setting openGraph here drops the inherited app/opengraph-image.jpg.
    images: [{ url: site.ogImage, width: 1200, height: 630, alt: site.name }],
  },
};

// Rendered when it is requested, in one piece: the photos have to show without JavaScript, which a
// Suspense boundary would need. getPinnedTiles answers from memory nearly always, and never waits
// long.
export const instant = false;

export default async function Home() {
  const pinned = (await getPinnedTiles()).map(toGalleryPhoto);

  return (
    <>
      <JsonLd data={organization} />
      <JsonLd data={website} />

      <NoticeBar label={notice.label} href={notice.href} linkComponent={Link} />

      <Section className="border-t-0 py-16 lg:py-24">
        <Badge>{hero.badge}</Badge>
        <h1 className="mt-4 text-[1.75rem] leading-normal font-bold text-balance md:text-display">
          {hero.title}
        </h1>
        <p className="mt-2 max-w-xl text-body">{hero.description}</p>
        <a
          href={hero.cta.href}
          target="_blank"
          rel="noopener noreferrer"
          // Wraps instead of overflowing when the reader enlarges the text.
          className={cn(buttonVariants(), "mt-8 h-auto min-h-9 max-w-full text-center whitespace-normal")}
        >
          {hero.cta.label}
        </a>
      </Section>

      {pinned.length > 0 && (
        <PhotoMosaic
          photos={pinned}
          eager={1}
          linkComponent={Link}
          renderImage={(image, { id, thumb }) => <TileImage {...image} src={thumb} photoId={id} />}
        />
      )}

      <StatGroup>
        {stats.map((stat) => (
          <StatTile key={stat.label} value={stat.value} label={stat.label} />
        ))}
      </StatGroup>

      <Section>
        <SectionLabel>
          {eventsSection.title}{" "}
          <span className="font-normal text-muted-foreground">[{eventsSection.items.length}]</span>
        </SectionLabel>
        <ul className="border-t border-border">
          {eventsSection.items.map((event) => (
            <EventRow
              key={event.href}
              {...event}
              linkComponent={Link}
            />
          ))}
        </ul>
      </Section>

      <Section>
        <SectionLabel>{blogSection.title}</SectionLabel>
        <BlogList />
      </Section>

      <Section>
        <SectionLabel>{about.title}</SectionLabel>
        <div className="max-w-2xl space-y-4 text-body">
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Section>

      <Section>
        <SectionLabel>{faqSection.title}</SectionLabel>
        {/* Keeps closed answers in the HTML, for search engines and find in page. */}
        <Accordion hiddenUntilFound className="border-t border-border">
          {faqSection.items.map(({ question, answer }) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent className="[&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-ring">
                <FaqAnswer text={answer} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>
    </>
  );
}
