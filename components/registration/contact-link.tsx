import { site } from "@/content/site";

export const ContactLink = () => (
  <a
    href={`mailto:${site.email}`}
    className="rounded-sm wrap-anywhere text-foreground underline underline-offset-4 outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
  >
    {site.email}
  </a>
);
