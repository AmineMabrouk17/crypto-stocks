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
