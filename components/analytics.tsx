"use client";

import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useEffect } from "react";

import { cleanAddress, startAnalytics, track, trackPageView } from "@/lib/analytics";

const reportWebVitals: Parameters<typeof useReportWebVitals>[0] = (metric) => {
  const { name, id, value, delta, rating, navigationURL } = metric;
  if (name !== "LCP" && name !== "INP" && name !== "CLS") return;
  track(name, {
    value: delta,
    metric_id: id,
    metric_value: value,
    metric_delta: delta,
    metric_rating: rating,
    // The page it was measured on, which the visitor may have left.
    ...(navigationURL && { page_location: cleanAddress(navigationURL) }),
  });
};

/** Page views and web vitals. In the root layout, which stays while the pages change. */
export function Analytics() {
  const pathname = usePathname();
  useReportWebVitals(reportWebVitals);
  useEffect(() => {
    void startAnalytics();
  }, []);
  useEffect(() => {
    if (document.title) return trackPageView();
    // After a navigation that was not prefetched, the title comes a moment after the page.
    const observer = new MutationObserver(() => {
      if (!document.title) return;
      observer.disconnect();
      trackPageView();
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}
