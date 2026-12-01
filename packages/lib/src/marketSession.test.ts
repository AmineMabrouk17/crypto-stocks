import { describe, expect, it } from "vitest";
import { stockSession, stockSessionLabel } from "./marketSession";

// US equities: pre-market 04:00, open 09:30, close 16:00, after-hours to 20:00
// America/New_York. Assertions are written in UTC so they pass on any host.
describe("stockSession", () => {
  it("is open at the 09:30 ET bell", () => {
    expect(stockSession(new Date("2026-12-01T14:30:00Z"))).toBe("open");
  });

  it("is pre-market one minute before the bell", () => {
    expect(stockSession(new Date("2026-12-01T14:29:00Z"))).toBe("pre-market");
  });

  it("is after-hours from 16:00 ET", () => {
    expect(stockSession(new Date("2026-12-01T21:00:00Z"))).toBe("after-hours");
  });

  it("is closed from 20:00 ET", () => {
    expect(stockSession(new Date("2026-12-02T01:00:00Z"))).toBe("closed");
  });

  it("is closed overnight", () => {
    expect(stockSession(new Date("2026-12-02T06:00:00Z"))).toBe("closed");
  });

  it("is closed on a weekend even at 10:00 ET", () => {
    expect(stockSession(new Date("2026-12-06T15:00:00Z"))).toBe("closed");
  });

  it("follows the daylight-saving switch (10:00 EST on the Monday after)", () => {
    expect(stockSession(new Date("2026-11-02T15:00:00Z"))).toBe("open");
  });
});

describe("stockSessionLabel", () => {
  it("names each session in the product's words", () => {
    expect(stockSessionLabel("pre-market")).toBe("Pre-market");
    expect(stockSessionLabel("open")).toBe("Market open");
    expect(stockSessionLabel("after-hours")).toBe("After hours");
    expect(stockSessionLabel("closed")).toBe("Market closed");
  });
});
