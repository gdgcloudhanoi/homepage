import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { JsonLd } from "@/components/json-ld";
import { CheckRow } from "@/components/ui/check-row";
import { NoticeBar } from "@/components/ui/notice-bar";
import { Section, SectionLabel } from "@/components/ui/section";
import { bwaiCloud2025 as event } from "@/content/bwai-cloud-2025";
import type { AppLocale } from "@/i18n/config";
import { breadcrumbs, event as eventData } from "@/lib/structured-data";

const linkClass =
  "rounded-sm underline underline-offset-4 outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

const answerLink = "[&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-ring";

export async function BwaiPage({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: "bwaiCloud2025" });
  const other = locale === "en" ? "vi" : "en";
  const date = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "vi-VN", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(event.date));
  const { faq, banner } = event;

  // To add the videos back once they can be read (content: `recapVideo`, `faq.creditVideo`):
  // the recap went below the hero, the credit walkthrough after the steps of the first question.
  const questions = [
    {
      key: "q1",
      title: t("faqSection.q1.title"),
      answer: (
        <ol className="list-decimal space-y-2 pl-5">
          <li>{t("faqSection.q1.step1")}</li>
          <li>{t("faqSection.q1.step2")}</li>
          <li>{t("faqSection.q1.step3")}</li>
          <li>
            {t("faqSection.q1.step4.prefix")}{" "}
            <strong className="font-bold">{faq.billingPath.join(" > ")}</strong>{" "}
            {t("faqSection.q1.step4.suffix")}{" "}
            <a href={faq.consoleUrl} target="_blank" rel="noopener noreferrer">
              {t("faqSection.q1.step4.console")}
            </a>
            .
          </li>
        </ol>
      ),
    },
    {
      key: "q2",
      title: t("faqSection.q2.title"),
      image: { ...faq.apiKeyImage, alt: t("faqSection.q2.imageAlt") },
      answer: (
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            {t("faqSection.q2.step1")}{" "}
            <a href={faq.apiKeyUrl} target="_blank" rel="noopener noreferrer">
              {t("faqSection.q2.googleAiStudio")}
            </a>
          </li>
          <li>{t("faqSection.q2.step2")}</li>
          <li>{t("faqSection.q2.step3")}</li>
          <li>{t("faqSection.q2.step4")}</li>
        </ol>
      ),
    },
    {
      key: "q3",
      title: t("faqSection.q3.title"),
      image: { ...faq.notebookImage, alt: t("faqSection.q3.imageAlt") },
      answer: (
        <ol className="list-decimal space-y-2 pl-5">
          <li>{t("faqSection.q3.step1")}</li>
          <li>{t("faqSection.q3.step2")}</li>
        </ol>
      ),
    },
  ];

  return (
    <>
      <JsonLd
        data={eventData({
          name: t("hero.title"),
          description: t("hero.description"),
          path: event.paths[locale],
          lang: locale,
          image: banner.src,
          startsAt: event.startsAt,
        })}
      />
      <JsonLd
        data={breadcrumbs(
          { name: t("home"), path: "/" },
          { name: t("hero.title"), path: event.paths[locale] },
        )}
      />

      {/* Written in the language it leads to. */}
      <NoticeBar
        label={t(other)}
        href={event.paths[other]}
        linkComponent={Link}
        lang={other}
        hrefLang={other}
      />

      <Section className="border-t-0 py-16 lg:py-24">
        <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
          <Link href="/" className={linkClass}>
            {t("home")}
          </Link>
        </nav>
        <h1 className="text-[1.75rem] leading-normal font-bold text-balance wrap-break-word md:text-display">
          {t("hero.title")}
        </h1>
        <p className="mt-2 max-w-xl text-body">{t("hero.description")}</p>
        <ul className="mt-6 flex flex-wrap gap-x-6">
          {[date, event.time].map((fact) => (
            <CheckRow key={fact} description={fact} className="py-1" />
          ))}
        </ul>
        <Image
          src={banner.src}
          alt={banner.alt[locale]}
          width={banner.width}
          height={banner.height}
          sizes="(min-width: 1080px) 918px, 100vw"
          loading="eager"
          fetchPriority="high"
          className="mt-8 h-auto w-full"
        />
      </Section>

      <div className="border-t border-border">
        <p className="px-6 py-3 text-caption text-muted-foreground lg:px-20">{t("photosCaption")}</p>
        <ul className="grid grid-cols-2 gap-0.5 sm:gap-1 lg:grid-cols-4">
          {event.featured.map(({ src, alt }) => (
            <li key={src} className="relative aspect-2048/1365 bg-muted text-caption">
              <Image
                src={src}
                alt={alt[locale]}
                fill
                sizes="(min-width: 1080px) 270px, (min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      </div>

      <Section>
        <SectionLabel>{t("faqSection.title")}</SectionLabel>
        {/* Keeps closed answers in the HTML, for search engines and find in page. */}
        <Accordion hiddenUntilFound className="border-t border-border">
          {questions.map(({ key, title, answer, image }) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger>{title}</AccordionTrigger>
              <AccordionContent className={answerLink}>
                {answer}
                {image && (
                  <Image
                    {...image}
                    alt={image.alt}
                    sizes="(min-width: 1080px) 640px, 100vw"
                    className="mt-4 h-auto w-full max-w-[640px] border border-border"
                  />
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 wrap-break-word text-body">
          {t("faqSection.contact.prefix")}{" "}
          <a href={`mailto:${faq.email}`} className={linkClass}>
            {faq.email}
          </a>{" "}
          {t("faqSection.contact.or")}{" "}
          <a href={faq.telegramUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {t("faqSection.contact.telegram")}
          </a>
        </p>
      </Section>
    </>
  );
}
