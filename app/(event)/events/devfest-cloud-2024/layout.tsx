import { RootDocument } from "@/components/root-document";
import { SiteShell } from "@/components/site-shell";
import { devfestCloud2024 as event } from "@/content/devfest-cloud-2024";

export default function EventLayout({ children }: LayoutProps<"/events/devfest-cloud-2024">) {
  return (
    <RootDocument lang="en">
      <SiteShell lang="en" legal={event.name}>
        {children}
      </SiteShell>
    </RootDocument>
  );
}
