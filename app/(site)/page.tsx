import type { Metadata } from "next";
import Link from "next/link";

import { BlogList } from "@/components/blog-list";
import { FaqAnswer } from "@/components/faq-answer";
import { PendingLink } from "@/components/pending-link";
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
import { devfestCloud2026 } from "@/content/devfest-cloud-2026";
import { about, blogSection, eventsSection, faqSection, hero, notice, stats } from "@/content/home";
import { photos } from "@/lib/photos";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const mosaicPhotos = photos.map(({ id, src, width, height, alt }) => ({
  id,
  src,
  width,
  height,
  alt: alt.vi,
  href: `/photos/${id}`,
  // Tiles crop portrait photos the most: keep the upper part, where the faces are.
  position: height > width ? "50% 25%" : undefined,
}));

export default function Home() {
  return (
    <>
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

      <PhotoMosaic
        photos={mosaicPhotos}
        eager={1}
        linkComponent={Link}
        renderImage={(image, { id }) => <TileImage {...image} photoId={id} />}
      />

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
              // The older events have no page yet.
              linkComponent={event.href === devfestCloud2026.path ? Link : PendingLink}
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
