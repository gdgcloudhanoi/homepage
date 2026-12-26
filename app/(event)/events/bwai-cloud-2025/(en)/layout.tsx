import { RootDocument } from "@/components/root-document";
import { SiteShell } from "@/components/site-shell";
import { bwaiCloud2025 } from "@/content/bwai-cloud-2025";

export default function EventLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootDocument lang="en">
      <SiteShell lang="en" legal={bwaiCloud2025.meta.title}>
        {children}
      </SiteShell>
    </RootDocument>
  );
}
