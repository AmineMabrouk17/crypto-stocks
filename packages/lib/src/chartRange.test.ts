import { describe, expect, it } from "vitest";
import {
  CHART_RANGES,
  DEFAULT_CHART_RANGE,
  DEFAULT_CHART_TYPE,
  isChartRange,
  parseChartState,
} from "./chartRange";

describe("parseChartState", () => {
  it("reads the range from the query and the type from storage", () => {
    expect(parseChartState("?range=1W", "area")).toEqual({ range: "1W", type: "area" });
    expect(parseChartState("?foo=bar&range=ALL", "candlestick")).toEqual({
      range: "ALL",
      type: "candlestick",
    });
  });

  it("falls back to defaults for a missing or invalid range", () => {
    expect(parseChartState("", null)).toEqual({ range: "1D", type: "candlestick" });
    expect(parseChartState("?range=nope", null)).toEqual({
      range: DEFAULT_CHART_RANGE,
      type: DEFAULT_CHART_TYPE,
    });
  });

  it("falls back to the default chart type for unknown storage values", () => {
    expect(parseChartState("?range=1M", "bars")).toEqual({ range: "1M", type: "candlestick" });
    expect(parseChartState("?range=1M", undefined).type).toBe("candlestick");
  });

  it("accepts every UI range", () => {
    for (const range of CHART_RANGES) {
      expect(isChartRange(range)).toBe(true);
      expect(parseChartState(`?range=${range}`, null).range).toBe(range);
    }
  });
});
