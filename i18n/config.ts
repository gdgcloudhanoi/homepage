export const locales = ["vi", "en"] as const;

export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "vi";

/** As Open Graph writes them. */
export const ogLocales: Record<AppLocale, string> = { vi: "vi_VN", en: "en_US" };
