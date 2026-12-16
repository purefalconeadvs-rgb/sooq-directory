from src.config import Settings
from src.indicators import ema, rsi
from src.market_data import Candle
from src.risk import RiskManager
from src.signals import analyze_symbol


def _candle(i: int, close: float, volume: float = 1000) -> Candle:
    return Candle(
        open_time=i,
        open=close,
        high=close * 1.002,
        low=close * 0.998,
        close=close,
        volume=volume,
        close_time=i + 1,
    )


def test_ema_and_rsi_basic():
    values = [float(i) for i in range(1, 40)]
    e = ema(values, 5)
    assert e[-1] is not None
    r = rsi(values, 14)
    assert r[-1] is not None
    assert 50 < r[-1] <= 100


def test_bullish_signal_from_uptrend():
    # Strong uptrend with rising volume near the end
    entry = [_candle(i, 100 + i * 0.8, volume=900 + i * 5) for i in range(80)]
    trend = [_candle(i, 100 + i * 1.1, volume=1000) for i in range(80)]
    settings = Settings(min_signal_score=0.55, min_volume_ratio=1.0)
    signal = analyze_symbol("BTCUSDT", entry, trend, settings)
    assert signal.side in {"LONG", "FLAT"}
    assert signal.atr > 0
    if signal.side == "LONG":
        assert signal.score >= 0.55
        assert signal.stop_distance > 0
        assert signal.take_profit_distance > signal.stop_distance


def test_risk_caps_for_100_usdt():
    settings = Settings(
        capital_usdt=100,
        max_leverage=5,
        max_margin_per_trade_pct=12,
        max_symbol_exposure_pct=100,
    )
    risk = RiskManager(settings)
    decision = risk.approve_entry(symbol="BTCUSDT", leader_leverage=40, price=90000)
    assert decision.allowed
    assert decision.leverage == 5
    assert decision.margin_usdt == 12
    assert decision.notional_usdt == 60
