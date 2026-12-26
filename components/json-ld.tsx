import type { StructuredData } from "@/lib/structured-data";

/** What the page says, for search engines. */
export function JsonLd({ data }: { data: StructuredData }) {
  // "<" could end the script early, and JSON reads the escape as the same character.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
