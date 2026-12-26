import type { Metadata, Viewport } from "next";

import { Analytics } from "@/components/analytics";
import { site } from "@/content/site";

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

// <html> is rendered one level down (RootDocument), because an English article needs lang="en" and
// a layout here cannot know which page it wraps.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <Analytics />
    </>
  );
}
