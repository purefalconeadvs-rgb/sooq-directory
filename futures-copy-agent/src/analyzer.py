from __future__ import annotations

import statistics
from dataclasses import dataclass
from typing import Any


@dataclass
class TraderScore:
    portfolio_id: str
    nickname: str
    score: float
    reasons: list[str]
    meta: dict[str, Any]


def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        if value is None:
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def score_closed_trades(trades: list[dict[str, Any]]) -> tuple[float, list[str]]:
    """Fast deep review of closed lead-trader trades. Returns score in [0, 1]."""
    reasons: list[str] = []
    if not trades:
        return 0.0, ["no closed trades"]

    rois = [_safe_float(t.get("roi")) for t in trades]
    pnls = [_safe_float(t.get("closingPnl")) for t in trades]
    levers = [_safe_float(t.get("leverage"), 1) for t in trades]
    durations = []
    for trade in trades:
        opened = _safe_float(trade.get("opened"))
        closed = _safe_float(trade.get("closed"))
        if opened and closed and closed >= opened:
            durations.append((closed - opened) / 1000.0)

    wins = sum(1 for p in pnls if p > 0)
    losses = sum(1 for p in pnls if p < 0)
    win_rate = wins / max(1, wins + losses)
    avg_roi = statistics.fmean(rois) if rois else 0.0
    med_roi = statistics.median(rois) if rois else 0.0
    avg_lev = statistics.fmean(levers) if levers else 1.0
    profit_factor = (
        sum(p for p in pnls if p > 0) / abs(sum(p for p in pnls if p < 0))
        if any(p < 0 for p in pnls)
        else (2.0 if any(p > 0 for p in pnls) else 0.0)
    )
    avg_hold_min = (statistics.fmean(durations) / 60.0) if durations else 0.0

    # Weighted composite — favors consistency over lottery spikes.
    score = 0.0
    score += min(0.30, win_rate * 0.30)
    score += min(0.20, max(0.0, min(profit_factor, 3.0)) / 3.0 * 0.20)
    score += min(0.15, max(0.0, med_roi) * 0.8)  # median ROI dampens outliers
    score += 0.10 if avg_lev <= 20 else (0.05 if avg_lev <= 35 else 0.0)
    score += 0.10 if 2 <= avg_hold_min <= 24 * 60 else 0.04
    score += 0.10 if len(trades) >= 30 else (0.05 if len(trades) >= 15 else 0.0)
    # Penalize huge single-trade dependency
    if pnls:
        top = max(abs(p) for p in pnls)
        total = sum(abs(p) for p in pnls) or 1.0
        if top / total > 0.45:
            score -= 0.12
            reasons.append("pnl concentration high")

    reasons.append(f"win_rate={win_rate:.2%}")
    reasons.append(f"profit_factor={profit_factor:.2f}")
    reasons.append(f"avg_roi={avg_roi:.4f}")
    reasons.append(f"avg_leverage={avg_lev:.1f}")
    reasons.append(f"sample={len(trades)}")
    return max(0.0, min(1.0, score)), reasons


def score_trader(
    portfolio: dict[str, Any],
    closed_trades: list[dict[str, Any]],
    *,
    min_win_rate: float,
    max_mdd: float,
    min_sharpe: float,
    min_aum: float,
    require_positive_copier_pnl: bool,
    min_closed_trades_sample: int,
) -> TraderScore | None:
    portfolio_id = str(portfolio.get("leadPortfolioId") or "")
    nickname = str(portfolio.get("nickname") or portfolio_id)
    win_rate = _safe_float(portfolio.get("winRate"))
    mdd = _safe_float(portfolio.get("mdd"))
    sharpe = _safe_float(portfolio.get("sharpRatio"))
    aum = _safe_float(portfolio.get("aum"))
    copier_pnl = _safe_float(portfolio.get("copierPnl"))
    roi = _safe_float(portfolio.get("roi"))

    hard_fails: list[str] = []
    if win_rate < min_win_rate:
        hard_fails.append(f"winRate {win_rate:.1f}<{min_win_rate}")
    if mdd > max_mdd:
        hard_fails.append(f"mdd {mdd:.1f}>{max_mdd}")
    if sharpe < min_sharpe:
        hard_fails.append(f"sharpe {sharpe:.2f}<{min_sharpe}")
    if aum < min_aum:
        hard_fails.append(f"aum {aum:.0f}<{min_aum}")
    if require_positive_copier_pnl and copier_pnl <= 0:
        hard_fails.append("copierPnl<=0")
    if len(closed_trades) < min_closed_trades_sample:
        hard_fails.append(f"sample {len(closed_trades)}<{min_closed_trades_sample}")

    trade_score, trade_reasons = score_closed_trades(closed_trades)
    if hard_fails:
        return None

    # Blend leaderboard metrics with trade-level review.
    board = 0.0
    board += min(0.25, win_rate / 100.0 * 0.25)
    board += min(0.20, max(0.0, sharpe) / 5.0 * 0.20)
    board += min(0.15, max(0.0, (40 - mdd)) / 40.0 * 0.15)
    board += min(0.10, max(0.0, min(roi, 500)) / 500.0 * 0.10)
    board += 0.05 if copier_pnl > 0 else 0.0

    final = 0.55 * trade_score + 0.45 * board
    reasons = [
        f"board={board:.2f}",
        f"trades={trade_score:.2f}",
        f"roi={roi:.1f}",
        f"copierPnl={copier_pnl:.1f}",
        *trade_reasons,
    ]
    return TraderScore(
        portfolio_id=portfolio_id,
        nickname=nickname,
        score=final,
        reasons=reasons,
        meta={
            "winRate": win_rate,
            "mdd": mdd,
            "sharpRatio": sharpe,
            "aum": aum,
            "copierPnl": copier_pnl,
            "roi": roi,
            "trade_score": trade_score,
        },
    )


def classify_order(order: dict[str, Any]) -> str:
    """Return open | close | unknown for a lead-trader order event."""
    pnl = _safe_float(order.get("totalPnl"))
    side = str(order.get("side") or "").upper()
    position_side = str(order.get("positionSide") or "").upper()

    if abs(pnl) > 1e-9:
        return "close"

    if position_side == "LONG" and side == "BUY":
        return "open"
    if position_side == "SHORT" and side == "SELL":
        return "open"
    if position_side == "LONG" and side == "SELL":
        return "close"
    if position_side == "SHORT" and side == "BUY":
        return "close"
    return "unknown"
