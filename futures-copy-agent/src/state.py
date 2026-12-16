from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class StateStore:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.data: dict[str, Any] = {
            "seen_orders": {},
            "mirrors": {},
            "followed": [],
            "daily_pnl": 0.0,
            "day": "",
        }
        self.load()

    def load(self) -> None:
        if not self.path.exists():
            return
        try:
            self.data.update(json.loads(self.path.read_text(encoding="utf-8")))
        except json.JSONDecodeError:
            pass

    def save(self) -> None:
        self.path.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")

    def seen(self, portfolio_id: str, order_key: str) -> bool:
        bucket = self.data.setdefault("seen_orders", {}).setdefault(portfolio_id, [])
        return order_key in bucket

    def mark_seen(self, portfolio_id: str, order_key: str) -> None:
        bucket = self.data.setdefault("seen_orders", {}).setdefault(portfolio_id, [])
        bucket.append(order_key)
        # Keep memory bounded
        if len(bucket) > 500:
            self.data["seen_orders"][portfolio_id] = bucket[-400:]
        self.save()

    def set_followed(self, traders: list[dict[str, Any]]) -> None:
        self.data["followed"] = traders
        self.save()

    def set_mirror(self, key: str, payload: dict[str, Any]) -> None:
        self.data.setdefault("mirrors", {})[key] = payload
        self.save()

    def pop_mirror(self, key: str) -> dict[str, Any] | None:
        mirrors = self.data.setdefault("mirrors", {})
        value = mirrors.pop(key, None)
        self.save()
        return value

    def find_mirrors(self, portfolio_id: str, symbol: str, position_side: str) -> list[tuple[str, dict]]:
        out = []
        for key, payload in list(self.data.get("mirrors", {}).items()):
            if (
                payload.get("portfolio_id") == portfolio_id
                and payload.get("symbol") == symbol
                and payload.get("position_side") == position_side
            ):
                out.append((key, payload))
        return out
