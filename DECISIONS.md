# Decisions

## 2026-12-01 — Chat model catalog comes from the verified API report

**Decision:** The free-model catalog is limited to the models verified as working in
`/root/api-test-report.md`: `gemini-3.5-flash-lite`, `gemini-flash-lite-latest`, and the
NVIDIA NIM models `nvidia/nemotron-3.5-bolt-e4b`, `stepfun-ai/step-5-preview` and
`nvidia/nemotron-3.5-super-vl-120b-a12b`. Retired Gemini 1.5/2.0 entries are removed.

**Why:** Those are the IDs and request shapes the report confirms return 200 with the keys
we have; the old catalog pointed at models Google no longer serves to new accounts. NVIDIA
NIM is OpenAI-compatible, so it reuses the existing chat-completions adapter.

**Alternative considered:** Keeping the unverified Groq free entries. Rejected because the
report does not test them and a missing server key turns the selector into a 500.

## 2026-12-01 — Chat completions carry their own timeout budget

**Decision:** `HttpRequest` gained optional per-request `timeout` and `max_attempts`
overrides. Chat calls use them: Gemini 30 s, NVIDIA NIM 60 s, one attempt each. Every other
proxied endpoint keeps the shared 8 s attempt timeout / 15 s exchange timeout.

**Why:** The API report puts Gemini at up to 30 s and NVIDIA NIM cold starts at tens of
seconds, so the shared 8 s budget failed both. The existing retry loop also re-sent a 0-byte
NVIDIA hang, multiplying the wait by `RETRY_MAX_ATTEMPTS`.

**Alternative considered:** Raising the global upstream timeout. Rejected because a slow
market-data upstream should still fail fast.

## 2026-12-01 — Unknown free-model ids are a 400, not a silent fallback

**Decision:** `reply()` looks up `free_model_id` in the catalog and returns
`ChatError::BadRequest` ("Unknown freeModelId: …") when it is not there; omitting the id
still selects the first catalog entry (Gemini 3.5 Flash Lite).

**Why:** Silently answering with a different model than the one the user picked hides client
bugs and misreports which model produced an answer.

**Alternative considered:** Falling back to the first model (the previous behaviour). Rejected
for the reason above.

## 2026-12-01 — Chat is grounded in a client-captured dashboard snapshot

**Decision:** On every chat send, the client snapshots the visible dashboard (asset, live price,
chart-window and 24h/day stats, chart range/type, Fear & Greed, crowd odds, watchlist, top
headlines, description) and posts it as `dashboardContext`. The Rust system-prompt builder
formats it as a compact markdown block and tells the model to quote those exact figures.

**Why:** The chat previously only knew the asset, live price, window stats and description, so
questions about the rest of the screen were answered from general knowledge. Building the
snapshot client-side reuses the same SWR cache the panels render from, so it stays current
without duplicate fetches, and older clients that omit the field still work.

**Alternative considered:** Fetching news/signals server-side per message. Rejected because
it would duplicate in-flight requests and could disagree with what the user sees.
