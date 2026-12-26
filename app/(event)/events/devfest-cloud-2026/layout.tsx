import { RootDocument } from "@/components/root-document";
import { SiteShell } from "@/components/site-shell";
import { devfestCloud2026 } from "@/content/devfest-cloud-2026";

// Outside (site) so the legal row under the frame can name the event.
export default function EventLayout({ children }: LayoutProps<"/events/devfest-cloud-2026">) {
  return (
    <RootDocument lang="vi">
      <SiteShell legal={devfestCloud2026.legal}>{children}</SiteShell>
    </RootDocument>
  );
}
