import Link from "next/link";

import { site } from "@/content/site";

// Addresses written out in the answers, and where they lead.
const links: Record<string, string> = {
  "gdg.community.dev/gdg-cloud-hanoi": site.community,
  "gdgcloudhanoi.dev/photos": "/photos",
  [site.email]: `mailto:${site.email}`,
  "t.me/GDGCloudHanoi": site.telegram,
};

const addresses = new RegExp(
  `(${Object.keys(links)
    .map((address) => address.replaceAll(".", "\\."))
    .join("|")})`,
);

export function FaqAnswer({ text }: { text: string }) {
  return text.split(addresses).map((part) => {
    const href = links[part];
    if (!href) return part;
    if (href.startsWith("/")) {
      return (
        <Link key={part} href={href}>
          {part}
        </Link>
      );
    }
    return (
      <a
        key={part}
        href={href}
        {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
      >
        {part}
      </a>
    );
  });
}
