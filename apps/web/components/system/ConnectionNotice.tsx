"use client";

import type { ConnectionNotice as ConnectionNoticeModel } from "@crypto-stocks/lib";
import { connectionNotice } from "@crypto-stocks/lib";
import { AlertTriangle, WifiOff, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useConnectionStatus } from "@/lib/useConnectionStatus";

/**
 * A single, honest statement about the connection. Offline wins over a closed
 * socket, a five-second grace hides routine reconnects, and either condition
 * clears the banner without a reload. Mounted once in the root layout.
 */
export function ConnectionNotice() {
  const { online, feed, feedDownForMs } = useConnectionStatus();
  const notice = connectionNotice({ online, feed, feedDownForMs });

  if (!notice) return null;

  // Keyed by condition: dismissing "offline" does not hide a later "feed lost",
  // and a cleared condition unmounts the card, so the dismissal is forgotten.
  return <NoticeCard key={notice.key} notice={notice} />;
}

function NoticeCard({ notice }: { notice: ConnectionNoticeModel }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const offline = notice.tone === "offline";
  const Icon = offline ? WifiOff : AlertTriangle;

  return (
    <div
      data-connection-notice
      role="status"
      aria-live="polite"
      className={cn(
        "fixed bottom-20 left-3 right-3 z-[60] flex items-start gap-2.5 rounded-2xl border p-3 shadow-xl backdrop-blur-xl sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm",
        offline
          ? "border-rose-500/30 bg-rose-50/95 text-rose-900 dark:border-rose-400/30 dark:bg-rose-950/95 dark:text-rose-100"
          : "border-amber-500/30 bg-amber-50/95 text-amber-900 dark:border-amber-400/30 dark:bg-amber-950/95 dark:text-amber-100",
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-xs leading-snug">{notice.message}</p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss connection notice"
        className="focus-ring shrink-0 rounded-lg p-1 hover:bg-black/10 dark:hover:bg-white/10"
      >
        <X className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}
