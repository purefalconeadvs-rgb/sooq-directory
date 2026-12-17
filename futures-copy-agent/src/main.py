from __future__ import annotations

import argparse
import signal
import sys
import time

from .binance_futures import BinanceFuturesClient
from .config import load_settings
from .logging_setup import setup_logging
from .market_data import MarketDataClient
from .risk import RiskManager
from .state import StateStore
from .trader import AutonomousTrader


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Binance Futures autonomous trading agent (own market signals)"
    )
    parser.add_argument(
        "--once",
        action="store_true",
        help="Run one signal/trade cycle then exit",
    )
    parser.add_argument(
        "--signals-only",
        action="store_true",
        help="Scan and print signals without placing orders",
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Force live trading mode (overrides TRADING_MODE=dry_run)",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    settings = load_settings()
    if args.live:
        settings.trading_mode = "live"

    logger = setup_logging(settings.log_file)
    logger.info(
        "Starting autonomous Futures agent | mode=%s capital=%.2f USDT symbols=%s",
        settings.trading_mode,
        settings.capital_usdt,
        ",".join(settings.allowed_symbols),
    )

    if settings.is_live and (not settings.binance_api_key or not settings.binance_api_secret):
        logger.error(
            "Live mode requires BINANCE_API_KEY and BINANCE_API_SECRET. "
            "Add them via App Secrets or futures-copy-agent/.env — never paste secrets in chat."
        )
        return 2

    market = MarketDataClient()
    futures = BinanceFuturesClient(
        settings.binance_api_key,
        settings.binance_api_secret,
        dry_run=not settings.is_live,
    )
    risk = RiskManager(settings)
    state = StateStore(settings.state_file)
    trader = AutonomousTrader(
        settings=settings,
        market=market,
        futures=futures,
        risk=risk,
        state=state,
    )

    stopping = False

    def _stop(*_args: object) -> None:
        nonlocal stopping
        stopping = True
        logger.info("Stop signal received")

    signal.signal(signal.SIGINT, _stop)
    signal.signal(signal.SIGTERM, _stop)

    try:
        if not args.signals_only:
            futures.ping()

        if args.signals_only:
            signals = trader.scan_signals()
            for item in signals:
                print(
                    f"{item.symbol}\t{item.side}\t{item.score:.3f}\t{item.price}\t{';'.join(item.reasons)}"
                )
            return 0

        if args.once:
            trader.cycle()
            logger.info("Single cycle complete")
            return 0

        logger.info(
            "Looping every %.1fs on %s/%s (Ctrl+C to stop)",
            settings.poll_interval_sec,
            settings.timeframe,
            settings.trend_timeframe,
        )
        while not stopping:
            if risk.halted():
                logger.warning("Daily loss limit hit — managing exits only")
                signals = trader.scan_signals()
                trader.manage_exits(signals)
            else:
                trader.cycle()
            time.sleep(settings.poll_interval_sec)
        return 0
    finally:
        market.close()
        futures.close()


if __name__ == "__main__":
    sys.exit(main())
