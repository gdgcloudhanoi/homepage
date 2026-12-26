import { LegalRow, SiteFooter } from "@/components/ui/site-footer";
import { footerLinks, site } from "@/content/site";
import type { AppLocale } from "@/i18n/config";

const skipLabel = { vi: "Đến nội dung chính", en: "Skip to main content" };

export function SiteShell({
  lang = "vi",
  legal = site.name,
  children,
}: {
  lang?: AppLocale;
  legal?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-background focus:px-4 focus:py-2 focus:outline-2 focus:outline-ring"
      >
        {skipLabel[lang]}
      </a>

      {/* TODO: <SiteHeader /> from @gdgcloudhanoi/site-header goes here, full width above the frame. */}

      <div className="mx-auto flex w-full max-w-frame flex-1 flex-col border-border lg:border-x lg:border-b">
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter
          links={footerLinks}
          className="[&_a]:focus-visible:outline-2 [&_a]:focus-visible:-outline-offset-2 [&_a]:focus-visible:outline-ring"
        />
      </div>
      <LegalRow className="mb-20">{legal}</LegalRow>
    </>
  );
}
