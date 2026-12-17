from __future__ import annotations

import hashlib
import hmac
import logging
import time
from typing import Any
from urllib.parse import urlencode

import httpx

log = logging.getLogger("copy_agent")


class BinanceFuturesClient:
    """USDⓈ-M Futures REST client (fapi)."""

    def __init__(
        self,
        api_key: str,
        api_secret: str,
        *,
        dry_run: bool = True,
        base_url: str = "https://fapi.binance.com",
        public_data_url: str = "https://data-api.binance.vision",
        timeout: float = 20.0,
    ) -> None:
        self.api_key = api_key
        self.api_secret = api_secret.encode("utf-8")
        self.dry_run = dry_run
        self._client = httpx.Client(
            base_url=base_url,
            headers={"X-MBX-APIKEY": api_key} if api_key else {},
            timeout=timeout,
        )
        self._public = httpx.Client(base_url=public_data_url, timeout=timeout)
        self._exchange_info: dict[str, Any] | None = None
        self._fapi_available: bool | None = None

    def close(self) -> None:
        self._client.close()
        self._public.close()

    def _sign(self, params: dict[str, Any]) -> dict[str, Any]:
        params = {k: v for k, v in params.items() if v is not None}
        params["timestamp"] = int(time.time() * 1000)
        query = urlencode(params, doseq=True)
        signature = hmac.new(self.api_secret, query.encode(), hashlib.sha256).hexdigest()
        params["signature"] = signature
        return params

    def _request(
        self,
        method: str,
        path: str,
        params: dict[str, Any] | None = None,
        *,
        signed: bool = False,
    ) -> Any:
        params = dict(params or {})
        if signed:
            if not self.api_key or not self.api_secret:
                raise RuntimeError("BINANCE_API_KEY / BINANCE_API_SECRET are required for live calls")
            params = self._sign(params)
        response = self._client.request(method, path, params=params)
        if response.status_code >= 400:
            raise RuntimeError(f"Binance futures error {response.status_code}: {response.text}")
        if not response.content:
            return {}
        return response.json()

    def ping(self) -> bool:
        try:
            self._request("GET", "/fapi/v1/ping")
            self._fapi_available = True
            return True
        except Exception as exc:  # noqa: BLE001
            self._fapi_available = False
            if self.dry_run:
                log.warning(
                    "Futures API unreachable (%s). Dry-run continues via public data API.",
                    exc,
                )
                return False
            raise

    def exchange_info(self) -> dict[str, Any]:
        if self._exchange_info is None:
            try:
                self._exchange_info = self._request("GET", "/fapi/v1/exchangeInfo")
            except Exception:
                # Spot exchangeInfo is good enough for LOT_SIZE approximations in dry-run.
                response = self._public.get("/api/v3/exchangeInfo")
                response.raise_for_status()
                self._exchange_info = response.json()
        return self._exchange_info

    def symbol_filters(self, symbol: str) -> dict[str, Any]:
        info = self.exchange_info()
        for item in info.get("symbols", []):
            if item.get("symbol") == symbol:
                return {f["filterType"]: f for f in item.get("filters", [])}
        # Conservative defaults when filters unavailable
        return {
            "LOT_SIZE": {"stepSize": "0.001", "minQty": "0.001"},
            "MIN_NOTIONAL": {"notional": "5"},
        }

    def mark_price(self, symbol: str) -> float:
        try:
            data = self._request("GET", "/fapi/v1/premiumIndex", {"symbol": symbol})
            return float(data["markPrice"])
        except Exception:
            response = self._public.get("/api/v3/ticker/price", params={"symbol": symbol})
            response.raise_for_status()
            return float(response.json()["price"])

    def balance_usdt(self) -> float:
        if self.dry_run or not self.api_key:
            return 0.0
        balances = self._request("GET", "/fapi/v2/balance", signed=True)
        for row in balances:
            if row.get("asset") == "USDT":
                return float(row.get("availableBalance") or 0)
        return 0.0

    def account(self) -> dict[str, Any]:
        if self.dry_run or not self.api_key:
            return {"totalWalletBalance": "0", "availableBalance": "0"}
        return self._request("GET", "/fapi/v2/account", signed=True)

    def set_leverage(self, symbol: str, leverage: int) -> dict[str, Any]:
        if self.dry_run:
            log.info("[DRY] set_leverage %s -> %sx", symbol, leverage)
            return {"symbol": symbol, "leverage": leverage}
        return self._request(
            "POST",
            "/fapi/v1/leverage",
            {"symbol": symbol, "leverage": leverage},
            signed=True,
        )

    def set_margin_type(self, symbol: str, margin_type: str = "CROSSED") -> None:
        if self.dry_run:
            log.info("[DRY] set_margin_type %s -> %s", symbol, margin_type)
            return
        try:
            self._request(
                "POST",
                "/fapi/v1/marginType",
                {"symbol": symbol, "marginType": margin_type},
                signed=True,
            )
        except RuntimeError as exc:
            # -4046 already set
            if "-4046" in str(exc):
                return
            raise

    def place_market_order(
        self,
        *,
        symbol: str,
        side: str,
        quantity: float,
        position_side: str | None = None,
        reduce_only: bool = False,
    ) -> dict[str, Any]:
        params: dict[str, Any] = {
            "symbol": symbol,
            "side": side,
            "type": "MARKET",
            "quantity": quantity,
        }
        if position_side:
            params["positionSide"] = position_side
        if reduce_only and not position_side:
            params["reduceOnly"] = "true"

        if self.dry_run:
            fake = {
                "symbol": symbol,
                "side": side,
                "type": "MARKET",
                "origQty": str(quantity),
                "positionSide": position_side,
                "status": "FILLED",
                "dry_run": True,
            }
            log.info("[DRY] order %s", fake)
            return fake

        return self._request("POST", "/fapi/v1/order", params, signed=True)

    def position_risk(self, symbol: str | None = None) -> list[dict[str, Any]]:
        if self.dry_run or not self.api_key:
            return []
        params = {"symbol": symbol} if symbol else {}
        return self._request("GET", "/fapi/v2/positionRisk", params, signed=True)

    def round_quantity(self, symbol: str, quantity: float) -> float:
        filters = self.symbol_filters(symbol)
        step = float(filters["LOT_SIZE"]["stepSize"])
        minimum = float(filters["LOT_SIZE"]["minQty"])
        precision = max(0, str(step)[::-1].find("."))
        # Floor to step
        steps = int(quantity / step)
        rounded = steps * step
        rounded = float(f"{rounded:.{precision}f}")
        if rounded < minimum:
            return 0.0
        return rounded

    def ensure_min_notional(self, symbol: str, quantity: float, price: float) -> bool:
        filters = self.symbol_filters(symbol)
        min_notional = float(
            filters.get("MIN_NOTIONAL", {}).get("notional")
            or filters.get("NOTIONAL", {}).get("minNotional")
            or 5
        )
        return quantity * price >= min_notional
