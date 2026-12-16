from __future__ import annotations

import os
from pathlib import Path
from typing import Literal

import yaml
from dotenv import load_dotenv
from pydantic import BaseModel, Field, field_validator


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SETTINGS = ROOT / "config" / "settings.yaml"


class Settings(BaseModel):
    capital_usdt: float = 100
    trading_mode: Literal["dry_run", "live"] = "dry_run"

    max_leverage: int = 5
    max_open_positions: int = 2
    max_margin_per_trade_pct: float = 12
    risk_per_trade_pct: float = 2.0
    daily_loss_limit_pct: float = 8.0
    max_symbol_exposure_pct: float = 25
    min_notional_usdt: float = 5.5

    time_range: str = "90D"
    rank_by: str = "ROI"
    pages_to_scan: int = 3
    top_traders_to_follow: int = 3
    min_win_rate: float = 55
    max_mdd: float = 30
    min_sharpe: float = 1.2
    min_aum: float = 1000
    require_positive_copier_pnl: bool = True
    min_closed_trades_sample: int = 20
    min_trade_score: float = 0.62

    poll_interval_sec: float = 4
    allowed_symbols: list[str] = Field(
        default_factory=lambda: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT"]
    )
    hedge_mode: bool = True
    default_margin_type: str = "CROSSED"

    state_path: str = "data/state.json"
    logs_path: str = "data/agent.log"

    binance_api_key: str = ""
    binance_api_secret: str = ""

    @field_validator("allowed_symbols")
    @classmethod
    def _upper_symbols(cls, value: list[str]) -> list[str]:
        return [s.upper() for s in value]

    @property
    def is_live(self) -> bool:
        return self.trading_mode == "live"

    @property
    def state_file(self) -> Path:
        path = Path(self.state_path)
        return path if path.is_absolute() else ROOT / path

    @property
    def log_file(self) -> Path:
        path = Path(self.logs_path)
        return path if path.is_absolute() else ROOT / path

    def max_margin_usdt(self) -> float:
        return self.capital_usdt * self.max_margin_per_trade_pct / 100.0

    def daily_loss_limit_usdt(self) -> float:
        return self.capital_usdt * self.daily_loss_limit_pct / 100.0


def load_settings(path: Path | None = None) -> Settings:
    load_dotenv(ROOT / ".env")
    settings_path = path or DEFAULT_SETTINGS
    raw: dict = {}
    if settings_path.exists():
        with settings_path.open(encoding="utf-8") as fh:
            raw = yaml.safe_load(fh) or {}

    env_mode = os.getenv("TRADING_MODE")
    if env_mode in {"dry_run", "live"}:
        raw["trading_mode"] = env_mode

    capital = os.getenv("CAPITAL_USDT")
    if capital:
        raw["capital_usdt"] = float(capital)

    raw["binance_api_key"] = os.getenv("BINANCE_API_KEY", "")
    raw["binance_api_secret"] = os.getenv("BINANCE_API_SECRET", "")
    return Settings.model_validate(raw)
