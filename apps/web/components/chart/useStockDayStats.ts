"use client";

import type { DayStats } from "@crypto-stocks/lib";
import useSWR from "swr";
import { fetchJson } from "@/lib/api-error";

const EMPTY_DAY_STATS: DayStats = { changePercent: null, high: null, low: null, volume: null };

interface QuoteResponse {
  dayStats: DayStats;
}

function isDayStats(value: unknown): value is DayStats {
  if (typeof value !== "object" || value === null) return false;
  const stats = value as Record<string, unknown>;
  return ["changePercent", "high", "low", "volume"].every(
    (key) => stats[key] === null || typeof stats[key] === "number",
  );
}

/** A failed or malformed response yields dashes, never a half-filled row. */
const fetcher = async (url: string): Promise<QuoteResponse> => {
  const payload = await fetchJson<{ dayStats?: unknown }>(url);
  if (!isDayStats(payload.dayStats)) throw new Error("Unexpected day stats response");
  return { dayStats: payload.dayStats };
};

/**
 * Only used while the chart shows the 1D window; longer ranges derive their
 * high/low/volume/change from the candles they already loaded. Always requests
 * range=1d/interval=1m — Yahoo only populates `previousClose` for 1d requests.
 * At other ranges it falls back to `chartPreviousClose`, the price from the
 * *start of that window*, which reads as a wildly wrong "today" change.
 */
export function useStockDayStats(symbol: string): DayStats {
  const { data } = useSWR<QuoteResponse>(
    symbol ? `/api/stocks/quote?symbol=${encodeURIComponent(symbol)}&range=1d&interval=1m` : null,
    fetcher,
    { refreshInterval: 30_000, revalidateOnFocus: true },
  );
  return data?.dayStats ?? EMPTY_DAY_STATS;
}
