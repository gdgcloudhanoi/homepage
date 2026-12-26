import { notFound } from "next/navigation";

import { RootDocument } from "@/components/root-document";
import { SiteShell } from "@/components/site-shell";
import { getPost } from "@/lib/blog";

import "./article.css";

// <html lang> depends on the slug, so this segment has no shell shared between posts to show first.
// Both posts are prerendered; this only silences the development check for that.
export const instant = false;

export default async function ArticleLayout({ children, params }: LayoutProps<"/blog/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { lang } = post.meta;

  return (
    <RootDocument lang={lang}>
      <SiteShell lang={lang}>{children}</SiteShell>
    </RootDocument>
  );
}
