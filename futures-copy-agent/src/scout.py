from __future__ import annotations

import logging
from typing import Any

from .analyzer import TraderScore, score_trader
from .binance_public import BinanceCopyPublicClient
from .config import Settings

log = logging.getLogger("copy_agent")


class Scout:
    def __init__(self, client: BinanceCopyPublicClient, settings: Settings) -> None:
        self.client = client
        self.settings = settings

    def discover(self) -> list[TraderScore]:
        portfolios: list[dict[str, Any]] = []
        for page in range(1, self.settings.pages_to_scan + 1):
            batch = self.client.list_lead_portfolios(
                page=page,
                time_range=self.settings.time_range,
                data_type=self.settings.rank_by,
            )
            if not batch:
                break
            portfolios.extend(batch)

        log.info("Scout fetched %s lead portfolios", len(portfolios))
        scored: list[TraderScore] = []
        for portfolio in portfolios:
            portfolio_id = str(portfolio.get("leadPortfolioId") or "")
            if not portfolio_id:
                continue
            try:
                closed = self.client.position_history(portfolio_id, page=1, page_size=50)
            except Exception as exc:  # noqa: BLE001
                log.warning("position history failed for %s: %s", portfolio_id, exc)
                continue

            result = score_trader(
                portfolio,
                closed,
                min_win_rate=self.settings.min_win_rate,
                max_mdd=self.settings.max_mdd,
                min_sharpe=self.settings.min_sharpe,
                min_aum=self.settings.min_aum,
                require_positive_copier_pnl=self.settings.require_positive_copier_pnl,
                min_closed_trades_sample=self.settings.min_closed_trades_sample,
            )
            if result is None:
                continue
            if result.score < self.settings.min_trade_score:
                continue
            scored.append(result)

        scored.sort(key=lambda item: item.score, reverse=True)
        selected = scored[: self.settings.top_traders_to_follow]
        for item in selected:
            log.info(
                "Selected trader %s (%s) score=%.3f | %s",
                item.nickname,
                item.portfolio_id,
                item.score,
                "; ".join(item.reasons[:5]),
            )
        return selected
