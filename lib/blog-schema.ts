import { z } from "zod";

// The `metadata` export of every file in posts/.
export const postMetaSchema = z.strictObject({
  title: z.string().min(1),
  description: z.string().min(1),
  author: z.string().min(1),
  // Profile URLs of the author, shown as icons next to the name.
  socials: z.partialRecord(z.enum(["github", "linkedin", "facebook", "instagram", "x"]), z.url()).optional(),
  publishedAt: z.iso.date(),
  lang: z.enum(["vi", "en"]),
  // Slug of the same post in the other language.
  translation: z.string().optional(),
  // Show the latest album photos above the title.
  photos: z.boolean().optional(),
  // Open Graph image URL (absolute or site path, 1200x630); defaults to /opengraph-image.jpg.
  image: z.string().optional(),
});

export type PostMeta = z.infer<typeof postMetaSchema>;
