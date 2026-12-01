import { describe, expect, it } from "vitest";
import { connectionNotice, FEED_NOTICE_DELAY_MS } from "./connection";

describe("connectionNotice", () => {
  it("speaks first when the browser is offline, whatever the feed says", () => {
    const notice = connectionNotice({ online: false, feed: "open", feedDownForMs: 0 });
    expect(notice?.key).toBe("offline");
    expect(notice?.message).toContain("offline");
  });

  it("does not flash a banner for a socket that is still reconnecting", () => {
    expect(
      connectionNotice({ online: true, feed: "closed", feedDownForMs: FEED_NOTICE_DELAY_MS - 1 }),
    ).toBeNull();
  });

  it("admits a closed feed once it has stayed down", () => {
    const notice = connectionNotice({
      online: true,
      feed: "closed",
      feedDownForMs: FEED_NOTICE_DELAY_MS,
    });
    expect(notice?.key).toBe("feed-lost");
    expect(notice?.message).toContain("may be stale");
  });

  it("says nothing while the feed is open, connecting, or unknown", () => {
    for (const feed of ["open", "connecting", "error", null] as const) {
      expect(connectionNotice({ online: true, feed, feedDownForMs: 60_000 })).toBeNull();
    }
  });

  it("goes quiet again as soon as the browser comes back", () => {
    expect(connectionNotice({ online: true, feed: "open", feedDownForMs: 0 })).toBeNull();
  });
});
