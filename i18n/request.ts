import { getRequestConfig } from "next-intl/server";
import { defaultLocale, locales } from "./config";

// No locale routing, so existing URLs stay as they are. A page that offers English passes the
// locale explicitly (e.g. `getTranslations({ locale })`), which arrives here as `locale`.
// Reading `requestLocale` instead would read headers and make every route dynamic.
export default getRequestConfig(async ({ locale: requested }) => {
  const locale = locales.find((l) => l === requested) ?? defaultLocale;

  return {
    locale,
    timeZone: "Asia/Ho_Chi_Minh",
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
