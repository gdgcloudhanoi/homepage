import { site } from "@/content/site";

// Google Analytics as on the old site: plain gtag.js with Consent Mode. Until a visitor agrees,
// Google gets pings without cookies and stores nothing. In the browser only.

export type AnalyticsEvent =
  | "register_click"
  | "register_invalid"
  | "register_duplicate"
  | "register_failed"
  | "sign_up"
  | "photo_view"
  | "photo_download"
  | "photo_share"
  | "LCP"
  | "INP"
  | "CLS";

/** Never anything about a person, or that a person typed. */
type Params = Record<string, string | number | undefined>;
type Gtag = (...args: unknown[]) => void;
type Consent = "granted" | "denied";

const HOST = new URL(site.url).hostname;
/** The key of the old site, so that its visitors are not asked again. */
const CONSENT_KEY = "analytics-consent";

// ---- Addresses ----

// `ticket` lets its holder in. The others are what Google Analytics takes for a site search: it
// reads them from the address by itself, and this site has none.
const privateParams = ["ticket", "q", "s", "search", "query", "keyword"];

/** Whether gtag.js, which can read the address, must not be on the page. */
export const isPrivateAddress = (address: string) => {
  const { searchParams } = new URL(address);
  return privateParams.some((name) => searchParams.has(name));
};

/** The address without anything but utm_* after its path. */
export function cleanAddress(address: string): string {
  const { origin, pathname, searchParams } = new URL(address);
  const kept = [...searchParams].filter(([name]) => name.startsWith("utm_"));
  return `${origin}${pathname}${kept.length ? `?${new URLSearchParams(kept)}` : ""}`;
}

/** Of another site only its name, which is what browsers tell by default. */
export function cleanReferrer(referrer: string): string {
  if (!URL.canParse(referrer)) return "";
  const { origin, hostname } = new URL(referrer);
  return hostname === HOST ? cleanAddress(referrer) : `${origin}/`;
}

// ---- State ----

/** Whether this page can be measured: unknown until the server has told the measurement ID. */
let availability: "unknown" | "available" | "unavailable" = "unknown";
let gtag: Gtag | undefined;
/** What happened before gtag was there. */
let waiting: ((gtag: Gtag) => void)[] = [];
/** The last page view, which also goes with every event after it. */
let page: { page_location: string; page_referrer: string; page_title: string } | undefined;
/** The answer given in this tab, for browsers that do not store it. */
let answer: Consent | undefined;
let isReopened = false;

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function subscribeAnalytics(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const isAnalyticsAvailable = () => availability === "available";
export const isAnalyticsUnavailable = () => availability === "unavailable";

// ---- Consent ----

export function readConsent(): Consent | null {
  if (answer) return answer;
  try {
    const stored = localStorage.getItem(CONSENT_KEY);
    return stored === "granted" || stored === "denied" ? stored : null;
  } catch {
    return null;
  }
}

/** Whether to show the question. */
export const isAskingConsent = () =>
  isAnalyticsAvailable() && (isReopened || readConsent() === null);

// The site has no ads, so their signals stay denied whatever the visitor answers.
const consentSettings = () => ({
  analytics_storage: readConsent() === "granted" ? "granted" : "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
});

function deleteCookies() {
  for (const cookie of document.cookie.split("; ")) {
    const [name] = cookie.split("=");
    if (!name.startsWith("_ga")) continue;
    for (const domain of ["", `; domain=.${HOST}`]) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
  }
}

function applyConsent() {
  gtag?.("consent", "update", consentSettings());
  // After gtag knows, or it could write them again.
  if (readConsent() !== "granted") deleteCookies();
  notify();
}

export function setConsent(isGranted: boolean) {
  answer = isGranted ? "granted" : "denied";
  isReopened = false;
  try {
    localStorage.setItem(CONSENT_KEY, answer);
  } catch {}
  applyConsent();
}

/** Asks again. Until there is a new answer, the last one holds. */
export function reopenConsent() {
  isReopened = true;
  notify();
}

// ---- Events ----

function withGtag(send: (gtag: Gtag) => void) {
  if (availability === "unavailable" || isPrivateAddress(location.href)) return;
  if (gtag) send(gtag);
  else waiting.push(send);
}

export function track(name: AnalyticsEvent, params: Params = {}) {
  if (process.env.NODE_ENV === "development") console.debug("[analytics]", name, params);
  // An effect of a page can come before its page view, which sets the address for the rest.
  const event = { page_location: cleanAddress(location.href), ...params };
  withGtag((gtag) => gtag("event", name, event));
}

/** Call it when the page has its title. */
export function trackPageView() {
  const page_location = cleanAddress(location.href);
  if (page?.page_location === page_location) return;
  const next = {
    page_location,
    page_referrer: page?.page_location ?? cleanReferrer(document.referrer),
    page_title: document.title,
  };
  page = next;
  const page_path = location.pathname;
  withGtag((gtag) => {
    // Also for the events that gtag.js sends by itself, which would read the address of the page.
    gtag("set", next);
    gtag("event", "page_view", { ...next, page_path });
  });
}

// ---- Start ----

async function readMeasurementId(): Promise<string | null> {
  if (process.env.NODE_ENV !== "production" || location.hostname !== HOST) return null;
  // For as long as this document lives: its address stays in the browser's records of it.
  if (isPrivateAddress(location.href)) return null;
  // The page comes first.
  if (document.readyState !== "complete") {
    await new Promise((resolve) => addEventListener("load", resolve, { once: true }));
  }
  const response = await fetch("/measurement-id");
  return response.ok ? (await response.json()).measurementId : null;
}

let isStarted = false;

/** Loads gtag.js where the site is measured: on its own address, with a measurement ID. */
export async function startAnalytics() {
  if (isStarted) return;
  isStarted = true;
  const measurementId = await readMeasurementId().catch(() => null);
  if (!measurementId) {
    availability = "unavailable";
    waiting = [];
    return notify();
  }

  const dataLayer: unknown[] = ((window as { dataLayer?: unknown[] }).dataLayer ??= []);
  const send: Gtag = function () {
    // gtag.js puts a function of its own in place of `push`. When that fails, only the numbers do.
    try {
      // It only accepts the Arguments object, not an array.
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    } catch {}
  };
  send("consent", "default", consentSettings());
  send("js", new Date());
  // Not in the config, which would win over what a later page sets.
  if (page) send("set", page);
  send("config", measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  gtag = send;
  for (const sendWaiting of waiting) sendWaiting(send);
  waiting = [];

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.append(script);

  // Answered in another tab.
  addEventListener("storage", ({ key }) => {
    if (key !== CONSENT_KEY && key !== null) return;
    answer = undefined;
    applyConsent();
  });
  availability = "available";
  notify();
}
