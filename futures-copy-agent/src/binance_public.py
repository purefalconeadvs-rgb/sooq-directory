from __future__ import annotations

from typing import Any

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

BASE = "https://www.binance.com"
HEADERS = {
    "Content-Type": "application/json",
    "clienttype": "web",
    "User-Agent": (
        "Mozilla/5.0 (compatible; FuturesCopyAgent/0.1; +https://github.com/local)"
    ),
    "Origin": "https://www.binance.com",
    "Referer": "https://www.binance.com/en/copy-trading",
}


class BinanceCopyPublicClient:
    """Public Binance copy-trade discovery endpoints (no API key)."""

    def __init__(self, timeout: float = 20.0) -> None:
        self._client = httpx.Client(base_url=BASE, headers=HEADERS, timeout=timeout)

    def close(self) -> None:
        self._client.close()

    @retry(wait=wait_exponential(multiplier=0.5, min=0.5, max=4), stop=stop_after_attempt(3))
    def _post(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        response = self._client.post(path, json=payload)
        response.raise_for_status()
        data = response.json()
        if not data.get("success", True) and data.get("code") not in {"000000", 0, "0", None}:
            raise RuntimeError(f"Binance public API error: {data}")
        return data

    def list_lead_portfolios(
        self,
        *,
        page: int = 1,
        time_range: str = "90D",
        data_type: str = "ROI",
        page_size: int = 30,
    ) -> list[dict[str, Any]]:
        payload = {
            "pageNumber": page,
            "pageSize": page_size,
            "timeRange": time_range,
            "dataType": data_type,
            "favoriteOnly": False,
            "hideFull": True,
            "nickname": "",
            "order": "DESC",
            "userAsset": 0,
            "portfolioType": "PUBLIC",
        }
        data = self._post(
            "/bapi/futures/v1/friendly/future/copy-trade/home-page/query-list",
            payload,
        )
        return list((data.get("data") or {}).get("list") or [])

    def position_history(
        self, portfolio_id: str, *, page: int = 1, page_size: int = 50
    ) -> list[dict[str, Any]]:
        data = self._post(
            "/bapi/futures/v1/friendly/future/copy-trade/lead-portfolio/position-history",
            {"portfolioId": portfolio_id, "pageNumber": page, "pageSize": page_size},
        )
        return list((data.get("data") or {}).get("list") or [])

    def order_history(
        self, portfolio_id: str, *, page: int = 1, page_size: int = 50
    ) -> list[dict[str, Any]]:
        data = self._post(
            "/bapi/futures/v1/friendly/future/copy-trade/lead-portfolio/order-history",
            {"portfolioId": portfolio_id, "pageNumber": page, "pageSize": page_size},
        )
        return list((data.get("data") or {}).get("list") or [])

    def portfolio_detail(self, portfolio_id: str) -> dict[str, Any]:
        response = self._client.get(
            "/bapi/futures/v1/friendly/future/copy-trade/lead-portfolio/detail",
            params={"portfolioId": portfolio_id},
        )
        response.raise_for_status()
        data = response.json()
        return dict(data.get("data") or {})
