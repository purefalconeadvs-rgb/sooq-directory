from __future__ import annotations

import logging
import time
from typing import Any

from .analyzer import TraderScore, classify_order
from .binance_futures import BinanceFuturesClient
from .binance_public import BinanceCopyPublicClient
from .config import Settings
from .risk import RiskManager
from .state import StateStore

log = logging.getLogger("copy_agent")


def order_key(order: dict[str, Any]) -> str:
    return "|".join(
        [
            str(order.get("orderTime")),
            str(order.get("symbol")),
            str(order.get("side")),
            str(order.get("positionSide")),
            str(order.get("executedQty")),
            str(order.get("avgPrice")),
        ]
    )


class Copier:
    def __init__(
        self,
        *,
        settings: Settings,
        public: BinanceCopyPublicClient,
        futures: BinanceFuturesClient,
        risk: RiskManager,
        state: StateStore,
        traders: list[TraderScore],
    ) -> None:
        self.settings = settings
        self.public = public
        self.futures = futures
        self.risk = risk
        self.state = state
        self.traders = traders
        self._bootstrap_done: set[str] = set()

    def _infer_leverage(self, portfolio_id: str, symbol: str, order: dict[str, Any]) -> int:
        raw = order.get("leverage")
        if raw not in (None, ""):
            try:
                return max(1, int(float(raw)))
            except (TypeError, ValueError):
                pass
        try:
            history = self.public.position_history(portfolio_id, page=1, page_size=20)
            for trade in history:
                if str(trade.get("symbol") or "").upper() == symbol and trade.get("leverage"):
                    return max(1, int(float(trade["leverage"])))
        except Exception:  # noqa: BLE001
            pass
        return self.settings.max_leverage

    def bootstrap_seen(self) -> None:
        """Mark current order history as seen so we only copy NEW events."""
        for trader in self.traders:
            orders = self.public.order_history(trader.portfolio_id, page=1, page_size=50)
            for order in orders:
                self.state.mark_seen(trader.portfolio_id, order_key(order))
            self._bootstrap_done.add(trader.portfolio_id)
            log.info(
                "Bootstrapped %s orders for %s",
                len(orders),
                trader.nickname,
            )

    def poll_once(self) -> None:
        for trader in self.traders:
            try:
                orders = self.public.order_history(trader.portfolio_id, page=1, page_size=30)
            except Exception as exc:  # noqa: BLE001
                log.warning("order history error %s: %s", trader.nickname, exc)
                continue

            # Process oldest first among unseen
            unseen = [o for o in orders if not self.state.seen(trader.portfolio_id, order_key(o))]
            unseen.sort(key=lambda o: int(o.get("orderTime") or 0))
            for order in unseen:
                self._handle_order(trader, order)
                self.state.mark_seen(trader.portfolio_id, order_key(order))

    def _handle_order(self, trader: TraderScore, order: dict[str, Any]) -> None:
        symbol = str(order.get("symbol") or "").upper()
        side = str(order.get("side") or "").upper()
        position_side = str(order.get("positionSide") or "").upper()
        action = classify_order(order)
        log.info(
            "Signal %s | %s %s %s %s qty=%s px=%s pnl=%s action=%s",
            trader.nickname,
            symbol,
            side,
            position_side,
            order.get("type"),
            order.get("executedQty"),
            order.get("avgPrice"),
            order.get("totalPnl"),
            action,
        )

        if action == "open":
            self._mirror_open(trader, order)
        elif action == "close":
            self._mirror_close(trader, order)
        else:
            log.info("Skipped unknown order action")

    def _mirror_open(self, trader: TraderScore, order: dict[str, Any]) -> None:
        symbol = str(order.get("symbol") or "").upper()
        side = str(order.get("side") or "").upper()
        position_side = str(order.get("positionSide") or "BOTH").upper()
        leader_lev = self._infer_leverage(trader.portfolio_id, symbol, order)

        try:
            price = self.futures.mark_price(symbol)
        except Exception as exc:  # noqa: BLE001
            log.warning("mark price failed %s: %s", symbol, exc)
            return

        decision = self.risk.approve_entry(
            symbol=symbol,
            leader_leverage=leader_lev,
            price=price,
        )
        if not decision.allowed:
            log.info("Risk rejected entry: %s", decision.reason)
            return

        qty = self.futures.round_quantity(symbol, decision.notional_usdt / price)
        if qty <= 0 or not self.futures.ensure_min_notional(symbol, qty, price):
            log.info("Quantity too small after rounding for %s", symbol)
            return

        try:
            self.futures.set_margin_type(symbol, self.settings.default_margin_type)
            self.futures.set_leverage(symbol, decision.leverage)
            result = self.futures.place_market_order(
                symbol=symbol,
                side=side,
                quantity=qty,
                position_side=position_side if self.settings.hedge_mode else None,
            )
        except Exception as exc:  # noqa: BLE001
            log.error("Order failed: %s", exc)
            return

        mirror_id = order_key(order)
        self.state.set_mirror(
            mirror_id,
            {
                "portfolio_id": trader.portfolio_id,
                "nickname": trader.nickname,
                "symbol": symbol,
                "side": side,
                "position_side": position_side,
                "qty": qty,
                "notional": decision.notional_usdt,
                "leverage": decision.leverage,
                "opened_at": int(time.time() * 1000),
                "exchange": result,
            },
        )
        self.risk.on_open(symbol, decision.notional_usdt)
        log.info(
            "Mirrored OPEN %s %s %s qty=%s lev=%sx mode=%s",
            symbol,
            side,
            position_side,
            qty,
            decision.leverage,
            self.settings.trading_mode,
        )

    def _mirror_close(self, trader: TraderScore, order: dict[str, Any]) -> None:
        symbol = str(order.get("symbol") or "").upper()
        side = str(order.get("side") or "").upper()
        position_side = str(order.get("positionSide") or "BOTH").upper()
        mirrors = self.state.find_mirrors(trader.portfolio_id, symbol, position_side)
        if not mirrors:
            log.info("No local mirror to close for %s %s", symbol, position_side)
            return

        for key, payload in mirrors:
            qty = float(payload.get("qty") or 0)
            if qty <= 0:
                self.state.pop_mirror(key)
                continue
            try:
                result = self.futures.place_market_order(
                    symbol=symbol,
                    side=side,
                    quantity=qty,
                    position_side=position_side if self.settings.hedge_mode else None,
                    reduce_only=True,
                )
            except Exception as exc:  # noqa: BLE001
                log.error("Close failed: %s", exc)
                continue

            notional = float(payload.get("notional") or 0)
            realized = float(order.get("totalPnl") or 0)
            # Scale leader pnl roughly by our notional share if leader size known
            self.risk.on_close(symbol, notional, realized_pnl=0.0)
            self.state.pop_mirror(key)
            log.info(
                "Mirrored CLOSE %s %s %s qty=%s result=%s",
                symbol,
                side,
                position_side,
                qty,
                result.get("status") or result,
            )
            # Only close one mirrored lot per close signal for small accounts
            break
