import { describe, expect, it } from "vitest";
import { chartBadge } from "./chartStatus";

const DURING_SESSION = new Date("2026-12-01T15:00:00Z"); // 10:00 ET, Tuesday
const PRE_MARKET = new Date("2026-12-01T12:00:00Z"); // 07:00 ET, Tuesday

describe("chartBadge", () => {
  // The exact regression the audit found: a failed quote must never paint LIVE.
  it("never says Live for a stock whose quote failed", () => {
    expect(chartBadge("stock", "error", DURING_SESSION)).toEqual({
      label: "Unavailable",
      tone: "danger",
    });
  });

  it("never says Live for crypto whose socket failed to open", () => {
    expect(chartBadge("crypto", "error", DURING_SESSION).label).not.toBe("Live");
  });

  it("shows Connecting before the first payload", () => {
    expect(chartBadge("stock", "connecting", DURING_SESSION)).toEqual({
      label: "Connecting",
      tone: "loading",
    });
  });

  it("keeps Live for a streaming crypto feed", () => {
    expect(chartBadge("crypto", "open", DURING_SESSION)).toEqual({
      label: "Live",
      tone: "success",
    });
  });

  it("names the session for a stock with data", () => {
    expect(chartBadge("stock", "open", DURING_SESSION)).toEqual({
      label: "Market open",
      tone: "success",
    });
    expect(chartBadge("stock", "open", PRE_MARKET)).toEqual({
      label: "Pre-market",
      tone: "neutral",
    });
  });

  it("marks a closed crypto socket as disconnected", () => {
    expect(chartBadge("crypto", "closed", DURING_SESSION).tone).toBe("danger");
  });
});
