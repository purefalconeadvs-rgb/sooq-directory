from __future__ import annotations

import argparse
import signal
import sys
import time

from .binance_futures import BinanceFuturesClient
from .binance_public import BinanceCopyPublicClient
from .config import load_settings
from .copier import Copier
from .logging_setup import setup_logging
from .risk import RiskManager
from .scout import Scout
from .state import StateStore


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Binance Futures AI copy-trading agent (global lead traders)"
    )
    parser.add_argument(
        "--once",
        action="store_true",
        help="Run one scout + one poll cycle then exit",
    )
    parser.add_argument(
        "--scout-only",
        action="store_true",
        help="Discover and score traders only",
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
        "Starting Futures Copy Agent | mode=%s capital=%.2f USDT",
        settings.trading_mode,
        settings.capital_usdt,
    )

    if settings.is_live and (not settings.binance_api_key or not settings.binance_api_secret):
        logger.error(
            "Live mode requires BINANCE_API_KEY and BINANCE_API_SECRET. "
            "Add them via App Secrets or futures-copy-agent/.env — never paste secrets in chat."
        )
        return 2

    public = BinanceCopyPublicClient()
    futures = BinanceFuturesClient(
        settings.binance_api_key,
        settings.binance_api_secret,
        dry_run=not settings.is_live,
    )
    risk = RiskManager(settings)
    state = StateStore(settings.state_file)

    stopping = False

    def _stop(*_args: object) -> None:
        nonlocal stopping
        stopping = True
        logger.info("Stop signal received")

    signal.signal(signal.SIGINT, _stop)
    signal.signal(signal.SIGTERM, _stop)

    try:
        if not args.scout_only:
            futures.ping()
        scout = Scout(public, settings)
        traders = scout.discover()
        if not traders:
            logger.error("No traders passed the filters. Loosen config/settings.yaml and retry.")
            return 1

        state.set_followed(
            [
                {
                    "portfolio_id": t.portfolio_id,
                    "nickname": t.nickname,
                    "score": t.score,
                    "meta": t.meta,
                    "reasons": t.reasons,
                }
                for t in traders
            ]
        )

        if args.scout_only:
            for t in traders:
                print(f"{t.score:.3f}\t{t.nickname}\t{t.portfolio_id}\t{t.meta}")
            return 0

        copier = Copier(
            settings=settings,
            public=public,
            futures=futures,
            risk=risk,
            state=state,
            traders=traders,
        )
        copier.bootstrap_seen()

        if args.once:
            copier.poll_once()
            logger.info("Single cycle complete")
            return 0

        logger.info(
            "Watching %s traders every %.1fs (Ctrl+C to stop)",
            len(traders),
            settings.poll_interval_sec,
        )
        while not stopping:
            if risk.halted():
                logger.warning("Daily loss limit hit — pausing new entries, still polling closes")
            copier.poll_once()
            time.sleep(settings.poll_interval_sec)
        return 0
    finally:
        public.close()
        futures.close()


if __name__ == "__main__":
    sys.exit(main())
