import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Google_Sans } from "next/font/google";

import { CookieBanner } from "@/components/cookie-consent";
import { PageFrame } from "@/components/page-frame";
import type { AppLocale } from "@/i18n/config";
import "@/app/globals.css";

const googleSans = Google_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  adjustFontFallback: false,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
});

export async function RootDocument({
  lang,
  children,
}: {
  lang: AppLocale;
  children: React.ReactNode;
}) {
  const messages = await getMessages({ locale: lang });

  return (
    <html lang={lang} className={`${googleSans.variable} h-full antialiased`}>
      <body>
        <NextIntlClientProvider locale={lang} messages={messages}>
          {/* The banner is not in here: the room it takes would move the footer of a short page. */}
          <PageFrame>{children}</PageFrame>
          <CookieBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
