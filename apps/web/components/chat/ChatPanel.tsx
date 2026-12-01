"use client";

import type { AssetRef, ChatMessage, MarketStats } from "@crypto-stocks/lib";
import {
  FREE_MODELS,
  formatCurrency,
  stockSession,
  stockSessionLabel,
} from "@crypto-stocks/lib";
import { AlertCircle, PanelRightClose, RotateCcw, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDashboardContext } from "@/lib/useDashboardContext";
import { useFreeModel } from "@/lib/useFreeModel";
import { useLlmSettings } from "@/lib/useLlmSettings";
import { AnimatedBadge } from "../motion/animated-badge";
import { StatefulButton, type ButtonState } from "../motion/button/stateful";
import { Loader } from "../motion/loader";
import { TextReveal } from "../motion/text-reveal";

const PROVIDER_BADGE_LABELS: Record<string, string> = {
  gemini: "Gemini",
  openai: "OpenAI",
  anthropic: "Anthropic",
  nvidia: "NVIDIA",
  groq: "Groq",
  custom: "Custom",
};

function displaySymbol(asset: AssetRef): string {
  return asset.kind === "crypto" && asset.symbol.endsWith("USDT")
    ? asset.symbol.slice(0, -4)
    : asset.symbol;
}

/** "+1.24%" for the header context line; null when the value is missing. */
function formatChangePercent(value: number | null): string | null {
  return value === null || !Number.isFinite(value)
    ? null
    : `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

const CHAT_STORAGE_PREFIX = "crypto-stocks:chat-history:";

function loadMessages(symbol: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(`${CHAT_STORAGE_PREFIX}${symbol}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMessages(symbol: string, messages: ChatMessage[]) {
  if (typeof window === "undefined") return;
  try {
    if (messages.length === 0) {
      window.sessionStorage.removeItem(`${CHAT_STORAGE_PREFIX}${symbol}`);
    } else {
      window.sessionStorage.setItem(`${CHAT_STORAGE_PREFIX}${symbol}`, JSON.stringify(messages));
    }
  } catch {
    // sessionStorage quota or private browsing fallback
  }
}

export function ChatPanel({
  asset,
  livePrice,
  marketStats,
  description,
  onCollapse,
}: {
  asset: AssetRef;
  livePrice: number | null;
  marketStats: MarketStats;
  description: string | null;
  onCollapse?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadMessages(asset.symbol));
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  // Only the reply that just arrived animates. Restored history — including a
  // remount after switching assets and back — renders as plain text.
  const [freshIndex, setFreshIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { settings: llmSettings } = useLlmSettings();
  const { selected: freeModel, select: selectFreeModel } = useFreeModel();
  const { buildSnapshot: buildDashboardContext, dayChangePercent } = useDashboardContext({
    asset,
    livePrice,
    marketStats,
    description,
  });
  const changePercent = formatChangePercent(dayChangePercent);
  // Crypto streams 24/7, so "Live context" is honest there. A stock quote is a
  // 30-second Yahoo poll that stops at the close, so the strip names the session
  // instead of claiming a live feed over the last close.
  const session = asset.kind === "stock" ? stockSession(new Date()) : null;
  const contextLabel = session ? stockSessionLabel(session) : "Live context";
  const contextTitle = session
    ? "A 30-second Yahoo Finance snapshot, not a live stream. These on-screen figures are sent with every message."
    : "These on-screen dashboard figures are sent with every message.";
  const dotClass =
    session === null || session === "open"
      ? "bg-emerald-500"
      : session === "pre-market" || session === "after-hours"
        ? "bg-amber-500"
        : "bg-zinc-400";

  const badgeLabel = llmSettings
    ? `${PROVIDER_BADGE_LABELS[llmSettings.provider] ?? llmSettings.provider} · ${llmSettings.model}`
    : freeModel.label;

  // Persist messages whenever they change
  useEffect(() => {
    saveMessages(asset.symbol, messages);
  }, [asset.symbol, messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function handleClearChat() {
    setMessages([]);
    setFreshIndex(null);
    saveMessages(asset.symbol, []);
    setShowClearConfirm(false);
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || sending) return;

    setChatError(null);
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    const dashboardContext = buildDashboardContext();
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          asset: { name: asset.name, symbol: asset.symbol, kind: asset.kind },
          livePrice,
          marketStats,
          description,
          dashboardContext,
          llmSettings,
          freeModelId: llmSettings ? undefined : freeModel.id,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setChatError(data.error ?? "Failed to connect to the AI model. Please try another model or retry.");
        return;
      }

      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      setFreshIndex(nextMessages.length);
    } catch {
      setChatError("Network error. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="glass-tile relative flex h-[520px] lg:h-full min-h-0 flex-1 flex-col overflow-hidden rounded-3xl">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl"
      />
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Header: the title keeps its own row so the asset name is never
            clipped by the model control, which sits below it. */}
        <div className="flex flex-col gap-2 border-b border-black/5 px-4 py-3 sm:px-5 dark:border-white/[0.06]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white">
                  Ask {displaySymbol(asset)}
                </h2>
                <p
                  title={contextTitle}
                  className="flex min-w-0 items-center gap-1.5 truncate font-mono text-[10px] text-zinc-500 dark:text-zinc-400"
                >
                  <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden>
                    {session === null && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60" />
                    )}
                    <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dotClass}`} />
                  </span>
                  <span className="shrink-0">{contextLabel}</span>
                  <span className="shrink-0" aria-hidden>
                    ·
                  </span>
                  <span className="truncate">{asset.name}</span>
                  {livePrice !== null && (
                    <>
                      <span className="shrink-0" aria-hidden>
                        ·
                      </span>
                      <span className="shrink-0 tabular-nums text-zinc-600 dark:text-zinc-300">
                        {formatCurrency(livePrice)}
                      </span>
                    </>
                  )}
                  {changePercent && (
                    <span
                      className={`shrink-0 tabular-nums ${
                        (dayChangePercent ?? 0) >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {changePercent}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  aria-label="Reset chat history"
                  title="Clear conversation"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-black/5 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              {onCollapse && (
                <button
                  type="button"
                  onClick={onCollapse}
                  aria-label="Collapse AI assistant panel"
                  title="Collapse AI assistant"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/10"
                >
                  <PanelRightClose className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* The model gets its own row: a fixed-width control in the title row
              clipped the asset name down to "Ask B…". */}
          <div className="flex min-w-0 items-center gap-2">
            {!llmSettings ? (
              <select
                value={freeModel.id}
                onChange={(e) => {
                  const model = FREE_MODELS.find((m) => m.id === e.target.value);
                  if (model) selectFreeModel(model);
                }}
                aria-label="Select AI model"
                className="focus-ring w-full min-w-0 rounded-lg border border-black/10 bg-white/60 px-2 py-1 font-sans text-xs font-medium text-zinc-800 transition dark:border-white/10 dark:bg-zinc-900/90 dark:text-zinc-200"
              >
                {FREE_MODELS.map((m) => (
                  <option key={m.id} value={m.id} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                    {m.label}
                  </option>
                ))}
              </select>
            ) : (
              <AnimatedBadge status="info" size="sm" icon={<Sparkles className="h-3 w-3" />}>
                {badgeLabel}
              </AnimatedBadge>
            )}
          </div>
        </div>

        {/* Clear Confirmation Bar */}
        {showClearConfirm && (
          <div className="flex items-center justify-between border-b border-black/5 bg-zinc-100/80 px-4 py-2 text-xs backdrop-blur-sm dark:border-white/10 dark:bg-zinc-800/80">
            <span className="text-zinc-600 dark:text-zinc-300">Clear chat history for {displaySymbol(asset)}?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearChat}
                className="font-medium text-signal-down hover:underline"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="text-zinc-500 hover:underline dark:text-zinc-400"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Messages. A polite log region announces replies as they arrive;
            restored history is not re-announced or re-animated. */}
        <div
          ref={scrollRef}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-busy={sending || undefined}
          aria-label={`Conversation about ${asset.name}`}
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4 text-sm sm:px-5"
        >
          {messages.length === 0 && (
            <div className="rounded-2xl border border-black/5 bg-black/[0.02] p-3 dark:border-white/[0.05] dark:bg-white/[0.02]">
              <p className="text-zinc-600 dark:text-zinc-400">
                Ask anything about {asset.name} — price action, what it is, recent context.
              </p>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                m.role === "user"
                  ? "ml-auto border border-indigo-500/20 bg-indigo-500/10 text-indigo-900 dark:text-indigo-100"
                  : "border border-black/5 bg-black/5 dark:border-white/[0.06] dark:bg-white/[0.04]"
              }`}
            >
              {m.role === "assistant" && i === freshIndex ? (
                <TextReveal
                  text={m.content}
                  split="word"
                  stagger={0.025}
                  blur={6}
                  yOffset="30%"
                />
              ) : (
                m.content
              )}
            </div>
          ))}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Loader variant="dots" size={16} />
              Thinking…
            </div>
          )}
        </div>

        {/* Error Alert Banner */}
        {chatError && (
          <div className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-700 sm:mx-5 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-signal-down" />
              <span>{chatError}</span>
            </div>
            <button
              type="button"
              onClick={() => setChatError(null)}
              aria-label="Dismiss error"
              className="rounded-lg p-1 text-signal-down transition hover:bg-rose-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2 border-t border-black/5 p-3 dark:border-white/[0.06]"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${displaySymbol(asset)}…`}
            className="focus-ring min-w-0 flex-1 rounded-xl border border-black/10 bg-black/[0.03] px-3 py-2 text-sm text-zinc-900 transition placeholder:text-zinc-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100"
          />
          <StatefulButton
            type="submit"
            size="sm"
            state={(sending ? "loading" : "idle") satisfies ButtonState}
            loadingText="Sending"
            disabled={!input.trim()}
            className="shrink-0 bg-indigo-600 px-3.5 text-white hover:bg-indigo-500"
          >
            Send
          </StatefulButton>
        </form>
      </div>
    </div>
  );
}