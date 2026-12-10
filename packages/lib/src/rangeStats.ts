import type { Candle, MarketStats } from "./types";

const EMPTY_STATS: MarketStats = {
  sessionOpen: null,
  high: null,
  low: null,
  volume: null,
  changePercent: null,
};

/**
 * Summarise the candles loaded for a chart range into the header stats.
 *
 * The window's open is the first candle's open; the percentage is measured
 * against the latest price when one is supplied, otherwise the last close.
 * Volume is the sum of the per-candle volumes the feed provided — null when
 * the feed has no volume data for this range.
 */
export function rangeStats(
  candles: readonly Candle[],
  latestPrice?: number | null,
): MarketStats {
  if (candles.length === 0) return EMPTY_STATS;

  let high = -Infinity;
  let low = Infinity;
  let volume: number | null = null;

  for (const candle of candles) {
    if (Number.isFinite(candle.high)) high = Math.max(high, candle.high);
    if (Number.isFinite(candle.low)) low = Math.min(low, candle.low);
    if (typeof candle.volume === "number" && Number.isFinite(candle.volume)) {
      volume = (volume ?? 0) + candle.volume;
    }
  }

  const first = candles[0];
  const last = candles[candles.length - 1];
  const sessionOpen = Number.isFinite(first?.open) ? first.open : null;
  const close = latestPrice ?? last?.close ?? null;
  const changePercent =
    sessionOpen != null && sessionOpen !== 0 && close != null
      ? ((close - sessionOpen) / sessionOpen) * 100
      : null;

  return {
    sessionOpen,
    high: Number.isFinite(high) ? high : null,
    low: Number.isFinite(low) ? low : null,
    volume,
    changePercent,
  };
}
