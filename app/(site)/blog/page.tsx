import type { Metadata } from "next";
import Link from "next/link";

import { BlogList } from "@/components/blog-list";
import { JsonLd } from "@/components/json-ld";
import { Section } from "@/components/ui/section";
import { blogSection } from "@/content/home";
import { site } from "@/content/site";
import { breadcrumbs } from "@/lib/structured-data";

const title = blogSection.title;
const description = `Bài viết của ${site.name}.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "vi_VN",
    url: "/blog",
    title,
    description,
    // Setting openGraph here drops the inherited app/opengraph-image.jpg.
    images: [{ url: site.ogImage, width: 1200, height: 630, alt: title }],
  },
};

export default function Page() {
  return (
    <Section>
      <JsonLd
        data={breadcrumbs({ name: "Trang chủ", path: "/" }, { name: title, path: "/blog" })}
      />
      <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
        <Link
          href="/"
          className="rounded-sm underline underline-offset-4 outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          Trang chủ
        </Link>
      </nav>
      <h1 className="mb-6 text-[1.75rem] leading-normal font-bold md:text-display">{title}</h1>
      <BlogList headingLevel="h2" />
    </Section>
  );
}
