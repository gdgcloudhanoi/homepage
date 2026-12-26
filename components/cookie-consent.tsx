"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { ConsentBanner } from "@/components/ui/consent-banner";
import {
  isAnalyticsAvailable,
  isAnalyticsUnavailable,
  isAskingConsent,
  reopenConsent,
  setConsent,
  subscribeAnalytics,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";

const no = () => false;
const useIsAsking = () => useSyncExternalStore(subscribeAnalytics, isAskingConsent, no);

/** The question about cookies, last in the page. Only where analytics runs, until it is answered. */
export function CookieBanner() {
  const t = useTranslations("cookies");
  const isAsking = useIsAsking();
  // The photo viewer covers the page and keeps the keyboard to itself.
  const isPhoto = /^\/photos\/[^/]+$/.test(usePathname());
  if (!isAsking || isPhoto) return null;
  return (
    <ConsentBanner
      onAccept={() => setConsent(true)}
      onDecline={() => setConsent(false)}
      acceptLabel={t("accept")}
      declineLabel={t("decline")}
      label={t("label")}
      announcement={t("announcement")}
    >
      {t("question")}
    </ConsentBanner>
  );
}

/** Opens the question again. */
export function CookieSettings() {
  const t = useTranslations("cookies");
  const isAvailable = useSyncExternalStore(subscribeAnalytics, isAnalyticsAvailable, no);
  const isUnavailable = useSyncExternalStore(subscribeAnalytics, isAnalyticsUnavailable, no);
  const isAsking = useIsAsking();
  const button = useRef<HTMLButtonElement>(null);
  const isOpener = useRef(false);

  // The answer takes the focused button away with it.
  useEffect(() => {
    if (isAsking || !isOpener.current) return;
    isOpener.current = false;
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, [isAsking]);

  if (isUnavailable) return null;
  return (
    <button
      ref={button}
      type="button"
      onClick={() => {
        isOpener.current = true;
        reopenConsent();
      }}
      // Keeps its place until it is known whether it is needed, so that the text beside it stays.
      className={cn(
        "rounded-sm outline-none hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        !isAvailable && "invisible",
      )}
    >
      {t("settings")}
    </button>
  );
}
