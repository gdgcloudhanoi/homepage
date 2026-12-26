import { getTranslations } from "next-intl/server";
import { Google_Sans } from "next/font/google";

import { CookieBanner } from "@/components/cookie-consent";
import { PageFrame } from "@/components/page-frame";
import type { AppLocale } from "@/i18n/config";
import "@/app/globals.css";

const googleSans = Google_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  adjustFontFallback: false,
  // The first one is in globals.css.
  fallback: [
    "Google Sans Fallback",
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "Segoe UI",
    "Roboto",
    "sans-serif",
  ],
});

export async function RootDocument({
  lang,
  children,
}: {
  lang: AppLocale;
  children: React.ReactNode;
}) {
  const t = await getTranslations({ locale: lang, namespace: "cookies" });

  return (
    <html lang={lang} className={`${googleSans.variable} h-full antialiased`}>
      <body>
        {/* The banner is not in here: the room it takes would move the footer of a short page. */}
        <PageFrame>{children}</PageFrame>
        <CookieBanner
          acceptLabel={t("accept")}
          declineLabel={t("decline")}
          label={t("label")}
          announcement={t("announcement")}
        >
          {t("question")}
        </CookieBanner>
      </body>
    </html>
  );
}
