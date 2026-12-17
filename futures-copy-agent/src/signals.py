from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from .config import Settings
from .indicators import atr, ema, last_number, rsi
from .market_data import Candle

Side = Literal["LONG", "SHORT", "FLAT"]


@dataclass
class Signal:
    symbol: str
    side: Side
    score: float
    price: float
    atr: float
    stop_distance: float
    take_profit_distance: float
    reasons: list[str]


def _trend_side(candles: list[Candle], fast: int, slow: int) -> Side:
    closes = [c.close for c in candles]
    fast_series = ema(closes, fast)
    slow_series = ema(closes, slow)
    f = last_number(fast_series)
    s = last_number(slow_series)
    if f is None or s is None:
        return "FLAT"
    if f > s * 1.0005:
        return "LONG"
    if f < s * 0.9995:
        return "SHORT"
    return "FLAT"


def analyze_symbol(
    symbol: str,
    entry_candles: list[Candle],
    trend_candles: list[Candle],
    settings: Settings,
) -> Signal:
    closes = [c.close for c in entry_candles]
    volumes = [c.volume for c in entry_candles]
    price = closes[-1]

    fast = ema(closes, settings.ema_fast)
    slow = ema(closes, settings.ema_slow)
    rsi_series = rsi(closes, settings.rsi_period)
    atr_series = atr(entry_candles, settings.atr_period)

    f = last_number(fast)
    s = last_number(slow)
    r = last_number(rsi_series)
    a = last_number(atr_series)
    reasons: list[str] = []

    if None in (f, s, r, a) or a <= 0:
        return Signal(symbol, "FLAT", 0.0, price, 0.0, 0.0, 0.0, ["insufficient data"])

    vol_avg = sum(volumes[-21:-1]) / 20 if len(volumes) >= 21 else sum(volumes[:-1]) / max(1, len(volumes) - 1)
    vol_ratio = volumes[-1] / vol_avg if vol_avg > 0 else 0.0
    trend = _trend_side(trend_candles, settings.ema_fast, settings.ema_slow)

    long_score = 0.0
    short_score = 0.0

    # EMA structure on entry TF
    if f > s:
        long_score += 0.28
        reasons.append("ema_bull")
    elif f < s:
        short_score += 0.28
        reasons.append("ema_bear")

    # Momentum via RSI band
    if settings.rsi_long_min <= r <= settings.rsi_long_max:
        long_score += 0.22
        reasons.append(f"rsi_long_ok={r:.1f}")
    if settings.rsi_short_min <= r <= settings.rsi_short_max:
        short_score += 0.22
        reasons.append(f"rsi_short_ok={r:.1f}")

    # Higher timeframe alignment
    if trend == "LONG":
        long_score += 0.25
        reasons.append("htf_long")
    elif trend == "SHORT":
        short_score += 0.25
        reasons.append("htf_short")

    # Volume confirmation
    if vol_ratio >= settings.min_volume_ratio:
        long_score += 0.12
        short_score += 0.12
        reasons.append(f"vol_ratio={vol_ratio:.2f}")
    else:
        reasons.append(f"weak_volume={vol_ratio:.2f}")

    # Fresh cross bonus (last 3 bars)
    if len(fast) >= 3 and fast[-2] is not None and slow[-2] is not None:
        if fast[-3] is not None and slow[-3] is not None:
            if fast[-3] <= slow[-3] and f > s:
                long_score += 0.13
                reasons.append("bull_cross")
            if fast[-3] >= slow[-3] and f < s:
                short_score += 0.13
                reasons.append("bear_cross")

    if long_score >= short_score and long_score >= settings.min_signal_score and trend != "SHORT":
        side: Side = "LONG"
        score = long_score
    elif short_score > long_score and short_score >= settings.min_signal_score and trend != "LONG":
        side = "SHORT"
        score = short_score
    else:
        side = "FLAT"
        score = max(long_score, short_score)

    stop_distance = a * settings.stop_atr_mult
    tp_distance = stop_distance * settings.take_profit_r
    return Signal(
        symbol=symbol,
        side=side,
        score=min(1.0, score),
        price=price,
        atr=a,
        stop_distance=stop_distance,
        take_profit_distance=tp_distance,
        reasons=reasons,
    )
