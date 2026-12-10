"use client";

import {
  parseStockQuote,
  rangeStats,
  stockPollingIntervalMs,
  yahooRangeConfig,
  type ChartFeedStatus,
  type ChartRange,
  type MarketStats,
  type StockQuote,
} from "@crypto-stocks/lib";
import { useEffect, useMemo, useRef } from "react";
import useSWR from "swr";
import { fetchJson } from "@/lib/api-error";
import type { PriceChartHandle } from "./PriceChart";

function computeStats(data: StockQuote | undefined): MarketStats {
  const candles = data?.candles;
  if (!candles?.length || data?.price == null) {
    return { sessionOpen: null, high: null, low: null, volume: null, changePercent: null };
  }
  return rangeStats(candles, data.price);
}

/**
 * `fetchJson` rejects on any non-2xx response and `parseStockQuote` rejects a
 * 200 that cannot be drawn, so a failed quote becomes `error` instead of a
 * payload with no price. Without both checks the header painted "Live" over an
 * empty chart — see the audit's critical finding.
 */
const fetcher = async (url: string) => parseStockQuote(await fetchJson<unknown>(url));

export function useStockPolling(symbol: string, range: ChartRange, chart: PriceChartHandle | null) {
  const { range: yahooRange, interval } = yahooRangeConfig(range);
  const { data, error, mutate } = useSWR<StockQuote>(
    symbol
      ? `/api/stocks/quote?symbol=${encodeURIComponent(symbol)}&range=${yahooRange}&interval=${interval}`
      : null,
    fetcher,
    { refreshInterval: stockPollingIntervalMs(range), revalidateOnFocus: true },
  );
  const seededRef = useRef<string | null>(null);
  const seedKey = `${symbol}:${range}`;

  useEffect(() => {
    seededRef.current = null;
  }, [seedKey]);

  useEffect(() => {
    if (!chart || !data?.candles?.length) return;
    if (seededRef.current !== seedKey) {
      chart.setData(data.candles);
      seededRef.current = seedKey;
    } else {
      const last = data.candles[data.candles.length - 1];
      if (last) chart.update(last);
    }
  }, [chart, data, seedKey]);

  const stats = useMemo(() => computeStats(data), [data]);

  // A quote without a price is not a quote: report it as a failure so the badge
  // cannot claim a session the panel has no number for.
  let status: ChartFeedStatus;
  if (error) status = "error";
  else if (!data) status = "connecting";
  else status = data.price == null ? "error" : "open";

  return {
    price: data?.price ?? null,
    stats,
    status,
    seeding: !data && !error,
    retry: () => void mutate().catch(() => undefined),
  };
}
