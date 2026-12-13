"""Router Paket Bertahan Hidup Offline dan pengecekan hash Auto-Update Wi-Fi."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Response

from app.core.config import get_settings
from app.modules.offline_pack.service import build_offline_survival_pack

router = APIRouter(prefix="/offline-pack", tags=["offline-pack"])


def _resolve_lng(lng: Optional[float], lon: Optional[float]) -> float:
    resolved = lon if lon is not None else lng
    if resolved is None:
        raise HTTPException(
            status_code=422,
            detail={
                "success": False,
                "error_code": "MISSING_LONGITUDE",
                "message_id": "Parameter koordinat bujur (lon atau lng) wajib diisi.",
            },
        )
    return resolved


@router.get("")
async def get_offline_pack(
    response: Response,
    lat: float = Query(..., description="Latitude lokasi"),
    lon: Optional[float] = Query(default=None, description="Longitude lokasi"),
    lng: Optional[float] = Query(default=None, description="Alias longitude"),
    label: Optional[str] = Query(default=None, description="Label wilayah buatan pengguna"),
    radius_m: int = Query(default=4000, ge=3000, le=5000),
) -> dict:
    """Mengunduh paket offline ringan (< 2 MB) tanpa tile WMS PVMBG."""
    resolved_lng = _resolve_lng(lng, lon)
    pack = await build_offline_survival_pack(
        lat=lat,
        lng=resolved_lng,
        label=label,
        radius_m=radius_m,
    )
    data_source = str(pack.get("location_risk", {}).get("data_source") or "mock")
    response.headers["X-Data-Source"] = data_source
    return pack


@router.get("/check")
async def check_offline_pack_update(
    lat: float = Query(...),
    lon: Optional[float] = Query(default=None),
    lng: Optional[float] = Query(default=None),
    current_hash: Optional[str] = Query(default=None),
    pack_hash: Optional[str] = Query(default=None),
) -> dict:
    """Memeriksa apakah paket offline di perangkat perlu diperbarui saat ada Wi-Fi."""
    resolved_lng = _resolve_lng(lng, lon)
    client_hash = (current_hash or pack_hash or "").strip()
    latest_pack = await build_offline_survival_pack(lat=lat, lng=resolved_lng)
    latest_hash = latest_pack["pack_hash"]
    settings = get_settings()
    return {
        "has_update": client_hash != latest_hash,
        "latest_pack_hash": latest_hash,
        "recommended_min_refresh_seconds": max(3600, settings.OFFLINE_PACK_TTL_SECONDS // 2),
    }
