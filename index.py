"""Entrypoint ASGI FastAPI di root proyek untuk Vercel Python Framework Preset."""

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import init_database  # noqa: E402
from app.main import app  # noqa: E402

init_database()

__all__ = ["app"]
