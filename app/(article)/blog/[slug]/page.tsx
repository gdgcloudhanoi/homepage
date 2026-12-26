import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PhotoPreview } from "@/components/photo-preview";
import { NoticeBar } from "@/components/ui/notice-bar";
import { FacebookIcon, GitHubIcon, InstagramIcon, LinkedInIcon, XIcon } from "@/components/ui/social";
import { site } from "@/content/site";
import type { AppLocale } from "@/i18n/config";
import { getPost, posts } from "@/lib/blog";

const socialIcons = {
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  x: XIcon,
};

const locales: Record<AppLocale, { og: string; date: Intl.DateTimeFormat }> = {
  vi: { og: "vi_VN", date: new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "UTC" }) },
  en: { og: "en_US", date: new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }) },
};

// See the note in layout.tsx; the page has to opt out too.
export const instant = false;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { slug, meta } = post;
  const url = `/blog/${slug}`;
  const translation = meta.translation ? getPost(meta.translation) : undefined;
  const versions = translation && {
    [meta.lang]: url,
    [translation.meta.lang]: `/blog/${translation.slug}`,
  };

  return {
    title: meta.title,
    description: meta.description,
    authors: [{ name: meta.author }],
    alternates: {
      canonical: url,
      // Vietnamese is the site's language, so it also answers for readers of any other one.
      languages: versions && { ...versions, "x-default": versions.vi },
    },
    openGraph: {
      type: "article",
      siteName: site.name,
      locale: locales[meta.lang].og,
      url,
      title: meta.title,
      description: meta.description,
      publishedTime: meta.publishedAt,
      authors: [meta.author],
      // Setting openGraph here drops the inherited app/opengraph-image.jpg.
      images: [
        meta.image
          ? { url: meta.image, alt: meta.title }
          : { url: site.ogImage, width: 1200, height: 630, alt: meta.title },
      ],
    },
  };
}

const crumbClass =
  "rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { meta, Content } = post;
  const translation = meta.translation ? getPost(meta.translation) : undefined;
  const t = await getTranslations({ locale: meta.lang, namespace: "blog" });

  return (
    <>
      {translation && (
        // Written in the language it leads to.
        <NoticeBar
          label={t("otherLanguage")}
          href={`/blog/${translation.slug}`}
          linkComponent={Link}
          lang={translation.meta.lang}
          hrefLang={translation.meta.lang}
        />
      )}

      {meta.photos && <PhotoPreview lang={meta.lang} />}

      <article className="px-6 py-12 lg:px-20 lg:py-16">
        <header className="border-b border-border pb-8">
          <nav aria-label="Breadcrumb" className="mb-4 text-caption text-muted-foreground">
            <Link href="/" className={crumbClass}>
              {t("home")}
            </Link>
            <span aria-hidden> / </span>
            <Link href="/blog" className={crumbClass}>
              {t("index")}
            </Link>
          </nav>
          <h1 className="text-[1.75rem] leading-normal font-bold text-balance wrap-break-word md:text-display">
            {meta.title}
          </h1>
          <p className="mt-2 text-body">{meta.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground">
            <span>{meta.author}</span>
            {meta.socials && (
              <ul className="flex flex-wrap items-center">
                {Object.entries(meta.socials).map(([network, href]) => {
                  const Icon = socialIcons[network as keyof typeof socialIcons];
                  return (
                    <li key={network}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex rounded-sm p-1.5 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Icon className="size-4" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
            <span aria-hidden>·</span>
            <time dateTime={meta.publishedAt}>
              {locales[meta.lang].date.format(new Date(meta.publishedAt))}
            </time>
          </div>
        </header>
        <div className="article-body mt-8">
          <Content />
        </div>
      </article>
    </>
  );
}
