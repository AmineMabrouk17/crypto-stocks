"use client";

import {
  chartBadge,
  decimalsForPrice,
  formatCurrency,
  formatNumber,
  type AssetRef,
  type Candle,
  type ChartBadge,
  type ChartFeedStatus,
  type ChartRange,
  type DayStats,
} from "@crypto-stocks/lib";
import { AlertTriangle, ExternalLink, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useChartRange } from "@/lib/useChartRange";
import { useChartType } from "@/lib/useChartType";
import { useIsOffline } from "@/lib/usePanelQuery";
import { AnimatedBadge, type AnimatedBadgeStatus } from "../motion/animated-badge";
import { Loader } from "../motion/loader";
import { NumberTicker } from "../motion/number-ticker";
import { ChartExportMenu } from "../chart/ChartExportMenu";
import { ChartRangeSelector } from "../chart/ChartRangeSelector";
import { ChartTypeToggle } from "../chart/ChartTypeToggle";
import { MarketSignals } from "../chart/MarketSignals";
import { PriceChart, type PriceChartHandle } from "../chart/PriceChart";
import { useCrypto24hStats } from "../chart/useCrypto24hStats";
import { useCryptoKlineStream } from "../chart/useCryptoKlineStream";
import { useStockDayStats } from "../chart/useStockDayStats";
import { useStockPolling } from "../chart/useStockPolling";
import { useSelectedAsset } from "../providers/SelectedAssetContext";
import { PriceAlertPanel } from "./PriceAlertPanel";

const BADGE_TONE: Record<ChartBadge["tone"], AnimatedBadgeStatus> = {
  loading: "loading",
  success: "success",
  neutral: "neutral",
  danger: "danger",
};

