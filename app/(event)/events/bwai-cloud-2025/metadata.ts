import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { bwaiCloud2025 as event } from "@/content/bwai-cloud-2025";
import { site } from "@/content/site";
import type { AppLocale } from "@/i18n/config";

export const paths: Record<AppLocale, string> = { en: event.path, vi: `${event.path}/vi` };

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
      canonical: paths[locale],
      // This page has always been English unless the reader chose otherwise.
      languages: { ...paths, "x-default": paths.en },
    },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: locale === "en" ? "en_US" : "vi_VN",
      url: paths[locale],
      title,
      description,
      images: [{ url: ogImage, width, height, alt: alt[locale] }],
    },
  };
}
