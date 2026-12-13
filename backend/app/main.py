"""Entrypoint thin shell FastAPI untuk backend GENTING."""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_cors_origins_list, get_settings
from app.core.database import (
    check_sqlite_wal_ready,
    has_cached_auth_token,
    init_database,
)


@asynccontextmanager
async def app_lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Menjalankan inisialisasi SQLite WAL saat server FastAPI mulai."""
    init_database()
    yield


app = FastAPI(
    title="GENTING Backend API",
    description="Backend proxy bercache, aggregator geospasial, paket offline, dan posko keluarga.",
    version="0.1.0",
    lifespan=app_lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins_list(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_cdn_cache_headers(request: Request, call_next):
    """Menambahkan header Cache-Control CDN untuk endpoint GET MAGMA/analitik di mode live."""
    response = await call_next(request)
    if (
        request.method == "GET"
        and response.status_code == 200
        and get_settings().DATA_MODE.lower() == "live"
        and request.url.path.startswith(("/api/magma/", "/api/analytics/"))
    ):
        response.headers["Cache-Control"] = "public, s-maxage=900, stale-while-revalidate=300"
    return response


@app.get("/api/health")
def get_health_status() -> dict:
    """Mengembalikan status kesehatan backend, mode data, cache token, dan SQLite WAL."""
    settings = get_settings()
    return {
        "success": True,
        "data_mode": settings.DATA_MODE,
        "token_cached": has_cached_auth_token(),
        "sqlite_wal_ready": check_sqlite_wal_ready(),
        "server_time_iso": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


# ------------------------------------------------------------------------------
# Slot Registrasi Router Modular (Anti-Merge-Conflict)
# Setiap modul didaftarkan di bawah ini setelah router masing-masing selesai:
# ------------------------------------------------------------------------------
# [Heru] Modul MAGMA v2 & Location Risk:
from app.modules.magma.router import router as magma_router

app.include_router(magma_router, prefix="/api")

# [Heru] Modul External Geo (Open-Meteo, Nominatim, Overpass, OSRM):
from app.modules.external_geo.router import router as external_geo_router

app.include_router(external_geo_router, prefix="/api")

# [Heru] Modul Offline Pack (< 2 MB & Wi-Fi Hash Check):
from app.modules.offline_pack.router import router as offline_pack_router

app.include_router(offline_pack_router, prefix="/api")

# [Heru] Modul Posko Forum Keluarga:
from app.modules.family_forum.router import router as family_forum_router

app.include_router(family_forum_router, prefix="/api")
#
# [Basir] Modul Analitik Pola Fakta Historis (scikit-learn):
from app.modules.analytics.router import router as analytics_router
app.include_router(analytics_router, prefix="/api")

# [Basir] Modul Cek Fakta Cepat (Rule-Based Deterministik):
from app.modules.fact_check.router import router as fact_check_router
app.include_router(fact_check_router, prefix="/api")
