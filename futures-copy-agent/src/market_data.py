from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential


@dataclass
class Candle:
    open_time: int
    open: float
    high: float
    low: float
    close: float
    volume: float
    close_time: int


class MarketDataClient:
    """Public market data via Binance data API (works when fapi is geo-blocked)."""

    def __init__(
        self,
        base_url: str = "https://data-api.binance.vision",
        timeout: float = 20.0,
    ) -> None:
        self._client = httpx.Client(base_url=base_url, timeout=timeout)

    def close(self) -> None:
        self._client.close()

    @retry(wait=wait_exponential(multiplier=0.4, min=0.4, max=3), stop=stop_after_attempt(3))
    def klines(self, symbol: str, interval: str, limit: int = 120) -> list[Candle]:
        response = self._client.get(
            "/api/v3/klines",
            params={"symbol": symbol, "interval": interval, "limit": limit},
        )
        response.raise_for_status()
        rows: list[Any] = response.json()
        candles: list[Candle] = []
        for row in rows:
            candles.append(
                Candle(
                    open_time=int(row[0]),
                    open=float(row[1]),
                    high=float(row[2]),
                    low=float(row[3]),
                    close=float(row[4]),
                    volume=float(row[5]),
                    close_time=int(row[6]),
                )
            )
        return candles

    def price(self, symbol: str) -> float:
        response = self._client.get("/api/v3/ticker/price", params={"symbol": symbol})
        response.raise_for_status()
        return float(response.json()["price"])
