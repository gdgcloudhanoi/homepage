import { RootDocument } from "@/components/root-document";
import { SiteShell } from "@/components/site-shell";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <RootDocument lang="vi">
      <SiteShell>{children}</SiteShell>
    </RootDocument>
  );
}
