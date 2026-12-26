import Image from "next/image";
import Link from "next/link";

import { FaqAnswer } from "@/components/faq-answer";
import { JsonLd } from "@/components/json-ld";
import { RegisterLink } from "@/components/registration/register-link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Agenda } from "@/components/ui/agenda";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CheckRow } from "@/components/ui/check-row";
import { NoticeBar } from "@/components/ui/notice-bar";
import { Section, SectionLabel } from "@/components/ui/section";
import { StatGroup, StatTile } from "@/components/ui/stat-tile";
import { devfestCloud2026 as event, type RegistrationWording } from "@/content/devfest-cloud-2026";
import { notice as recap } from "@/content/home";
import type { RegistrationEvent, RegistrationStatus } from "@/content/registration";
import { site } from "@/content/site";
import { breadcrumbs, event as eventData } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

import { Gallery } from "./gallery";
import { photoAlts } from "./photo-alts";

const gallery = event.carousel.map((src, index) => ({ src, alt: photoAlts[index] }));

const [firstFaq, ...otherFaqs] = event.faqs;

export function DevfestPage({
  status,
  window = null,
  ticket,
  form,
}: {
  status: RegistrationStatus;
  window?: RegistrationEvent["window"];
  /** The ticket of the visitor, above everything else. */
  ticket?: React.ReactNode;
  /** While people can register. */
  form?: React.ReactNode;
}) {
  const wording: RegistrationWording = event.registration[status];
  const faqs = [{ ...firstFaq, answer: `${firstFaq.answer} ${wording.faq}` }, ...otherFaqs];
  const ctaClass = cn(
    buttonVariants(),
    // These replace the button's one-line defaults, so the label can wrap.
    "mt-8 h-auto min-h-9 max-w-full text-center whitespace-normal",
  );

  return (
    <>
      <JsonLd
        data={eventData({
          name: event.meta.title,
          description: event.meta.description,
          path: event.path,
          lang: "vi",
          image: site.ogImage,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          venue: event.venue,
          isFree: true,
          registration: { status, window },
        })}
      />
      <JsonLd
        data={breadcrumbs(
          { name: "Trang chủ", path: "/" },
          { name: event.hero.title, path: event.path },
        )}
      />

      <NoticeBar label={event.notice.label} href={event.notice.href} linkComponent={Link} />

      {ticket}

      <Section className="grid items-center gap-8 border-t-0 py-16 md:grid-cols-[1fr_auto] lg:py-24">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
            <Link
              href="/"
              className="rounded-sm underline underline-offset-4 outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Trang chủ
            </Link>
          </nav>
          {wording.note ? (
            <p className="flex flex-wrap items-center gap-x-2 text-caption text-muted-foreground">
              <Badge>{wording.badge}</Badge>
              {wording.note}
            </p>
          ) : (
            <Badge className="h-auto whitespace-normal">{wording.badge}</Badge>
          )}
          <h1 className="mt-4 text-[1.75rem] leading-normal font-bold text-balance wrap-break-word md:text-display">
            {event.hero.title}
          </h1>
          <p lang="en" className="mt-2 max-w-xl text-body">
            {event.hero.subtitle}
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6">
            {event.hero.facts.map((fact) => (
              <CheckRow key={fact} description={fact} className="py-1" />
            ))}
          </ul>
          {wording.cta ? (
            <RegisterLink className={ctaClass}>{wording.cta}</RegisterLink>
          ) : (
            <Link href={recap.href} className={ctaClass}>
              {recap.label}
            </Link>
          )}
        </div>
        {/* In px, so enlarged text does not enlarge the picture and squeeze the text column. */}
        <div className="hidden p-[32px] md:block lg:p-[48px]">
          <Image
            src={event.hero.image.src}
            alt={event.hero.image.alt}
            width={event.hero.image.width}
            height={event.hero.image.height}
            sizes="(min-width: 1024px) 288px, 224px"
            className="h-auto w-[224px] lg:w-[288px]"
          />
        </div>
      </Section>

      <Section id="agenda">
        <SectionLabel>{event.agendaTitle}</SectionLabel>
        <Agenda items={event.agenda} columns={event.agendaColumns} />
      </Section>

      <StatGroup className="break-inside-avoid">
        {event.stats.map((stat) => (
          <StatTile key={stat.label} value={stat.value} label={stat.label} />
        ))}
      </StatGroup>

      <Gallery label="Ảnh các mùa DevFest Cloud Hanoi" photos={gallery} />

      <Section>
        <SectionLabel>{event.about.title}</SectionLabel>
        <p className="mb-4 max-w-2xl text-body">{event.about.text}</p>
        <ul>
          {event.features.map((feature) => (
            <CheckRow key={feature.label} {...feature} />
          ))}
        </ul>
      </Section>

      <Section>
        <SectionLabel>{event.faqTitle}</SectionLabel>
        {/* Keeps closed answers in the HTML, for search engines and find in page. */}
        <Accordion hiddenUntilFound className="border-t border-border">
          {faqs.map(({ question, answer }) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent className="[&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-ring">
                <FaqAnswer text={answer} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <Section
        id="register"
        // The gutter is in px, so that large text leaves the form and the ticket their width. The
        // form goes below when large text leaves the first column too narrow to read.
        className={
          form ? "flex flex-col gap-12 px-[24px] lg:flex-row lg:flex-wrap lg:px-20" : undefined
        }
      >
        <div className={form ? "min-w-0 lg:flex-[1_0_16rem]" : "min-w-0"}>
          <SectionLabel>{event.registerTitle}</SectionLabel>
          <p className="max-w-md text-body">{wording.text}</p>

          <SectionLabel className="mt-12">{event.detailsTitle}</SectionLabel>
          <ul>
            {event.details.map(({ label, value }) => (
              <CheckRow key={label} label={label} description={value} />
            ))}
          </ul>
        </div>
        {form && <div className="min-w-0 lg:w-[480px]">{form}</div>}
      </Section>
    </>
  );
}