function formatVolume(volume: number): string {
  if (volume >= 1_000_000_000_000) return `${(volume / 1_000_000_000_000).toFixed(2)}T`;
  if (volume >= 1_000_000_000) return `${(volume / 1_000_000_000).toFixed(2)}B`;
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(2)}M`;
  if (volume >= 1_000) return `${(volume / 1_000).toFixed(2)}K`;
  return volume.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/** Label for the stats window loaded by the selected chart range. */
function rangeWindowLabel(range: ChartRange, kind: AssetRef["kind"]): string {
  if (range === "1D") return kind === "crypto" ? "24h" : "Today";
  return range === "ALL" ? "All-time" : range;
}

function AssetHeader({
  asset,
  status,
  price,
  stats,
  statsWindowLabel,
}: {
  asset: AssetRef;
  status: ChartFeedStatus;
  price: number | null;
  stats: DayStats;
  statsWindowLabel: string;
}) {
  const positive = (stats.changePercent ?? 0) >= 0;

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xl font-bold tracking-tight text-zinc-900 lg:text-2xl dark:text-white">
            {asset.name}
            <span className="font-mono text-xs font-medium uppercase text-zinc-500 dark:text-zinc-400">
              {asset.symbol}
            </span>
            <Link
              href={
                asset.kind === "crypto"
                  ? `/asset/${asset.symbol}?id=${encodeURIComponent(asset.id)}`
                  : `/asset/${asset.symbol}`
              }
              aria-label={`Open ${asset.symbol} full page`}
              title="Open full page"
              className="text-zinc-500 transition hover:text-signal-up dark:text-zinc-400"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </h2>
          <StatusBadge kind={asset.kind} status={status} />
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono">
          <span className="text-3xl font-extrabold tracking-tight tabular-nums text-zinc-900 lg:text-4xl dark:text-white">
            {price != null ? (
              (() => {
                const decimals = decimalsForPrice(price);
                const scale = 10 ** decimals;
                return (
                  <NumberTicker
                    value={Math.round(price * scale)}
                    duration={0.5}
                    stagger={0.02}
                    prefix="$"
                    format={(n) => formatNumber(n / scale, decimals)}
                  />
                );
              })()
            ) : (
              "—"
            )}
          </span>
          {stats.changePercent != null && (
            <span
              className={`text-sm font-semibold tabular-nums ${
                positive ? "text-signal-up" : "text-signal-down"
              }`}
            >
              {positive ? "+" : ""}
              {stats.changePercent.toFixed(2)}%{" "}
              <span className="font-sans text-xs font-normal text-zinc-500 dark:text-zinc-400">
                ({statsWindowLabel})
              </span>
            </span>
          )}
        </div>
      </div>

      <StatsRow stats={stats} statsWindowLabel={statsWindowLabel} />
    </div>
  );
}

/**
 * The badge is a claim about the feed, so it is derived from the feed state:
 * never "Live" for a failed quote, and never "Live" for a polled stock snapshot
 * — that one is labelled by its trading session instead.
 */
function StatusBadge({ kind, status }: { kind: AssetRef["kind"]; status: ChartFeedStatus }) {
  const badge = chartBadge(kind, status, new Date());
  return (
    <AnimatedBadge
      status={BADGE_TONE[badge.tone]}
      size="sm"
      contentKey={badge.label}
      className="font-mono uppercase tracking-wide"
    >
      {badge.label}
    </AnimatedBadge>
  );
}

/**
 * Always renders all three segments, with an em dash for anything that has not
 * arrived. Inserting this row after load used to push the chart, the signals
 * and everything below it down ~48px.
 */
function StatsRow({ stats, statsWindowLabel }: { stats: DayStats; statsWindowLabel: string }) {
  const volumeLabel = statsWindowLabel === "24h" || statsWindowLabel === "Today"
    ? "Volume"
    : `Volume (${statsWindowLabel})`;
  const segments: { label: string; value: string }[] = [
    { label: `${statsWindowLabel} High`, value: stats.high != null ? formatCurrency(stats.high) : "—" },
    { label: `${statsWindowLabel} Low`, value: stats.low != null ? formatCurrency(stats.low) : "—" },
    { label: volumeLabel, value: stats.volume != null ? formatVolume(stats.volume) : "—" },
  ];

  return (
    <div className="flex min-h-[52px] flex-wrap items-center rounded-2xl border border-black/5 bg-black/[0.03] p-2 dark:border-white/[0.05] dark:bg-white/[0.03]">
      {segments.map((seg, i) => (
        <div key={seg.label} className="flex items-center gap-x-3 sm:gap-x-4">
          {i > 0 && (
            <span
              className="mx-1 h-5 w-px shrink-0 bg-black/10 sm:mx-0 dark:bg-white/[0.08]"
              aria-hidden
            />
          )}
          <span className="px-1">
            <span className="block font-sans text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              {seg.label}
            </span>
            <span className="text-sm font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
              {seg.value}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** Inline failure strip: what is missing, and the one action that retries it. */
function ChartNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-2.5 py-1.5 text-[11px] leading-snug text-amber-800 dark:text-amber-300"
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-600/30 bg-white/70 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-amber-800 transition hover:border-amber-600/50 hover:text-amber-900 dark:border-amber-400/30 dark:bg-white/[0.06] dark:text-amber-200 dark:hover:text-amber-100"
      >
        <RefreshCw className="h-3 w-3" aria-hidden />
        Retry
      </button>
    </div>
  );
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportCandlesToCsv(asset: AssetRef, range: ChartRange, candles: Candle[]) {
  const header = "Time,Open,High,Low,Close";
  const rows = candles.map((c) => {
    const iso = new Date(c.time * 1000).toISOString();
    return `${iso},${c.open},${c.high},${c.low},${c.close}`;
  });
  const csv = [header, ...rows].join("\n");
  downloadTextFile(`${asset.symbol}_${range}.csv`, csv, "text/csv;charset=utf-8;");
}

export function AssetChartPanel({
  asset,
  showSignals = true,
}: {
  asset: AssetRef;
  showSignals?: boolean;
}) {
  const [chartHandle, setChartHandle] = useState<PriceChartHandle | null>(null);
  const { range, setRange } = useChartRange();
  const [chartType, setChartType] = useChartType();
  const handleReady = useCallback((handle: PriceChartHandle) => setChartHandle(handle), []);
  const offline = useIsOffline();

  const { setLivePrice, setMarketStats } = useSelectedAsset();

  const isCrypto = asset.kind === "crypto";
  const isDayRange = range === "1D";

  const {
    price: cryptoPrice,
    stats: cryptoStats,
    status: cryptoStatus,
    seeding: cryptoSeeding,
    historyError,
    retryHistory,
  } = useCryptoKlineStream(
    isCrypto ? asset.symbol : "",
    range,
    isCrypto ? chartHandle : null,
  );
  const cryptoDayStats = useCrypto24hStats(isCrypto && isDayRange ? asset.symbol : "");

  const {
    price: stockPrice,
    stats: stockStats,
    status: stockStatus,
    seeding: stockSeeding,
    retry: retryStock,
  } = useStockPolling(
    !isCrypto ? asset.symbol : "",
    range,
    !isCrypto ? chartHandle : null,
  );
  const stockDayStats = useStockDayStats(!isCrypto && isDayRange ? asset.symbol : "");

  const price = isCrypto ? cryptoPrice : stockPrice;
  const stats = isCrypto ? cryptoStats : stockStats;
  const status = isCrypto ? cryptoStatus : stockStatus;
  const streamSeeding = isCrypto ? cryptoSeeding : stockSeeding;
  const dayStats = isCrypto ? cryptoDayStats : stockDayStats;
  // 1D keeps the official 24h/daily change; every other range summarises its
  // own candles so high, low, volume and change all follow the selector.
  const headerStats: DayStats =
    isDayRange && dayStats.changePercent != null ? dayStats : stats;
  const statsWindowLabel = rangeWindowLabel(range, asset.kind);

  const notice = isCrypto
    ? historyError
      ? {
          message: offline
            ? "You're offline. Chart history couldn't load — showing live ticks only."
            : "Chart history couldn't load — showing live ticks only.",
          retry: retryHistory,
        }
      : null
    : status === "error"
      ? {
          message: offline
            ? "You're offline. This quote couldn't load."
            : "This quote couldn't load — the chart may be empty.",
          retry: retryStock,
        }
      : null;

  useEffect(() => {
    setLivePrice(price);
    setMarketStats(stats);
  }, [price, stats, setLivePrice, setMarketStats]);

  const handleExportCsv = useCallback(() => {
    if (!chartHandle) return;
    const candles = chartHandle.getData();
    if (candles.length === 0) return;
    exportCandlesToCsv(asset, range, candles);
  }, [chartHandle, asset, range]);

  return (
    <div className="glass-tile relative flex flex-col gap-4 overflow-hidden rounded-3xl p-4 sm:p-5 lg:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div className="relative z-10 flex flex-col gap-4">
        <AssetHeader asset={asset} status={status} price={price} stats={headerStats} statsWindowLabel={statsWindowLabel} />

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chart view">
            <div className="inline-flex items-center gap-1 rounded-xl border border-black/5 bg-black/[0.03] p-1 dark:border-white/[0.06] dark:bg-white/[0.04]">
              <ChartRangeSelector range={range} onChange={setRange} />
            </div>
            <ChartTypeToggle chartType={chartType} onChange={setChartType} />
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Chart actions">
            <PriceAlertPanel asset={asset} price={price} />
            <ChartExportMenu assetSymbol={asset.symbol} disabled={!chartHandle} onExportCsv={handleExportCsv} />
          </div>
        </div>

        <div className="relative">
          {streamSeeding && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-sm dark:bg-zinc-950/50">
              <Loader variant="dots" size={28} />
            </div>
          )}
          <PriceChart height={320} onReady={handleReady} timeVisible={range === "1D" || range === "1W"} chartType={chartType} />
        </div>

        {notice && <ChartNotice message={notice.message} onRetry={notice.retry} />}

        <p className="-mt-2 px-0.5 text-right font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
          Charts by{" "}
          <a
            href="https://www.tradingview.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-dotted underline-offset-2 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            TradingView Lightweight Charts™
          </a>
        </p>

        {showSignals && <MarketSignals asset={asset} />}
      </div>
    </div>
  );
}
