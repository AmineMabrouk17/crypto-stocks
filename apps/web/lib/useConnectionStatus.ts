"use client";

import type { ChartFeedStatus } from "@crypto-stocks/lib";
import { useEffect, useState } from "react";

/**
 * Cross-component channel for the live chart socket. The socket lives inside
 * the chart panel; one notice at the app root needs to know when it drops.
 */
export const FEED_STATUS_EVENT = "crypto-stocks:feed-status";

export interface FeedStatusDetail {
  symbol: string;
  /** `null` means no stream is running (stocks, or no crypto asset open). */
  status: ChartFeedStatus | null;
}

export function announceFeedStatus(detail: FeedStatusDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<FeedStatusDetail>(FEED_STATUS_EVENT, { detail }));
}

/**
 * Browser connectivity plus the live feed's own status. The two are reported
 * separately because they fail differently: the browser can be offline while
 * the socket has not noticed yet, and the socket can drop with the network up.
 */
export function useConnectionStatus() {
  const [online, setOnline] = useState(true);
  const [feed, setFeed] = useState<ChartFeedStatus | null>(null);
  const [downSince, setDownSince] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  useEffect(() => {
    const onFeed = (event: Event) => {
      const detail = (event as CustomEvent<FeedStatusDetail>).detail;
      if (!detail) return;
      setFeed(detail.status);
      setDownSince((previous) => (detail.status === "closed" ? (previous ?? Date.now()) : null));
    };
    window.addEventListener(FEED_STATUS_EVENT, onFeed);
    return () => window.removeEventListener(FEED_STATUS_EVENT, onFeed);
  }, []);

  useEffect(() => {
    if (downSince === null) return;
    const tick = () => setNow(Date.now());
    const raf = window.requestAnimationFrame(tick);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [downSince]);

  return {
    online,
    feed,
    feedDownForMs: downSince === null ? 0 : Math.max(0, now - downSince),
  };
}
