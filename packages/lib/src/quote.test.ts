import { describe, expect, it } from "vitest";
import { MalformedPayloadError, parseStockQuote } from "./quote";

const VALID = {
  price: 60_965.22,
  currency: "USD",
  candles: [{ time: 1_700_000_000, open: 1, high: 2, low: 0.5, close: 1.5, volume: 42 }],
  dayStats: { changePercent: 1.2, high: 2, low: 0.5, volume: 10 },
};

describe("parseStockQuote", () => {
  it("accepts a well-formed quote", () => {
    expect(parseStockQuote(VALID)).toEqual({
      price: 60_965.22,
      currency: "USD",
      candles: VALID.candles,
    });
  });

  it("rejects an error body instead of treating it as data", () => {
    expect(() => parseStockQuote({ error: "yahoo is down" })).toThrow(MalformedPayloadError);
  });

  it("rejects a 200 whose candles are not an array", () => {
    expect(() => parseStockQuote({ price: 1, candles: "nope" })).toThrow(MalformedPayloadError);
  });

  it("rejects a candle with a missing close", () => {
    expect(() =>
      parseStockQuote({ price: 1, candles: [{ time: 1, open: 1, high: 2, low: 0.5 }] }),
    ).toThrow(MalformedPayloadError);
  });

  it("rejects a string price rather than printing NaN", () => {
    expect(() => parseStockQuote({ ...VALID, price: "60965" })).toThrow(MalformedPayloadError);
  });

  it("allows a null price (no trade yet) as long as the shape is right", () => {
    expect(parseStockQuote({ ...VALID, price: null }).price).toBeNull();
  });

  it("carries per-candle volume when the feed reports it", () => {
    const quote = parseStockQuote({
      ...VALID,
      candles: [{ ...VALID.candles[0], volume: 1_234 }],
    });
    expect(quote.candles[0].volume).toBe(1_234);
  });
});
