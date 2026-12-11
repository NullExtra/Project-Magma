"""Loader JSON snapshot lokal untuk mode mock dan portofolio offline."""

import json
from pathlib import Path
from typing import Any

from app.core.config import get_snapshots_dir


def load_snapshot_json(snapshot_filename: str) -> Any:
    """Membaca file JSON dari direktori backend/snapshots secara aman."""
    snapshots_dir = get_snapshots_dir()
    safe_name = Path(snapshot_filename).name
    target_path = (snapshots_dir / safe_name).resolve()
    if not target_path.is_file():
        raise FileNotFoundError(f"Snapshot tidak ditemukan: {safe_name}")
    with target_path.open("r", encoding="utf-8") as file_obj:
        return json.load(file_obj)
