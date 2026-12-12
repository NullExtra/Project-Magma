"""Router geospasial eksternal (Open-Meteo, Nominatim, Overpass, OSRM, Golden Time)."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Response

from app.modules.external_geo.service import (
    build_evacuation_points_plan,
    fetch_open_meteo_elevation,
    fetch_open_meteo_weather,
    search_nominatim_address,
)
from app.modules.magma.service import validate_indonesia_coordinates

router = APIRouter(prefix="/geo", tags=["external-geo"])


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


@router.get("/search")
async def search_address(
    response: Response,
    q: str = Query(..., min_length=3, description="Kata kunci alamat/wilayah Indonesia"),
) -> dict:
    """Pencarian alamat awam melalui OSM Nominatim bercache."""
    results, data_source, age_seconds = await search_nominatim_address(q)
    response.headers["X-Data-Source"] = data_source
    response.headers["X-Cache-Age-Seconds"] = str(age_seconds)
    return {
        "success": True,
        "data_source": data_source,
        "source_status": data_source,
        "results": results,
    }


@router.get("/weather")
async def get_weather_context(
    response: Response,
    lat: float = Query(...),
    lng: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
) -> dict:
    """Mengambil konteks cuaca & arah angin Open-Meteo (terpisah dari KRB/ZKGT resmi)."""
    resolved_lng = _resolve_lng(lng, lon)
    validate_indonesia_coordinates(lat, resolved_lng)
    weather, data_source, age_seconds = await fetch_open_meteo_weather(lat, resolved_lng)
    response.headers["X-Data-Source"] = data_source
    response.headers["X-Cache-Age-Seconds"] = str(age_seconds)
    return {
        "success": True,
        "data_source": data_source,
        "source_status": data_source,
        "weather_context": weather,
    }


@router.get("/elevation")
async def get_point_elevation(
    response: Response,
    lat: float = Query(...),
    lng: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
) -> dict:
    """Mengambil elevasi permukaan (mdpl) melalui Open-Meteo /v1/elevation."""
    resolved_lng = _resolve_lng(lng, lon)
    validate_indonesia_coordinates(lat, resolved_lng)
    elevations, data_source, age_seconds = await fetch_open_meteo_elevation([(lat, resolved_lng)])
    response.headers["X-Data-Source"] = data_source
    response.headers["X-Cache-Age-Seconds"] = str(age_seconds)
    return {
        "success": True,
        "data_source": data_source,
        "source_status": data_source,
        "lat": lat,
        "lng": resolved_lng,
        "elevation_m": elevations[0] if elevations else None,
    }


@router.get("/evacuation-points")
async def get_evacuation_points(
    response: Response,
    lat: float = Query(...),
    lng: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
    radius_m: int = Query(default=4000, ge=3000, le=5000),
    hazard_type: str = Query(default="volcano"),
) -> dict:
    """Mencari faskes & titik kumpul terdekat lengkap dengan elevasi, rute GeoJSON, dan Golden Time."""
    resolved_lng = _resolve_lng(lng, lon)
    validate_indonesia_coordinates(lat, resolved_lng)
    plan, data_source = await build_evacuation_points_plan(
        lat=lat,
        lng=resolved_lng,
        radius_m=radius_m,
        hazard_type=hazard_type,
        max_points=3,
    )
    response.headers["X-Data-Source"] = data_source
    return plan
