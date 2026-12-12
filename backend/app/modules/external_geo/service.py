"""Layanan proxy bercache untuk Open-Meteo, OSM Nominatim, Overpass, dan OSRM."""

import math
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.cache_manager import get_cache_manager
from app.core.config import get_settings
from app.core.snapshot_loader import load_snapshot_json

OPEN_METEO_TIMEOUT = httpx.Timeout(connect=3.0, read=6.0, write=4.0, pool=4.0)
NOMINATIM_TIMEOUT = httpx.Timeout(connect=3.0, read=6.0, write=4.0, pool=4.0)
OVERPASS_TIMEOUT = httpx.Timeout(connect=3.0, read=10.0, write=4.0, pool=4.0)
OSRM_TIMEOUT = httpx.Timeout(connect=2.5, read=4.5, write=3.0, pool=3.0)

COMPASS_LABELS = [
    "Utara",
    "Timur Laut",
    "Timur",
    "Tenggara",
    "Selatan",
    "Barat Daya",
    "Barat",
    "Barat Laut",
]


def build_osrm_rate_group(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
) -> str:
    """Membuat kunci anti-polling OSRM per pasangan koordinat asal-tujuan terbulatkan."""
    return (
        f"osrm:foot:{round(origin_lat, 4)},{round(origin_lng, 4)}"
        f"->{round(dest_lat, 4)},{round(dest_lng, 4)}"
    )


