# Decisions

## 2026-12-01 — HTTP status is part of the payload

**Decision:** every panel fetcher reads responses through a single `readJson`/`fetchJson` gate in `packages/lib/src/http.ts` that throws a typed `HttpError` on any non-2xx status, and quote payloads are shape-checked by `parseStockQuote`.

**Why:** `fetch(url).then((res) => res.json())` turned a 5xx body into data, so the header badge reported "Live" over a blank chart and a failed news call rendered as "no articles". The status has to be checked before the body is trusted.

**Alternative considered:** checking `res.ok` inline in each fetcher — rejected because it drifted (three call sites, one fixed, two not); a shared gate is testable and stays fixed.

## 2026-12-01 — Stock badges name the session, not "Live"

**Decision:** the chart badge is derived by `chartBadge(kind, status, now)`; crypto with an open socket reads "Live", stocks read "Pre-market" / "Market open" / "After hours" / "Market closed", and any failed feed reads "Unavailable".

**Why:** a 30-second Yahoo poll is a snapshot, not a stream. "Live" at 22:00 ET is a false claim about the data, and on failure it was a false claim about the market.

**Alternative considered:** keeping "Live" for both and adding a separate session line — rejected because the badge is the only status in the price header and two statuses there compete for the same glance.

## 2026-12-01 — Chart attribution sits under the chart, not on the axis

**Decision:** `attributionLogo` is off in `PriceChart`; the panel renders a "Charts by TradingView Lightweight Charts™" link under the plot.

**Why:** the library's 35×19 glyph is pinned to the bottom-left of the pane and covered the first x-axis label ("13:10" clipped to "13:1(") at 375 and 768. The license asks for an attribution notice and a link to tradingview.com on the page; a text line satisfies that and clears the axis.

**Alternative considered:** CSS-overriding `#tv-attr-logo` below the canvas — rejected as a fragile dependency on a private element id that silently reverts if the library changes its markup.

## 2026-12-01 — About and News span the main column below 2xl

**Decision:** the description and news cards are `lg:col-span-12` and return to 4/8 at `2xl`, so they stack full-width until 1536px.

**Why:** at 1280 two fixed sidebars (240 + 320) leave ~610px for the main column, and a 4-column About card is ~200px wide — three to six words per line in a 1,200px-tall card. Full width below 2xl keeps readable line lengths without removing either sidebar.

**Alternative considered:** collapsing the assistant below 1440 — that changes the default desktop layout for every user, so it is listed as an "ask first" item rather than decided here.
