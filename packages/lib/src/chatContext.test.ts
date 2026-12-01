import { describe, expect, it } from "vitest";
import { chatContextSignals } from "./chatContext";
import type { DashboardCrowdOdds, DashboardFearGreed } from "./types";

const fearGreed: DashboardFearGreed = {
  value: 12,
  classification: "Extreme Fear",
  timestamp: 1_796_083_200,
};

const crowdOdds: DashboardCrowdOdds = {
  horizon: "1D",
  question: "Will BTC close above $120k?",
  upProbability: 0.61,
  downProbability: 0.39,
  endTime: "2026-12-02T00:00:00Z",
};

describe("chatContextSignals", () => {
  it("keeps the crypto signals and sends no market session for crypto", () => {
    const signals = chatContextSignals("crypto", fearGreed, crowdOdds, new Date("2026-12-01T15:00:00Z"));

    expect(signals.fearGreed).toEqual(fearGreed);
    expect(signals.crowdOdds).toEqual(crowdOdds);
    expect(signals.marketSession).toBeNull();
  });

  it("drops the crypto-only signals for a stock", () => {
    // The dashboard hides the whole signals strip for stocks, so the chat must
    // not quote a Fear & Greed reading the user cannot see.
    const signals = chatContextSignals("stock", fearGreed, crowdOdds, new Date("2026-12-01T15:00:00Z"));

    expect(signals.fearGreed).toBeNull();
    expect(signals.crowdOdds).toBeNull();
  });

  it("names the session a stock quote belongs to", () => {
    const open = chatContextSignals("stock", null, null, new Date("2026-12-01T15:00:00Z"));
    const closed = chatContextSignals("stock", null, null, new Date("2026-12-02T02:00:00Z"));

    expect(open.marketSession).toBe("open");
    expect(closed.marketSession).toBe("closed");
  });
});
