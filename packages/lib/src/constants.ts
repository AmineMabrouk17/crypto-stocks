import type { AssetRef, FreeModel } from "./types";

// Swap to api.binance.us / stream.binance.us if deploying from a US IP (Binance.com geo-blocks the US).
export const BINANCE_REST_BASE = "https://api.binance.com";
export const BINANCE_WS_BASE = "wss://stream.binance.com:9443";

export const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

// Verified working in /root/api-test-report.md. Keep this list in sync with the
// Rust `FREE_MODELS` in rust/crates/llm/src/port.rs, and only list models the
// server's keys can actually reach — every entry here is offered without a key.
export const FREE_MODELS: FreeModel[] = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash Lite",
    provider: "gemini",
    modelId: "gemini-3.5-flash-lite",
  },
  {
    id: "gemini-flash-lite-latest",
    label: "Gemini Flash Lite Latest",
    provider: "gemini",
    modelId: "gemini-flash-lite-latest",
  },
  {
    id: "nvidia-nemotron-3.5-bolt",
    label: "Nemotron 3.5 Bolt",
    provider: "nvidia",
    modelId: "nvidia/nemotron-3.5-bolt-e4b",
  },
  {
    id: "nvidia-step-5-preview",
    label: "Step 5 Preview",
    provider: "nvidia",
    modelId: "stepfun-ai/step-5-preview",
  },
  {
    id: "nvidia-nemotron-3.5-super-vl",
    label: "Nemotron 3.5 Super VL",
    provider: "nvidia",
    modelId: "nvidia/nemotron-3.5-super-vl-120b-a12b",
  },
];

export const DEFAULT_WATCHLIST: AssetRef[] = [
  { kind: "crypto", symbol: "BTCUSDT", id: "bitcoin", name: "Bitcoin" },
  { kind: "crypto", symbol: "ETHUSDT", id: "ethereum", name: "Ethereum" },
  { kind: "stock", symbol: "QQQM", id: "QQQM", name: "Invesco NASDAQ 100 ETF" },
  { kind: "stock", symbol: "QQQ", id: "QQQ", name: "Invesco QQQ Trust" },
  { kind: "stock", symbol: "SPY", id: "SPY", name: "SPDR S&P 500 ETF" },
];
