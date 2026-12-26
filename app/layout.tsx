import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { Google_Sans } from "next/font/google";
import { site } from "@/content/site";
import "./globals.css";

const googleSans = Google_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  adjustFontFallback: false,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "vi_VN",
    title: site.name,
    description: site.description,
  },
  twitter: { card: "summary_large_image", site: site.twitterHandle },
};

export const viewport: Viewport = { colorScheme: "light" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();

  return (
    <html lang={locale} className={`${googleSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
