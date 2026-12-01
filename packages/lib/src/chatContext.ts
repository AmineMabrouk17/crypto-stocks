import { stockSession, type StockSession } from "./marketSession";
import type { AssetKind, DashboardCrowdOdds, DashboardFearGreed } from "./types";

/**
 * What a chat snapshot may carry besides prices.
 *
 * Crypto trades 24/7 and both signals are crypto-native, so a crypto snapshot
 * keeps them and has no market session. A stock snapshot is the opposite: it
 * must never carry the crypto Fear & Greed index (the dashboard hides the whole
 * signals strip for stocks) and it always names the US session its quote
 * belongs to, because a 30-second Yahoo poll is not a live stream and the last
 * close looks exactly like a live price at 22:00 ET.
 */
export interface ChatContextSignals {
  fearGreed: DashboardFearGreed | null;
  crowdOdds: DashboardCrowdOdds | null;
  marketSession: StockSession | null;
}

export function chatContextSignals(
  kind: AssetKind,
  fearGreed: DashboardFearGreed | null,
  crowdOdds: DashboardCrowdOdds | null,
  now: Date,
): ChatContextSignals {
  if (kind === "crypto") {
    return { fearGreed, crowdOdds, marketSession: null };
  }

  return { fearGreed: null, crowdOdds: null, marketSession: stockSession(now) };
}
