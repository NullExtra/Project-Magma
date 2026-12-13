"""Router endpoint MAGMA v2 & cek risiko lokasi terintegrasi."""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Response

from app.modules.external_geo.service import fetch_open_meteo_elevation, fetch_open_meteo_weather
from app.modules.magma.service import (
    fetch_magma_resource,
    fetch_my_location_official,
    validate_indonesia_coordinates,
)

router = APIRouter(tags=["magma"])


def _apply_cache_headers(response: Response, data_source: str, age_seconds: int) -> None:
    response.headers["X-Data-Source"] = data_source
    response.headers["X-Cache-Age-Seconds"] = str(age_seconds)


def _resolve_lng(lng: Optional[float], lon: Optional[float]) -> float:
    resolved = lng if lng is not None else lon
    if resolved is None:
        raise HTTPException(
            status_code=422,
            detail={
                "success": False,
                "error_code": "MISSING_LONGITUDE",
                "message_id": "Parameter koordinat bujur (lng atau lon) wajib diisi.",
            },
        )
    return resolved


@router.get("/magma/my-location")
async def get_magma_my_location(
    response: Response,
    lat: float = Query(..., description="Latitude (-11.5 sampai 6.5)"),
    lng: Optional[float] = Query(default=None, description="Longitude (94.5 sampai 141.5)"),
    lon: Optional[float] = Query(default=None, description="Alias longitude"),
) -> dict:
    """Endpoint cek status bahaya resmi PVMBG berdasarkan titik koordinat."""
    resolved_lng = _resolve_lng(lng, lon)
    payload, data_source, age_seconds = await fetch_my_location_official(lat, resolved_lng)
    _apply_cache_headers(response, data_source, age_seconds)
    return {
        "success": True,
        "data_source": data_source,
        "coordinates": {"lat": lat, "lng": resolved_lng},
        **payload,
    }


@router.get("/location-risk")
async def get_location_risk(
    response: Response,
    lat: float = Query(..., description="Latitude (-11.5 sampai 6.5)"),
    lng: Optional[float] = Query(default=None, description="Longitude (94.5 sampai 141.5)"),
    lon: Optional[float] = Query(default=None, description="Alias longitude"),
) -> dict:
    """Fusi status resmi PVMBG dengan konteks cuaca/elevasi Open-Meteo secara terpisah tegas."""
    resolved_lng = _resolve_lng(lng, lon)
    validate_indonesia_coordinates(lat, resolved_lng)

    hazard_data, hazard_source, age_seconds = await fetch_my_location_official(lat, resolved_lng)
    weather_data, _w_src, _w_age = await fetch_open_meteo_weather(lat, resolved_lng)
    elevations, _e_src, _e_age = await fetch_open_meteo_elevation([(lat, resolved_lng)])
    elevation_m = elevations[0] if elevations else None

    _apply_cache_headers(response, hazard_source, age_seconds)
    return {
        "success": True,
        "data_source": hazard_source,
        "fetched_at_iso": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "coordinates": {
            "lat": lat,
            "lng": resolved_lng,
            "elevation_m": elevation_m,
        },
        "administrative_area": hazard_data["administrative_area"],
        "official_hazard": hazard_data["official_hazard"],
        "weather_context": weather_data,
    }


@router.get("/magma/dashboard")
async def get_magma_dashboard(response: Response) -> dict:
    """Ringkasan dashboard status gunung api, rektek, statistik, dan kejadian terbaru."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="dashboard",
        upstream_path="/api/v2/home/esdm",
        ttl_seconds=900,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/volcano/list/status")
@router.get("/magma/volcanoes")
async def get_volcano_list_status(response: Response) -> dict:
    """Daftar tingkat aktivitas gunung api Indonesia (Level I-IV)."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="volcano_list_status",
        upstream_path="/api/v2/volcano/list/status",
        ttl_seconds=900,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/volcano/var")
async def get_volcano_var_list(response: Response) -> list:
    """Daftar laporan aktivitas gunung api (VAR) terbaru per gunung api."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="volcano_var",
        upstream_path="/api/v2/volcano/var",
        ttl_seconds=1200,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/volcano/ven/latest")
async def get_volcano_ven_latest(response: Response) -> dict:
    """Kejadian letusan gunung api (VEN) terbaru."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="volcano_ven_latest",
        upstream_path="/api/v2/volcano/ven/latest",
        ttl_seconds=900,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/volcano/vona/latest")
async def get_volcano_vona_latest(response: Response) -> dict:
    """Peringatan abu vulkanik penerbangan (VONA) terbaru."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="volcano_vona_latest",
        upstream_path="/api/v2/volcano/vona/latest",
        ttl_seconds=900,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/volcano/visual")
async def get_volcano_visual(
    response: Response,
    volcano_code: Optional[str] = Query(default=None),
    page: int = Query(default=0, ge=0),
    size: int = Query(default=10, ge=1, le=50),
    search: Optional[str] = Query(default=None),
) -> dict:
    """Daftar kamera pantau CCTV/IRCAM/Thermal gunung api (0-indexed page)."""
    params = {"page": page, "size": size}
    if volcano_code:
        params["volcano_code"] = volcano_code
    if search:
        params["search"] = search
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="volcano_visual",
        upstream_path="/api/v2/volcano/visual",
        ttl_seconds=900,
        params=params,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/volcano/helicorder")
async def get_volcano_helicorder(
    response: Response,
    volcano_code: Optional[str] = Query(default=None),
    page: int = Query(default=0, ge=0),
    size: int = Query(default=10, ge=1, le=50),
    search: Optional[str] = Query(default=None),
) -> dict:
    """Daftar seismogram helicorder gunung api aktif (0-indexed page)."""
    params = {"page": page, "size": size}
    if volcano_code:
        params["volcano_code"] = volcano_code
    if search:
        params["search"] = search
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="volcano_helicorder",
        upstream_path="/api/v2/volcano/helicorder",
        ttl_seconds=900,
        params=params,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/ground-movement/latest")
@router.get("/magma/ground-movements")
async def get_ground_movement_latest(response: Response) -> dict:
    """Tanggapan kejadian gerakan tanah (longsor) terbaru."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="ground_movement_latest",
        upstream_path="/api/v2/ground-movement/latest",
        ttl_seconds=1200,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/earthquake-tsunami/latest")
@router.get("/magma/earthquakes")
async def get_earthquake_tsunami_latest(response: Response) -> dict:
    """Kajian kejadian gempa bumi dan potensi tsunami terbaru."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="earthquake_latest",
        upstream_path="/api/v2/earthquake-tsunami/latest",
        ttl_seconds=900,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/press-release")
@router.get("/magma/press-releases")
async def get_press_release_list(
    response: Response,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=15, ge=1, le=100),
    volcode: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
) -> dict:
    """Daftar Laporan Khusus / Siaran Pers resmi PVMBG."""
    params = {"page": page, "limit": limit}
    if volcode:
        params["volcode"] = volcode
    if search:
        params["search"] = search
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="press_release",
        upstream_path="/api/v2/press-release",
        ttl_seconds=1800,
        params=params,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data


@router.get("/magma/cap/feed")
@router.get("/magma/cap-feed")
async def get_cap_feed(response: Response) -> dict:
    """Feed peringatan standar Common Alerting Protocol (CAP v1.2) dalam JSON."""
    data, data_source, age_seconds = await fetch_magma_resource(
        mock_key="cap_feed",
        upstream_path="/api/public/cap/feed",
        ttl_seconds=900,
        requires_auth=False,
        is_xml=True,
    )
    _apply_cache_headers(response, data_source, age_seconds)
    return data
