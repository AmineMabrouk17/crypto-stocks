import type { Candle } from "./types";

/**
 * Shape check for `/api/stocks/quote`. A 200 is not a promise of a usable
 * quote: the proxy can answer with `{ error }`, an empty body, or a candle
 * missing a field. Validating here keeps that garbage out of the chart and
 * keeps the header badge honest.
 */

export interface StockQuote {
  price: number | null;
  currency: string | null;
  candles: Candle[];
}

export class MalformedPayloadError extends Error {
  constructor(reason: string) {
    super(`Malformed quote payload: ${reason}`);
    this.name = "MalformedPayloadError";
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toCandle(value: unknown, index: number): Candle {
  if (!isRecord(value)) throw new MalformedPayloadError(`candle ${index} is not an object`);
  const { time, open, high, low, close, volume } = value;
  if (!isFiniteNumber(time) || !isFiniteNumber(open) || !isFiniteNumber(high) || !isFiniteNumber(low) || !isFiniteNumber(close)) {
    throw new MalformedPayloadError(`candle ${index} is missing a numeric field`);
  }
  const candle: Candle = { time, open, high, low, close };
  if (isFiniteNumber(volume)) candle.volume = volume;
  return candle;
}

export function parseStockQuote(value: unknown): StockQuote {
  if (!isRecord(value)) throw new MalformedPayloadError("body is not an object");

  const { price, currency, candles } = value;
  if (price !== null && price !== undefined && !isFiniteNumber(price)) {
    throw new MalformedPayloadError("price is not a number");
  }
  if (!Array.isArray(candles)) throw new MalformedPayloadError("candles is not an array");

  return {
    price: isFiniteNumber(price) ? price : null,
    currency: typeof currency === "string" ? currency : null,
    candles: candles.map(toCandle),
  };
}
