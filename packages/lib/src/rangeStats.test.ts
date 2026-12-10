import { describe, expect, it } from "vitest";
import { rangeStats } from "./rangeStats";

function candle(overrides: Partial<Parameters<typeof rangeStats>[0][number]> = {}) {
  return { time: 0, open: 100, high: 110, low: 90, close: 105, ...overrides };
}

describe("rangeStats", () => {
  it("summarises the loaded window instead of a fixed 24h window", () => {
    const stats = rangeStats(
      [
        candle({ time: 1, open: 100, high: 110, low: 95, close: 105, volume: 10 }),
        candle({ time: 2, open: 105, high: 120, low: 100, close: 115, volume: 20 }),
        candle({ time: 3, open: 115, high: 118, low: 90, close: 112, volume: 30 }),
      ],
      118,
    );

    expect(stats.sessionOpen).toBe(100);
    expect(stats.high).toBe(120);
    expect(stats.low).toBe(90);
    expect(stats.volume).toBe(60);
    expect(stats.changePercent).toBeCloseTo(18);
  });

  it("falls back to the last close when there is no live price", () => {
    const stats = rangeStats([
      candle({ time: 1, open: 100, high: 110, low: 90, close: 105 }),
      candle({ time: 2, open: 105, high: 115, low: 100, close: 110 }),
    ]);

    expect(stats.changePercent).toBeCloseTo(10);
  });

  it("reports a null volume when the feed has no volume data", () => {
    const stats = rangeStats([candle()]);
    expect(stats.volume).toBeNull();
  });

  it("returns empty stats for an empty window", () => {
    expect(rangeStats([])).toEqual({
      sessionOpen: null,
      high: null,
      low: null,
      volume: null,
      changePercent: null,
    });
  });
});
