/**
 * Whether this deployment is the public site. Read when a request arrives, because one build can
 * serve a preview first. Any other value, or none, keeps it out of search engines.
 */
export const isPublicSite = () => process.env.SITE_ENV?.trim() === "production";
