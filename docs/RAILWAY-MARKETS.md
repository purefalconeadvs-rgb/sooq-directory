# Independent Spot / USD-M Futures on Railway

The owner authorized migration, fresh journals and completion of the previously interrupted market separation. No Netlify recharge or historical import is required. Existing data is never deleted.

## Data and strategy
- Spot: https://data-api.binance.vision/api/v3/exchangeInfo, ticker/24hr and klines.
- Futures: https://fapi.binance.com/fapi/v1/exchangeInfo, ticker/24hr, klines and premiumIndex. Only TRADING perpetual USDT/USDC instruments whose margin matches quote. No spot fallback or geographic bypass.
- Official reference: https://developers.binance.com/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/rest-api/market-data
- Independent metadata and dashboard caches, 5-minute freshness/outage backoff, 6-hour metadata cache; concurrent requests share a scan. Both markets retain the documented $3M equivalent volume / 2000 trades / 60 instruments cap, 10 concurrent candle fetches, 12-second scan budget. Coverage and source timestamps are disclosed.
- EMA9/21, SMA50, RSI14, ATR14, MACD, Bollinger20, VWAP, relative volume and higher-timeframe bias use the existing weights and minimum 0.62 rating. This is not a calibrated win probability. 15m and 1h observations use only closed candles, up to 80 bars requested.
- Cash-spot bearish SHORT becomes AVOID with no entry targets/stop. Futures has LONG/SHORT/WAIT from futures candles. Premium index's latest reported funding is timestamped and shown as such, not guaranteed future settlement. Funding weighting applies only to futures; unavailable funding remains null.

## Journals and compatibility
- New namespaces `<context>:spot` and `<context>:futures` isolate trades, event identities, leases, activation and UAE daily results with existing PostgreSQL primary/unique keys. No destructive schema migration or historical relabeling.
- Legacy `<context>` rows remain accessible read-only at `/api/paper/legacy` and are excluded from both new journals. Legacy spot SHORTs explicitly carry `legacySpotShort` and remain simulations, not futures.
- Existing API consumers default to spot. All market endpoints accept `?market=spot|futures`; other market values return 400. Authentication remains required.
- Both fresh journals must be activated once. Scheduler uses independent leases and sequential bounded scans every five minutes when PAPER_MONITOR_ENABLED=true. No exchange orders, leverage, keys or real money.
- 0.10% per side is an explicit simulation fee assumption in both markets, not an account quotation. Funding, margin, liquidation, slippage, spread and execution queues are not modelled. Futures 1-second candles are unavailable; same-bar ordering remains conservative stop-first and flagged.
- Failure to fetch a market clears actionable display and shows unavailable with the source and last successful time. Prior trade records remain; matching-market monitor errors are surfaced instead of substituting prices.

## Validation
Run `node --test tests/*.test.js` (32 tests). Includes legacy regression suite, independent identity/cache/ledger/report tests, actual futures URL selection, unsupported fine candle refusal, source rejection, spot-short prevention, funding separation and futures LONG/SHORT outcomes. Live API and Railway browser verifiers accompany deployment.
