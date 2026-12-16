from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class StateStore:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.data: dict[str, Any] = {
            "positions": {},
            "last_signals": {},
            "daily_pnl": 0.0,
            "day": "",
        }
        self.load()

    def load(self) -> None:
        if not self.path.exists():
            return
        try:
            loaded = json.loads(self.path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                self.data.update(loaded)
        except json.JSONDecodeError:
            pass

    def save(self) -> None:
        self.path.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")

    def get_position(self, symbol: str) -> dict[str, Any] | None:
        pos = self.data.get("positions", {}).get(symbol)
        return dict(pos) if isinstance(pos, dict) else None

    def set_position(self, symbol: str, payload: dict[str, Any]) -> None:
        self.data.setdefault("positions", {})[symbol] = payload
        self.save()

    def clear_position(self, symbol: str) -> dict[str, Any] | None:
        positions = self.data.setdefault("positions", {})
        value = positions.pop(symbol, None)
        self.save()
        return value

    def open_symbols(self) -> list[str]:
        return list(self.data.get("positions", {}).keys())

    def remember_signal(self, symbol: str, payload: dict[str, Any]) -> None:
        self.data.setdefault("last_signals", {})[symbol] = payload
        self.save()
