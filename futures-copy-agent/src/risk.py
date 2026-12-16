from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from .config import Settings


@dataclass
class RiskDecision:
    allowed: bool
    reason: str
    margin_usdt: float = 0.0
    leverage: int = 1
    notional_usdt: float = 0.0


class RiskManager:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.day = date.today().isoformat()
        self.realized_pnl_today = 0.0
        self.open_positions = 0
        self.symbol_notional: dict[str, float] = {}

    def reset_day_if_needed(self) -> None:
        today = date.today().isoformat()
        if today != self.day:
            self.day = today
            self.realized_pnl_today = 0.0

    def record_realized(self, pnl: float) -> None:
        self.reset_day_if_needed()
        self.realized_pnl_today += pnl

    def halted(self) -> bool:
        self.reset_day_if_needed()
        return self.realized_pnl_today <= -self.settings.daily_loss_limit_usdt()

    def approve_entry(
        self,
        *,
        symbol: str,
        leader_leverage: int,
        price: float,
    ) -> RiskDecision:
        self.reset_day_if_needed()
        if self.halted():
            return RiskDecision(False, "daily loss limit reached")
        if self.open_positions >= self.settings.max_open_positions:
            return RiskDecision(False, "max open positions reached")
        if symbol not in self.settings.allowed_symbols:
            return RiskDecision(False, f"symbol {symbol} not allowed")
        if price <= 0:
            return RiskDecision(False, "invalid price")

        leverage = max(1, min(int(leader_leverage or 1), self.settings.max_leverage))
        margin = self.settings.max_margin_usdt()
        notional = margin * leverage
        max_symbol = self.settings.capital_usdt * self.settings.max_symbol_exposure_pct / 100.0
        current = self.symbol_notional.get(symbol, 0.0)
        if current + notional > max_symbol:
            room = max_symbol - current
            if room < self.settings.min_notional_usdt:
                return RiskDecision(False, "symbol exposure cap")
            notional = room
            margin = notional / leverage

        if notional < self.settings.min_notional_usdt:
            return RiskDecision(False, "below min notional")

        return RiskDecision(
            True,
            "ok",
            margin_usdt=margin,
            leverage=leverage,
            notional_usdt=notional,
        )

    def on_open(self, symbol: str, notional: float) -> None:
        self.open_positions += 1
        self.symbol_notional[symbol] = self.symbol_notional.get(symbol, 0.0) + notional

    def on_close(self, symbol: str, notional: float, realized_pnl: float = 0.0) -> None:
        self.open_positions = max(0, self.open_positions - 1)
        self.symbol_notional[symbol] = max(0.0, self.symbol_notional.get(symbol, 0.0) - notional)
        self.record_realized(realized_pnl)
