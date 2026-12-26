import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { bwaiCloud2025 as event } from "@/content/bwai-cloud-2025";
import { site } from "@/content/site";
import { type AppLocale, ogLocales } from "@/i18n/config";
import { bwaiLanguages } from "@/lib/languages";

export async function eventMetadata(locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "bwaiCloud2025" });
  const { title, keywords, ogImage, icon } = event.meta;
  const description = locale === "en" ? event.meta.description : t("hero.description");
  const { width, height, alt } = event.banner;

  return {
    title,
    description,
    keywords,
    icons: { icon },
    alternates: {
      canonical: event.paths[locale],
      languages: bwaiLanguages,
    },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: ogLocales[locale],
      alternateLocale: ogLocales[locale === "en" ? "vi" : "en"],
      url: event.paths[locale],
      title,
      description,
      images: [{ url: ogImage, width, height, alt: alt[locale] }],
    },
  };
}
