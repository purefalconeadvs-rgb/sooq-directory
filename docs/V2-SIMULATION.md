# V2 accuracy fixes and bounded-risk experiment
No real orders, leverage, or trading API keys. Released as an unproven experiment, not an improved-profit claim.

## Preserved history
Original `production:spot` and `production:futures` records are retained and receive no new entries. Open original positions continue to settle with their stored parameters. Closed outcomes are not rewritten. Fine-candle completeness validation applies to future monitoring; v2 gap execution is gated by the recorded engineVersion.

New journals:
- `production:<market>:v2:risk`
- `production:<market>:v2:control`

Both new cohorts receive the same eligible signals. The control uses $1,000 per trade; it is not an equally capital-constrained portfolio. This comparison isolates sizing on the selected cohort, not the profitability of v2 versus the old strategy.

## Accuracy
- Reject malformed, discontinuous, stale closed 15m/1h/4h series and stale ticker prices.
- Current price is ticker last price; signal entry remains closed-15m price, with separate timestamps.
- Neutral RSI for flat prices; disjoint RSI direction ranges; full-body engulfing.
- VWAP correctly described as a loaded-window measure, not session-anchored.
- 4h direction veto, no extra scoring points. Raw score maximum is disclosed (86 spot / 89 futures); it is not a calibrated probability. Overlapping trend-indicator weights are not presented as independent evidence.
- Complete 60-second fine data must match the minute extrema, otherwise conservative minute fallback.
- V2 stop gap fills at the worse of stop and candle open.
- Displayed cancellation conditions match implemented touch and expiry rules.

## Experimental risk policy
Shared across both markets, serialized by one portfolio lease:
- $10,000 virtual gross notional budget; at most $1,000 per position.
- Up to $20 planned risk per trade, $100 aggregate including both sides of simulated fees.
- Planned loss bounds are not guarantees: price gaps may exceed them.
- Rounded displayed score at least 80; USD stable-quoted instruments only.
- Current price must remain within 0.25 of initial stop distance from signal entry.
- No simultaneous same-base exposure across the two v2 risk markets.
- One-hour cooldown after exit for that base.
- Existing historical simulation positions are outside the v2 experiment budget.
- No backfilled signals, no auto-import of v1 history.

## Reporting
USD uses each trade's persisted notional. Closed-only net, open-position realized net, fees and unrealized gross are separate. Score filter applies to counts and P&L together. Old/new/control journals selectable. Daily cohorts are activation-day cohorts; event-day P&L also supplied separately. History truncation at 5,000 is explicit.

## Limits retained
Fees remain an explicit 0.10% per-side simulation assumption in both markets, not an account quote. Funding, leverage, liquidation, order-book spread, slippage outside gap stops, partial fills and queue position are not modelled. Original ATR stops, three partial targets and four-hour issue-time expiry are retained; no unvalidated trailing-stop or profit guarantee is introduced. Further strategy changes require time-separated historical evaluation and forward observations. Current tests establish mechanics, not profitability.
