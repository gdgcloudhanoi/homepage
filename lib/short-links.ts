import type { ShortLink } from "./db/links";

export type Redirect = { url: URL; code: 307 | 308 };

/**
 * The key in the path of /s/<key>, or null when no link can have it. Keys are case-sensitive.
 * Firestore reserves ids like `__x__`.
 */
export function parseKey(segment: string): string | null {
  let key;
  try {
    key = decodeURIComponent(segment);
  } catch {
    return null;
  }
  return key && key.length <= 1500 && !hasControl(key) && !/^__.*__$/.test(key) ? key : null;
}

/** Where the link goes now, or null when it has expired or its target is not allowed. */
export function resolveLink(link: ShortLink, base: string): Redirect | null {
  if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) return null;
  const url = parseTarget(link.url, base);
  return url && { url, code: link.code };
}

/**
 * An http(s) address, or a path of this site. Browsers read `/\host` and `/<tab>/host` as `//host`,
 * so a target with a backslash or a control character is refused, not repaired.
 */
export function parseTarget(target: string, base: string): URL | null {
  if (hasControl(target) || target.includes("\\")) return null;
  const isPath = /^\/(?!\/)/.test(target);
  if (!isPath && !/^https?:\/\/[^/]/i.test(target)) return null;
  if (!URL.canParse(target, base)) return null;
  const url = new URL(target, base);
  const site = new URL(base);
  if (isPath && url.origin !== site.origin) return null;
  // `/.//host` parses to the path `//host`, and Next sends an address of this site as its path.
  if (url.host === site.host && url.pathname.startsWith("//")) return null;
  return url;
}

const hasControl = (text: string) => /\p{Cc}/u.test(text);
