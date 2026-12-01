"use client";

import {
  chatContextSignals,
  parseChartState,
  type AssetRef,
  type CrowdOddsSnapshot,
  type DashboardContext,
  type DashboardCrowdOdds,
  type DayStats,
  type FearGreedIndex,
  type MarketStats,
  type NewsArticle,
} from "@crypto-stocks/lib";
import { usePathname } from "next/navigation";
import { useCallback } from "react";
import useSWR from "swr";
import { useCrypto24hStats } from "../components/chart/useCrypto24hStats";
import { useWatchlist } from "./useWatchlist";

const CHART_TYPE_STORAGE_KEY = "chart_type";
const NEWS_LIMIT = 5;

interface NewsResponse {
  articles: NewsArticle[];
}

const jsonFetcher = (url: string) => fetch(url).then((res) => res.json());

/**
 * Read the chart range/type exactly as the chart renders them: the range lives
 * in the URL and the type in localStorage. Read at call time (not during render)
 * so the snapshot always matches what is on screen when the message is sent.
 */
function readChartState() {
  if (typeof window === "undefined") return parseChartState("", null);
  let storedType: string | null = null;
  try {
    storedType = window.localStorage.getItem(CHART_TYPE_STORAGE_KEY);
  } catch {
    // localStorage unavailable (private browsing) — fall back to the default.
  }
  return parseChartState(window.location.search, storedType);
}

export interface DashboardContextSnapshot {
  /** Builds a fresh snapshot with a current `capturedAt`; call right before sending. */
  buildSnapshot: () => DashboardContext;
  /** Official 24h (crypto) / daily (stocks) change, for the panel's context indicator. */
  dayChangePercent: number | null;
}

/**
 * Collects the data already visible on the dashboard for chat grounding.
 * Every SWR key/option mirrors its card component, so this hook reuses the
 * existing cache, refresh interval and in-flight request instead of fetching
 * anything twice.
 */
export function useDashboardContext({
  asset,
  livePrice,
  marketStats,
  description,
}: {
  asset: AssetRef;
  livePrice: number | null;
  marketStats: MarketStats;
  description: string | null;
}): DashboardContextSnapshot {
  const pathname = usePathname();
  const { watchlist } = useWatchlist();

  // Same key/interval as SentimentIndex. Crypto only: the Fear & Greed index is
  // a crypto-wide reading and the dashboard hides it for stocks, so a stock
  // snapshot must not quote a figure the user cannot see.
  const { data: sentiment } = useSWR<FearGreedIndex>(
    asset.kind === "crypto" ? "/api/signals/sentiment" : null,
    jsonFetcher,
    {
      refreshInterval: 60 * 60 * 1000,
      revalidateOnFocus: true,
    },
  );

  // Same key/interval as NewsFeed.
  const { data: news } = useSWR<NewsResponse>(
    `/api/news?q=${encodeURIComponent(asset.name)}`,
    jsonFetcher,
    { refreshInterval: 5 * 60_000, revalidateOnFocus: true },
  );

  // Same key as CrowdOdds at its default horizon; crypto only.
  const { data: crowdOdds } = useSWR<CrowdOddsSnapshot>(
    asset.kind === "crypto"
      ? `/api/signals/crowd-odds?symbol=${encodeURIComponent(asset.symbol)}&horizon=1D`
      : null,
    jsonFetcher,
    { refreshInterval: 30_000, revalidateOnFocus: true },
  );

  // Same keys as the day-stat hooks behind the chart header badge. The stock
  // quote is fetched here with a null key for crypto so an empty symbol never
  // becomes a request, while a stock asset still shares the header's cache.
  const cryptoDayStats = useCrypto24hStats(asset.kind === "crypto" ? asset.symbol : "");
  const { data: stockQuote } = useSWR<{ dayStats: DayStats }>(
    asset.kind === "stock"
      ? `/api/stocks/quote?symbol=${encodeURIComponent(asset.symbol)}&range=1d&interval=1m`
      : null,
    jsonFetcher,
    { refreshInterval: 30_000, revalidateOnFocus: true },
  );
  const dayStats: DayStats =
    asset.kind === "crypto"
      ? cryptoDayStats
      : (stockQuote?.dayStats ?? { changePercent: null, high: null, low: null, volume: null });

  const buildSnapshot = useCallback((): DashboardContext => {
    const market = crowdOdds?.market ?? null;

    const fearGreed = sentiment
      ? {
          value: sentiment.value,
          classification: sentiment.classification,
          timestamp: sentiment.timestamp,
        }
      : null;
    const odds: DashboardCrowdOdds | null =
      market && crowdOdds
        ? {
            horizon: "1D",
            question: market.question,
            upProbability: crowdOdds.upProbability,
            downProbability: crowdOdds.downProbability,
            endTime: crowdOdds.endTime,
          }
        : null;
    const signals = chatContextSignals(asset.kind, fearGreed, odds, new Date());

    return {
      capturedAt: new Date().toISOString(),
      section: pathname?.startsWith("/asset/") ? "asset" : "dashboard",
      asset: { name: asset.name, symbol: asset.symbol, kind: asset.kind },
      price: {
        live: livePrice ?? null,
        sessionOpen: marketStats.sessionOpen ?? null,
        high: marketStats.high ?? null,
        low: marketStats.low ?? null,
        changePercent: marketStats.changePercent ?? null,
      },
      dayStats: {
        changePercent: dayStats.changePercent ?? null,
        high: dayStats.high ?? null,
        low: dayStats.low ?? null,
        volume: dayStats.volume ?? null,
      },
      chart: readChartState(),
      signals: {
        fearGreed: signals.fearGreed,
        crowdOdds: signals.crowdOdds,
      },
      marketSession: signals.marketSession,
      news: (news?.articles ?? []).slice(0, NEWS_LIMIT).map((article) => ({
        title: article.title,
        source: article.source ?? null,
        publishedAt: article.publishedAt ?? null,
        sentiment: article.sentiment ?? null,
      })),
      watchlist: watchlist.map(({ name, symbol, kind }) => ({ name, symbol, kind })),
      description: description ?? null,
    };
  }, [
    asset,
    livePrice,
    marketStats,
    dayStats,
    sentiment,
    crowdOdds,
    news,
    watchlist,
    description,
    pathname,
  ]);

  return { buildSnapshot, dayChangePercent: dayStats.changePercent ?? null };
}
