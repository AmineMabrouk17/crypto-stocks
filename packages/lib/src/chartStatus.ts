import { stockSession, stockSessionLabel } from "./marketSession";
import type { AssetKind } from "./types";

/**
 * What the badge next to the asset name says, and why.
 *
 * The audit's critical finding was a badge reading "Live" over a panel with no
 * data. A badge is a claim about the feed, so it is derived from the feed state
 * only — and for stocks it names the session instead of using "Live" at all,
 * because a 30-second Yahoo poll is not live and "Live" at 22:00 is a lie.
 */

export type ChartFeedStatus = "connecting" | "open" | "closed" | "error";

export type ChartBadgeTone = "neutral" | "success" | "danger" | "loading";

export interface ChartBadge {
  label: string;
  tone: ChartBadgeTone;
}

export function chartBadge(kind: AssetKind, status: ChartFeedStatus, now: Date): ChartBadge {
  if (status === "error") return { label: "Unavailable", tone: "danger" };
  if (status === "connecting") return { label: "Connecting", tone: "loading" };
  if (status === "closed") return { label: "Disconnected", tone: "danger" };

  if (kind === "crypto") return { label: "Live", tone: "success" };

  const session = stockSession(now);
  return {
    label: stockSessionLabel(session),
    tone: session === "open" ? "success" : "neutral",
  };
}
