"use client";
import { useSyncExternalStore } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { publicAnalyticsUrl } from "@/lib/analytics-policy";

// Render the same empty analytics boundary on the server and during hydration.
// The hostname cannot change during the lifetime of a document.
const subscribe = () => () => {};
const isProductionHost = () => window.location.hostname === "www.allinpokerai.com";
const serverSnapshot = () => false;

export function PublicAnalytics({ paths }: { paths: string[] }) {
  const pathname = usePathname();
  const enabled = useSyncExternalStore(subscribe, isProductionHost, serverSnapshot);
  if (!enabled || !paths.includes(pathname)) return null;
  function beforeSend(event: BeforeSendEvent) {
    const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (privacy.doNotTrack === "1" || privacy.globalPrivacyControl || event.type !== "pageview") return null;
    const url = publicAnalyticsUrl(event.url, paths);
    return url ? { ...event, url } : null;
  }
  return <Analytics mode="production" debug={false} beforeSend={beforeSend} />;
}
