"""Konfigurasi terpusat backend GENTING berbasis environment variables (.env)."""

import os
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_ENV_FILE = PROJECT_ROOT / ".env"


class Settings(BaseSettings):
    """Pengaturan aplikasi backend yang dimuat dari file .env."""

    model_config = SettingsConfigDict(
        env_file=str(DEFAULT_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    PVMBG_API_BASE_URL: str = "https://vsi.esdm.go.id/data"
    PVMBG_APP_ID: str = "00000000-0000-0000-0000-000000000000"
    PVMBG_SECRET_KEY: str = "REPLACE_WITH_TEAM_SECRET_KEY"

    DATA_MODE: str = "mock"

    SQLITE_DB_PATH: str = "./backend/.genting_store.sqlite3"
    TOKEN_CACHE_PATH: str = "./backend/.token_cache.json"
    CACHE_TTL_SECONDS: int = 900
    OFFLINE_PACK_TTL_SECONDS: int = 7200
    MIN_POLL_INTERVAL_SECONDS: int = 60

    OPEN_METEO_WEATHER_URL: str = "https://api.open-meteo.com/v1/forecast"
    OPEN_METEO_ELEVATION_URL: str = "https://api.open-meteo.com/v1/elevation"
    NOMINATIM_BASE_URL: str = "https://nominatim.openstreetmap.org"
    NOMINATIM_USER_AGENT: str = "GentingGeohazardApp/1.0 (contact: team@project-magma.local)"
    OVERPASS_BASE_URL: str = "https://overpass-api.de/api/interpreter"
    OSRM_BASE_URL: str = "https://router.project-osrm.org"

    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    CORS_ORIGINS: str = "http://localhost:5173"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Mengembalikan instance Settings tunggal yang di-cache."""
    return Settings()


def is_vercel_serverless() -> bool:
    """Mendeteksi environment serverless Vercel di mana filesystem utama bersifat read-only."""
    return os.getenv("VERCEL") == "1" or bool(os.getenv("VERCEL_ENV"))


def get_sqlite_db_path() -> Path:
    """Mengembalikan path absolut file SQLite WAL relatif terhadap PROJECT_ROOT (atau /tmp di Vercel)."""
    settings = get_settings()
    raw_str = settings.SQLITE_DB_PATH.strip()
    if is_vercel_serverless() and not raw_str.startswith("/tmp"):
        return Path("/tmp/.genting_store.sqlite3")
    raw_path = Path(raw_str)
    if raw_path.is_absolute():
        return raw_path
    return (PROJECT_ROOT / raw_path).resolve()


def get_token_cache_path() -> Path:
    """Mengembalikan path absolut file cadangan token lokal (atau /tmp di Vercel)."""
    settings = get_settings()
    raw_str = settings.TOKEN_CACHE_PATH.strip()
    if is_vercel_serverless() and not raw_str.startswith("/tmp"):
        return Path("/tmp/.token_cache.json")
    raw_path = Path(raw_str)
    if raw_path.is_absolute():
        return raw_path
    return (PROJECT_ROOT / raw_path).resolve()


def get_snapshots_dir() -> Path:
    """Mengembalikan path direktori snapshot mock backend."""
    return (PROJECT_ROOT / "backend" / "snapshots").resolve()


def get_cors_origins_list() -> List[str]:
    """Mengurai daftar origin CORS yang diizinkan dari string dipisah koma."""
    settings = get_settings()
    return [origin.strip().rstrip("/") for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]
