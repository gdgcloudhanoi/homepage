import { createCn } from "cn/config"

/**
 * Merges class names; later Tailwind classes win over conflicting earlier ones.
 *
 * The theme's own text sizes must be declared here. Otherwise `text-caption`
 * is taken for a text colour and dropped when a real one follows it.
 */
export const cn = createCn({
  extend: { theme: { text: ["display", "caption", "code"] } },
})
