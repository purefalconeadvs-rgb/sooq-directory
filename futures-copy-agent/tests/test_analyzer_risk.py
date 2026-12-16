from src.analyzer import classify_order, score_closed_trades, score_trader
from src.config import Settings
from src.risk import RiskManager


def test_classify_open_and_close():
    assert classify_order({"side": "SELL", "positionSide": "SHORT", "totalPnl": 0}) == "open"
    assert classify_order({"side": "BUY", "positionSide": "SHORT", "totalPnl": 12.5}) == "close"
    assert classify_order({"side": "BUY", "positionSide": "LONG", "totalPnl": 0}) == "open"


def test_score_closed_trades_prefers_consistency():
    good = [
        {
            "roi": 0.02,
            "closingPnl": 10,
            "leverage": 5,
            "opened": 1_000_000,
            "closed": 1_000_000 + 3_600_000,
        }
        for _ in range(25)
    ]
    score, reasons = score_closed_trades(good)
    assert score > 0.4
    assert any("win_rate" in r for r in reasons)


def test_score_trader_filters_high_mdd():
    portfolio = {
        "leadPortfolioId": "1",
        "nickname": "x",
        "winRate": 70,
        "mdd": 80,
        "sharpRatio": 2,
        "aum": 5000,
        "copierPnl": 100,
        "roi": 50,
    }
    trades = [
        {"roi": 0.01, "closingPnl": 5, "leverage": 5, "opened": 1, "closed": 2}
        for _ in range(25)
    ]
    assert (
        score_trader(
            portfolio,
            trades,
            min_win_rate=55,
            max_mdd=30,
            min_sharpe=1.0,
            min_aum=1000,
            require_positive_copier_pnl=True,
            min_closed_trades_sample=20,
        )
        is None
    )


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