def format_wind_direction_label(degrees: Optional[float]) -> str:
    """Mengubah sudut arah angin (derajat meteorologi asal angin) ke teks ramah awam."""
    if degrees is None:
        return "Tidak diketahui"
    origin_idx = int(((degrees % 360) + 22.5) // 45) % 8
    target_idx = (origin_idx + 4) % 8
    return f"{COMPASS_LABELS[origin_idx]} -> {COMPASS_LABELS[target_idx]}"


def haversine_distance_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Menghitung jarak permukaan bumi (meter) antara dua koordinat GPS."""
    radius_earth_m = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lam = math.radians(lng2 - lng1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lam / 2) ** 2
    return 2 * radius_earth_m * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def calculate_golden_time_minutes(
    distance_m: float,
    elevation_delta_m: Optional[float] = None,
) -> Dict[str, int]:
    """Menghitung estimasi waktu tempuh jalan kaki dalam 3 profil awam (menit)."""
    km = max(0.05, distance_m / 1000.0)
    uphill_penalty_m = max(0.0, elevation_delta_m or 0.0) / 100.0
    fast_adult = max(1, round((km / 4.8) * 60 + uphill_penalty_m * 4))
    with_elderly_child = max(2, round((km / 3.0) * 60 + uphill_penalty_m * 7))
    night_mode = max(2, round(with_elderly_child * 1.15))
    return {
        "fast_adult": fast_adult,
        "with_elderly_child": with_elderly_child,
        "night_mode": night_mode,
    }


def build_compass_fallback_route(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
) -> Dict[str, Any]:
    """Menghasilkan rute garis lurus kompas (LineString) bila OSRM publik timeout."""
    distance_m = round(haversine_distance_meters(origin_lat, origin_lng, dest_lat, dest_lng))
    return {
        "distance_m": int(distance_m),
        "routing_source": "compass_fallback",
        "source_status": "compass_fallback",
        "route_geojson": {
            "type": "LineString",
            "coordinates": [
                [round(origin_lng, 6), round(origin_lat, 6)],
                [round(dest_lng, 6), round(dest_lat, 6)],
            ],
        },
    }


async def fetch_open_meteo_weather(lat: float, lng: float) -> Tuple[Dict[str, Any], str, int]:
    """Mengambil curah hujan 24-72 jam dan angin live dari Open-Meteo (terpisah dari KRB/ZKGT)."""
    settings = get_settings()
    rounded_lat = round(lat, 3)
    rounded_lng = round(lng, 3)

    def _mock_weather() -> Dict[str, Any]:
        sample = load_snapshot_json("location_risk_sample.json")
        return sample["weather_context"]

    if settings.DATA_MODE.lower() != "live":
        return _mock_weather(), "mock", 0

    cache_mgr = get_cache_manager()

    async def _fetcher() -> Dict[str, Any]:
        async with httpx.AsyncClient(timeout=OPEN_METEO_TIMEOUT) as client:
            resp = await client.get(
                settings.OPEN_METEO_WEATHER_URL,
                params={
                    "latitude": rounded_lat,
                    "longitude": rounded_lng,
                    "current": "precipitation,wind_speed_10m,wind_direction_10m",
                    "hourly": "precipitation",
                    "past_days": 3,
                    "forecast_days": 1,
                },
            )
            resp.raise_for_status()
            raw = resp.json()

        current = raw.get("current") or {}
        hourly_rain = (raw.get("hourly") or {}).get("precipitation") or []
        valid_hourly = [float(v or 0.0) for v in hourly_rain[:72]]
        rain_24h = round(sum(valid_hourly[-24:]) if len(valid_hourly) >= 24 else sum(valid_hourly), 1)
        rain_72h = round(sum(valid_hourly), 1)
        wind_deg = current.get("wind_direction_10m")
        return {
            "source_label": "Konteks Cuaca Open-Meteo (Terpisah dari Zona KRB/ZKGT)",
            "rain_current_mm": round(float(current.get("precipitation") or 0.0), 1),
            "rain_24h_mm": rain_24h,
            "rain_72h_mm": rain_72h,
            "wind_speed_kmh": round(float(current.get("wind_speed_10m") or 0.0), 1),
            "wind_direction_deg": int(wind_deg) if wind_deg is not None else 0,
            "wind_direction_label": format_wind_direction_label(wind_deg),
        }

    return await cache_mgr.get_or_fetch(
        namespace="open_meteo_weather",
        endpoint="/v1/forecast",
        ttl_seconds=1800,
        fetcher=_fetcher,
        params={"lat": rounded_lat, "lng": rounded_lng},
        fallback_loader=_mock_weather,
        fallback_source_label="fallback",
    )


async def fetch_open_meteo_elevation(
    points: List[Tuple[float, float]],
) -> Tuple[List[float], str, int]:
    """Mengambil elevasi (mdpl) melalui Open-Meteo /v1/elevation dengan cache 24 jam."""
    if not points:
        return [], "mock", 0

    settings = get_settings()
    rounded_points = [(round(p[0], 4), round(p[1], 4)) for p in points]

    def _mock_elevation() -> List[float]:
        return [412.0 for _ in rounded_points]

    if settings.DATA_MODE.lower() != "live":
        return _mock_elevation(), "mock", 0

    cache_mgr = get_cache_manager()
    lat_str = ",".join(str(p[0]) for p in rounded_points)
    lng_str = ",".join(str(p[1]) for p in rounded_points)

    async def _fetcher() -> List[float]:
        async with httpx.AsyncClient(timeout=OPEN_METEO_TIMEOUT) as client:
            resp = await client.get(
                settings.OPEN_METEO_ELEVATION_URL,
                params={"latitude": lat_str, "longitude": lng_str},
            )
            resp.raise_for_status()
            data = resp.json()
            elevations = data.get("elevation") or []
            if len(elevations) < len(rounded_points):
                raise ValueError("Respons elevasi Open-Meteo tidak lengkap.")
            return [round(float(val), 1) for val in elevations[: len(rounded_points)]]

    return await cache_mgr.get_or_fetch(
        namespace="open_meteo_elevation",
        endpoint="/v1/elevation",
        ttl_seconds=86400,
        fetcher=_fetcher,
        params={"lat": lat_str, "lng": lng_str},
        fallback_loader=_mock_elevation,
        fallback_source_label="fallback",
    )


async def search_nominatim_address(query_text: str) -> Tuple[List[Dict[str, Any]], str, int]:
    """Mencari alamat awam di Indonesia via OSM Nominatim dengan User-Agent khusus & cache."""
    cleaned = query_text.strip()
    if len(cleaned) < 3:
        return [], "mock", 0

    def _mock_search() -> List[Dict[str, Any]]:
        return [
            {
                "display_name": f"{cleaned} (Data Mock Lokal — Cangkringan, Sleman, DI Yogyakarta)",
                "lat": -7.651,
                "lng": 110.459,
                "osm_type": "node",
                "place_type": "village",
            }
        ]

    settings = get_settings()
    if settings.DATA_MODE.lower() != "live":
        return _mock_search(), "mock", 0

    cache_mgr = get_cache_manager()

    async def _fetcher() -> List[Dict[str, Any]]:
        url = f"{settings.NOMINATIM_BASE_URL.rstrip('/')}/search"
        async with httpx.AsyncClient(timeout=NOMINATIM_TIMEOUT) as client:
            resp = await client.get(
                url,
                params={"q": cleaned, "format": "jsonv2", "countrycodes": "id", "limit": 5},
                headers={"User-Agent": settings.NOMINATIM_USER_AGENT},
            )
            resp.raise_for_status()
            rows = resp.json()
        return [
            {
                "display_name": str(r.get("display_name") or ""),
                "lat": float(r["lat"]),
                "lng": float(r["lon"]),
                "osm_type": str(r.get("osm_type") or ""),
                "place_type": str(r.get("type") or ""),
            }
            for r in rows
        ]

    return await cache_mgr.get_or_fetch(
        namespace="nominatim",
        endpoint="/search",
        ttl_seconds=86400,
        fetcher=_fetcher,
        params={"q": cleaned.lower()},
        fallback_loader=_mock_search,
        fallback_source_label="fallback",
    )


async def fetch_overpass_facilities(
    lat: float,
    lng: float,
    radius_m: int = 4000,
) -> Tuple[List[Dict[str, Any]], str, int]:
    """Mencari RS, Puskesmas, Masjid, Sekolah, dan Lapangan dalam radius 3-5 km via Overpass."""
    clamped_radius = max(3000, min(5000, int(radius_m)))
    rounded_lat = round(lat, 3)
    rounded_lng = round(lng, 3)

    def _mock_overpass() -> List[Dict[str, Any]]:
        sample = load_snapshot_json("evacuation_points_sample.json")
        return [
            {
                "point_id": p["point_id"],
                "name": p["name"],
                "category": p["category"],
                "lat": p["lat"],
                "lng": p["lng"],
            }
            for p in sample["points"]
        ]

    settings = get_settings()
    if settings.DATA_MODE.lower() != "live":
        return _mock_overpass(), "mock", 0

    cache_mgr = get_cache_manager()

    async def _fetcher() -> List[Dict[str, Any]]:
        overpass_ql = (
            f"[out:json][timeout:10];("
            f'node["amenity"~"hospital|clinic|place_of_worship|school"](around:{clamped_radius},{rounded_lat},{rounded_lng});'
            f'way["amenity"~"hospital|clinic|place_of_worship|school"](around:{clamped_radius},{rounded_lat},{rounded_lng});'
            f'way["leisure"~"pitch|park"](around:{clamped_radius},{rounded_lat},{rounded_lng});'
            f");out center 15;"
        )
        async with httpx.AsyncClient(timeout=OVERPASS_TIMEOUT) as client:
            resp = await client.post(
                settings.OVERPASS_BASE_URL,
                data={"data": overpass_ql},
                headers={"User-Agent": settings.NOMINATIM_USER_AGENT},
            )
            resp.raise_for_status()
            elements = resp.json().get("elements") or []

        parsed: List[Dict[str, Any]] = []
        for el in elements:
            tags = el.get("tags") or {}
            center = el.get("center") or {}
            item_lat = el.get("lat") if el.get("lat") is not None else center.get("lat")
            item_lng = el.get("lon") if el.get("lon") is not None else center.get("lon")
            if item_lat is None or item_lng is None:
                continue
            amenity = tags.get("amenity") or tags.get("leisure") or "facility"
            category = "health_facility" if amenity in ("hospital", "clinic") else "gathering_point"
            name = tags.get("name") or f"Titik Aman ({amenity})"
            parsed.append(
                {
                    "point_id": f"osm_{el.get('type', 'node')}_{el.get('id')}",
                    "name": str(name),
                    "category": category,
                    "lat": float(item_lat),
                    "lng": float(item_lng),
                }
            )
        parsed.sort(
            key=lambda p: haversine_distance_meters(rounded_lat, rounded_lng, p["lat"], p["lng"])
        )
        return parsed[:5]

    return await cache_mgr.get_or_fetch(
        namespace="overpass",
        endpoint="/api/interpreter",
        ttl_seconds=21600,
        fetcher=_fetcher,
        params={"lat": rounded_lat, "lng": rounded_lng, "radius_m": clamped_radius},
        fallback_loader=_mock_overpass,
        fallback_source_label="fallback",
    )


async def fetch_osrm_foot_route(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
) -> Dict[str, Any]:
    """Mengambil rute jalan kaki GeoJSON dari OSRM dengan anti-polling per rute dan compass fallback."""
    settings = get_settings()
    if settings.DATA_MODE.lower() != "live":
        return build_compass_fallback_route(origin_lat, origin_lng, dest_lat, dest_lng)

    cache_mgr = get_cache_manager()
    params = {
        "o_lat": round(origin_lat, 4),
        "o_lng": round(origin_lng, 4),
        "d_lat": round(dest_lat, 4),
        "d_lng": round(dest_lng, 4),
    }
    rate_group = build_osrm_rate_group(origin_lat, origin_lng, dest_lat, dest_lng)

    async def _fetcher() -> Dict[str, Any]:
        route_url = (
            f"{settings.OSRM_BASE_URL.rstrip('/')}/route/v1/foot/"
            f"{params['o_lng']},{params['o_lat']};{params['d_lng']},{params['d_lat']}"
        )
        async with httpx.AsyncClient(timeout=OSRM_TIMEOUT) as client:
            resp = await client.get(
                route_url,
                params={"overview": "full", "geometries": "geojson"},
            )
            resp.raise_for_status()
            payload = resp.json()
        routes = payload.get("routes") or []
        if not routes:
            raise ValueError("OSRM tidak mengembalikan rute.")
        first_route = routes[0]
        return {
            "distance_m": int(round(float(first_route.get("distance") or 0))),
            "routing_source": "osrm",
            "route_geojson": first_route.get("geometry"),
        }

    result, route_source, _age = await cache_mgr.get_or_fetch(
        namespace="osrm",
        endpoint="/route/v1/foot",
        ttl_seconds=21600,
        fetcher=_fetcher,
        params=params,
        fallback_loader=lambda: build_compass_fallback_route(
            origin_lat, origin_lng, dest_lat, dest_lng
        ),
        rate_group=rate_group,
        fallback_source_label="compass_fallback",
    )
    normalized = dict(result)
    normalized["source_status"] = (
        "compass_fallback"
        if normalized.get("routing_source") == "compass_fallback"
        else route_source
    )
    return normalized


async def build_evacuation_points_plan(
    lat: float,
    lng: float,
    radius_m: int = 4000,
    hazard_type: str = "volcano",
    max_points: int = 3,
) -> Tuple[Dict[str, Any], str]:
    """Menyusun daftar titik aman/faskes lengkap dengan elevasi, rute GeoJSON, dan Golden Time."""
    settings = get_settings()
    if settings.DATA_MODE.lower() != "live":
        sample = load_snapshot_json("evacuation_points_sample.json")
        points = sample["points"][:max_points]
        return {
            "success": True,
            "hazard_type": hazard_type,
            "source_status": {
                "facilities": "mock",
                "elevation": "mock",
                "routing": "mock",
                "routing_sources": [p.get("routing_source", "mock") for p in points],
            },
            "origin": sample["origin"],
            "points": points,
        }, "mock"

    facilities, fac_source, _age = await fetch_overpass_facilities(lat, lng, radius_m=radius_m)
    selected = facilities[:max_points]
    coord_pairs = [(lat, lng)] + [(f["lat"], f["lng"]) for f in selected]
    elevations, elev_source, _e_age = await fetch_open_meteo_elevation(coord_pairs)
    origin_elev = elevations[0] if elevations else None

    enriched_points: List[Dict[str, Any]] = []
    for idx, facility in enumerate(selected):
        dest_elev = elevations[idx + 1] if (idx + 1) < len(elevations) else None
        elev_delta = (
            round(dest_elev - origin_elev, 1)
            if dest_elev is not None and origin_elev is not None
            else None
        )
        route_info = await fetch_osrm_foot_route(lat, lng, facility["lat"], facility["lng"])
        golden_time = calculate_golden_time_minutes(route_info["distance_m"], elev_delta)

        profile_samples = (
            [round(origin_elev, 1), round((origin_elev + dest_elev) / 2, 1), round(dest_elev, 1)]
            if origin_elev is not None and dest_elev is not None
            else []
        )
        enriched_points.append(
            {
                "point_id": facility["point_id"],
                "name": facility["name"],
                "category": facility["category"],
                "lat": facility["lat"],
                "lng": facility["lng"],
                "elevation_m": dest_elev,
                "elevation_delta_m": elev_delta,
                "is_higher_ground": (elev_delta > 0) if elev_delta is not None else None,
                "distance_m": route_info["distance_m"],
                "routing_source": route_info["routing_source"],
                "source_status": route_info.get("source_status", route_info["routing_source"]),
                "route_geojson": route_info["route_geojson"],
                "golden_time_minutes": golden_time,
                "elevation_profile_samples": profile_samples,
            }
        )

    if hazard_type in ("tsunami", "lahar", "volcano"):
        enriched_points.sort(
            key=lambda item: (not bool(item.get("is_higher_ground")), item["distance_m"])
        )

    routing_sources = [pt["source_status"] for pt in enriched_points]
    unique_routing = set(routing_sources)
    routing_summary = (
        next(iter(unique_routing))
        if len(unique_routing) == 1
        else ("mixed" if unique_routing else "none")
    )

    return {
        "success": True,
        "hazard_type": hazard_type,
        "source_status": {
            "facilities": fac_source,
            "elevation": elev_source,
            "routing": routing_summary,
            "routing_sources": routing_sources,
        },
        "origin": {"lat": lat, "lng": lng, "elevation_m": origin_elev},
        "points": enriched_points,
    }, fac_source
