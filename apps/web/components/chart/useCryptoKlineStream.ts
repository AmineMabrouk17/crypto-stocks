"use client";

import {
  binanceRangeConfig,
  fetchKlines,
  klineStreamUrl,
  parseKlineMessage,
  rangeStats,
  type ChartFeedStatus,
  type ChartRange,
  type MarketStats,
} from "@crypto-stocks/lib";
import { useCallback, useEffect, useRef, useState } from "react";
import { announceFeedStatus } from "@/lib/useConnectionStatus";
import type { PriceChartHandle } from "./PriceChart";

const MAX_BACKOFF_MS = 30_000;
const EMPTY_STATS: MarketStats = {
  sessionOpen: null,
  high: null,
  low: null,
  volume: null,
  changePercent: null,
};

export function useCryptoKlineStream(
  symbol: string,
  range: ChartRange,
  chart: PriceChartHandle | null,
) {
  const [price, setPrice] = useState<number | null>(null);
  // Tag stats with the symbol+range they summarise so a switch immediately
  // hides the previous window's numbers instead of putting them under the new label.
  const [statsState, setStatsState] = useState<{ key: string; stats: MarketStats }>({
    key: "",
    stats: EMPTY_STATS,
  });
  const [status, setStatus] = useState<ChartFeedStatus>("connecting");
  const [seeding, setSeeding] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const backoffRef = useRef(1000);
  const closedByEffectRef = useRef(false);
  const sessionOpenRef = useRef<number | null>(null);
  const highRef = useRef<number | null>(null);
  const lowRef = useRef<number | null>(null);
  const volumeRef = useRef<number | null>(null);
  const lastVolumeRef = useRef<{ time: number; volume: number } | null>(null);

  // Keep a stable ref to the chart handle so handle reference updates never tear down the WS connection
  const chartRef = useRef(chart);
  const isChartReady = Boolean(chart);

  // Update ref in an effect (not render) so handle changes never restart the stream
  useEffect(() => {
    chartRef.current = chart;
  }, [chart]);

  const retryHistory = useCallback(() => {
    setHistoryError(false);
    setSeeding(true);
    setHistoryAttempt((attempt) => attempt + 1);
  }, []);

  // Tell the app-level connection notice what this socket is doing. An empty
  // symbol means "no stream open" (stocks), which clears a stale feed warning.
  useEffect(() => {
    announceFeedStatus({ symbol, status: symbol ? status : null });
  }, [symbol, status]);

  useEffect(() => {
    if (!symbol || !isChartReady) return;
    closedByEffectRef.current = false;
    backoffRef.current = 1000;
    const { interval, limit } = binanceRangeConfig(range);

    sessionOpenRef.current = null;
    highRef.current = null;
    lowRef.current = null;
    volumeRef.current = null;
    lastVolumeRef.current = null;

    function recomputeStats(closePrice: number) {
      const sessionOpen = sessionOpenRef.current;
      setStatsState({
        key: `${symbol}:${range}`,
        stats: {
          sessionOpen,
          high: highRef.current,
          low: lowRef.current,
          volume: volumeRef.current,
          changePercent: sessionOpen ? ((closePrice - sessionOpen) / sessionOpen) * 100 : null,
        },
      });
    }

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    async function seedAndConnect() {
      try {
        const candles = await fetchKlines(symbol, interval, limit);
        if (cancelled) return;
        chartRef.current?.setData(candles);
        const last = candles[candles.length - 1];
        const seeded = rangeStats(candles, last?.close);
        sessionOpenRef.current = seeded.sessionOpen;
        highRef.current = seeded.high;
        lowRef.current = seeded.low;
        volumeRef.current = seeded.volume;
        lastVolumeRef.current =
          last?.volume != null ? { time: last.time, volume: last.volume } : null;
        if (last) {
          setPrice(last.close);
          recomputeStats(last.close);
        }
        setHistoryError(false);
      } catch {
        // Seeding failed, but the socket can still deliver ticks. Say so instead
        // of drawing one auto-scaled tick under a badge that implies history.
        if (!cancelled) setHistoryError(true);
      } finally {
        if (!cancelled) setSeeding(false);
      }
      connect();
    }

    function connect() {
      if (cancelled) return;
      const ws = new WebSocket(klineStreamUrl(symbol, interval));
      wsRef.current = ws;

      ws.onopen = () => {
        backoffRef.current = 1000;
        setStatus("open");
      };

      ws.onmessage = (event) => {
        const msg = parseKlineMessage(event.data);
        if (!msg) return;
        const { k } = msg;
        const liveVolume = Number.isFinite(Number(k.v)) ? Number(k.v) : null;
        const candle = {
          time: Math.floor(k.t / 1000),
          open: Number(k.o),
          high: Number(k.h),
          low: Number(k.l),
          close: Number(k.c),
          ...(liveVolume != null ? { volume: liveVolume } : {}),
        };
        chartRef.current?.update(candle);
        highRef.current = highRef.current != null ? Math.max(highRef.current, candle.high) : candle.high;
        lowRef.current = lowRef.current != null ? Math.min(lowRef.current, candle.low) : candle.low;
        if (liveVolume != null) {
          const previous = lastVolumeRef.current;
          if (previous && previous.time === candle.time) {
            volumeRef.current = (volumeRef.current ?? 0) - previous.volume + liveVolume;
          } else {
            volumeRef.current = (volumeRef.current ?? 0) + liveVolume;
          }
          lastVolumeRef.current = { time: candle.time, volume: liveVolume };
        }
        setPrice(candle.close);
        recomputeStats(candle.close);
      };

      ws.onclose = () => {
        setStatus("closed");
        if (cancelled || closedByEffectRef.current) return;
        const delay = backoffRef.current;
        backoffRef.current = Math.min(backoffRef.current * 2, MAX_BACKOFF_MS);
        reconnectTimer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    seedAndConnect();

    return () => {
      cancelled = true;
      closedByEffectRef.current = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [symbol, range, isChartReady, historyAttempt]);

  return {
    price,
    // Only expose stats that belong to the range currently on screen.
    stats: statsState.key === `${symbol}:${range}` ? statsState.stats : EMPTY_STATS,
    status,
    seeding,
    historyError,
    retryHistory,
  };
}
