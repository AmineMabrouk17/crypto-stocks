import type { ChartFeedStatus } from "./chartStatus";

/**
 * One honest notice about the connection, derived from two facts the page can
 * actually observe: whether the browser is online, and how long the live feed
 * has been down. It never claims the data is live while either is false.
 *
 * The socket reconnects on its own, so this is a notice, not an error: it
 * clears itself the moment the condition does.
 */

export type ConnectionTone = "offline" | "reconnecting";

export interface ConnectionNotice {
  /** Stable id, so a dismissed notice stays dismissed while the condition holds. */
  key: "offline" | "feed-lost";
  tone: ConnectionTone;
  message: string;
}

/** How long a closed feed has to stay closed before it is worth a banner. */
export const FEED_NOTICE_DELAY_MS = 5_000;

export function connectionNotice(input: {
  online: boolean;
  feed: ChartFeedStatus | null;
  /** Milliseconds since the socket last closed. Ignored unless online + closed. */
  feedDownForMs: number;
}): ConnectionNotice | null {
  if (!input.online) {
    return {
      key: "offline",
      tone: "offline",
      message:
        "You're offline. Prices and news are frozen at their last update — live tracking resumes automatically.",
    };
  }

  if (input.feed === "closed" && input.feedDownForMs >= FEED_NOTICE_DELAY_MS) {
    return {
      key: "feed-lost",
      tone: "reconnecting",
      message:
        "Live price feed disconnected. Reconnecting — the figures on screen may be stale until it returns.",
    };
  }

  return null;
}
