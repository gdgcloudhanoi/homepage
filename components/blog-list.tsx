import { PendingLink } from "@/components/pending-link";
import { getPostPairs, type Post } from "@/lib/blog";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const languageNames = { vi: "Tiếng Việt", en: "English" };

function PostLink({ post, className }: { post: Post; className?: string }) {
  return (
    <PendingLink
      href={`/blog/${post.slug}`}
      lang={post.meta.lang}
      hrefLang={post.meta.lang}
      className={className}
    >
      {post.meta.title}
    </PendingLink>
  );
}

/** Every article once, in Vietnamese when it exists, with a link to its other version. */
export function BlogList() {
  return (
    <ul className="border-t border-border">
      {getPostPairs().map(({ vi, en }) => {
        const post = vi ?? en;
        if (!post) return null;
        const { slug, meta } = post;
        const translation = post === vi ? en : undefined;

        return (
          <li key={slug} className="border-b border-border py-4">
            <p className="text-caption text-muted-foreground">
              <time dateTime={meta.publishedAt}>{dateFormat.format(new Date(meta.publishedAt))}</time>
              {" · "}
              {meta.author}
            </p>
            <h3 className="font-medium">
              <PostLink post={post} className="underline underline-offset-4" />
            </h3>
            <p lang={meta.lang} className="mt-1 max-w-2xl text-body">
              {meta.description}
            </p>
            {translation && (
              <p className="mt-3">
                <span className="text-muted-foreground">{languageNames[translation.meta.lang]}: </span>
                <PostLink post={translation} className="underline underline-offset-4" />
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
