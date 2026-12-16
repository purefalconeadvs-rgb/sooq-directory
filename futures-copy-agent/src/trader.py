from __future__ import annotations

import logging
import time
from typing import Any

from .binance_futures import BinanceFuturesClient
from .config import Settings
from .market_data import MarketDataClient
from .risk import RiskManager
from .signals import Signal, analyze_symbol
from .state import StateStore

log = logging.getLogger("copy_agent")


class AutonomousTrader:
    """Own-source Futures trader: market data → signals → risk → execution."""

    def __init__(
        self,
        *,
        settings: Settings,
        market: MarketDataClient,
        futures: BinanceFuturesClient,
        risk: RiskManager,
        state: StateStore,
    ) -> None:
        self.settings = settings
        self.market = market
        self.futures = futures
        self.risk = risk
        self.state = state
        self._sync_risk_from_state()

    def _sync_risk_from_state(self) -> None:
        self.risk.open_positions = 0
        self.risk.symbol_notional = {}
        for symbol, payload in self.state.data.get("positions", {}).items():
            notional = float(payload.get("notional") or 0)
            self.risk.on_open(symbol, notional)

    def scan_signals(self) -> list[Signal]:
        signals: list[Signal] = []
        for symbol in self.settings.allowed_symbols:
            try:
                entry = self.market.klines(
                    symbol, self.settings.timeframe, self.settings.kline_limit
                )
                trend = self.market.klines(
                    symbol, self.settings.trend_timeframe, self.settings.kline_limit
                )
                signal = analyze_symbol(symbol, entry, trend, self.settings)
                signals.append(signal)
                self.state.remember_signal(
                    symbol,
                    {
                        "side": signal.side,
                        "score": signal.score,
                        "price": signal.price,
                        "reasons": signal.reasons,
                        "ts": int(time.time() * 1000),
                    },
                )
                log.info(
                    "Signal %s %s score=%.2f price=%.4f atr=%.4f | %s",
                    symbol,
                    signal.side,
                    signal.score,
                    signal.price,
                    signal.atr,
                    "; ".join(signal.reasons[:6]),
                )
            except Exception as exc:  # noqa: BLE001
                log.warning("Signal scan failed for %s: %s", symbol, exc)
        return signals

    def manage_exits(self, signals: list[Signal]) -> None:
        by_symbol = {s.symbol: s for s in signals}
        for symbol in list(self.state.open_symbols()):
            position = self.state.get_position(symbol)
            if not position:
                continue
            signal = by_symbol.get(symbol)
            price = signal.price if signal else self.market.price(symbol)
            side = str(position.get("side"))
            entry = float(position.get("entry_price") or 0)
            stop = float(position.get("stop_price") or 0)
            take = float(position.get("take_profit_price") or 0)
            should_close = False
            reason = ""

            if side == "LONG":
                if stop and price <= stop:
                    should_close, reason = True, "stop"
                elif take and price >= take:
                    should_close, reason = True, "take_profit"
                elif signal and signal.side == "SHORT" and signal.score >= self.settings.min_signal_score:
                    should_close, reason = True, "opposite_signal"
            elif side == "SHORT":
                if stop and price >= stop:
                    should_close, reason = True, "stop"
                elif take and price <= take:
                    should_close, reason = True, "take_profit"
                elif signal and signal.side == "LONG" and signal.score >= self.settings.min_signal_score:
                    should_close, reason = True, "opposite_signal"

            if should_close:
                self._close_position(symbol, position, reason)

    def manage_entries(self, signals: list[Signal]) -> None:
        ranked = sorted(
            [s for s in signals if s.side in {"LONG", "SHORT"}],
            key=lambda s: s.score,
            reverse=True,
        )
        for signal in ranked:
            if self.state.get_position(signal.symbol):
                continue
            self._open_position(signal)

    def cycle(self) -> list[Signal]:
        signals = self.scan_signals()
        self.manage_exits(signals)
        self.manage_entries(signals)
        return signals

    def _open_position(self, signal: Signal) -> None:
        decision = self.risk.approve_entry(
            symbol=signal.symbol,
            leader_leverage=self.settings.max_leverage,
            price=signal.price,
        )
        if not decision.allowed:
            log.info("Risk rejected %s: %s", signal.symbol, decision.reason)
            return

        qty = self.futures.round_quantity(signal.symbol, decision.notional_usdt / signal.price)
        if qty <= 0 or not self.futures.ensure_min_notional(signal.symbol, qty, signal.price):
            log.info("Qty too small for %s", signal.symbol)
            return

        order_side = "BUY" if signal.side == "LONG" else "SELL"
        position_side = signal.side if self.settings.hedge_mode else None

        if signal.side == "LONG":
            stop_price = signal.price - signal.stop_distance
            take_price = signal.price + signal.take_profit_distance
        else:
            stop_price = signal.price + signal.stop_distance
            take_price = signal.price - signal.take_profit_distance

        try:
            self.futures.set_margin_type(signal.symbol, self.settings.default_margin_type)
            self.futures.set_leverage(signal.symbol, decision.leverage)
            result = self.futures.place_market_order(
                symbol=signal.symbol,
                side=order_side,
                quantity=qty,
                position_side=position_side,
            )
        except Exception as exc:  # noqa: BLE001
            log.error("Open failed %s: %s", signal.symbol, exc)
            return

        payload: dict[str, Any] = {
            "side": signal.side,
            "qty": qty,
            "notional": decision.notional_usdt,
            "leverage": decision.leverage,
            "entry_price": signal.price,
            "stop_price": stop_price,
            "take_profit_price": take_price,
            "score": signal.score,
            "reasons": signal.reasons,
            "opened_at": int(time.time() * 1000),
            "exchange": result,
        }
        self.state.set_position(signal.symbol, payload)
        self.risk.on_open(signal.symbol, decision.notional_usdt)
        log.info(
            "OPEN %s %s qty=%s lev=%sx stop=%.4f tp=%.4f mode=%s",
            signal.symbol,
            signal.side,
            qty,
            decision.leverage,
            stop_price,
            take_price,
            self.settings.trading_mode,
        )

    def _close_position(self, symbol: str, position: dict[str, Any], reason: str) -> None:
        side = str(position.get("side"))
        qty = float(position.get("qty") or 0)
        if qty <= 0:
            self.state.clear_position(symbol)
            return
        order_side = "SELL" if side == "LONG" else "BUY"
        position_side = side if self.settings.hedge_mode else None
        try:
            result = self.futures.place_market_order(
                symbol=symbol,
                side=order_side,
                quantity=qty,
                position_side=position_side,
                reduce_only=True,
            )
        except Exception as exc:  # noqa: BLE001
            log.error("Close failed %s: %s", symbol, exc)
            return

        notional = float(position.get("notional") or 0)
        entry = float(position.get("entry_price") or 0)
        try:
            mark = self.market.price(symbol)
        except Exception:  # noqa: BLE001
            mark = entry
        pnl = (mark - entry) * qty if side == "LONG" else (entry - mark) * qty
        self.risk.on_close(symbol, notional, realized_pnl=pnl)
        self.state.clear_position(symbol)
        log.info(
            "CLOSE %s %s reason=%s pnl≈%.4f result=%s",
            symbol,
            side,
            reason,
            pnl,
            result.get("status") or result,
        )
