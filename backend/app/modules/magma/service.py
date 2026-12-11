"""Layanan akses MAGMA Open API v2 (Backend-Only) dengan mode mock/live dan cache SQLite."""

import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple

import httpx
from fastapi import HTTPException

from app.core.cache_manager import get_cache_manager
from app.core.config import get_settings
from app.core.snapshot_loader import load_snapshot_json
from app.core.token_vault import TokenVaultError, get_token_vault

HTTP_TIMEOUT_SECONDS = 15.0
LAT_MIN_INDONESIA = -11.5
LAT_MAX_INDONESIA = 6.5
LNG_MIN_INDONESIA = 94.5
LNG_MAX_INDONESIA = 141.5

ADVISORY_DISCLAIMER = "Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)"


def validate_indonesia_coordinates(lat: float, lng: float) -> None:
    """Memvalidasi rentang koordinat wilayah Indonesia sesuai dokumentasi my-location."""
    if not (LAT_MIN_INDONESIA <= lat <= LAT_MAX_INDONESIA) or not (
        LNG_MIN_INDONESIA <= lng <= LNG_MAX_INDONESIA
    ):
        raise HTTPException(
            status_code=400,
            detail={
                "success": False,
                "error_code": "COORDINATES_OUT_OF_RANGE",
                "message_id": (
                    f"Koordinat harus berada di cakupan Indonesia "
                    f"(lat {LAT_MIN_INDONESIA}..{LAT_MAX_INDONESIA}, "
                    f"lng {LNG_MIN_INDONESIA}..{LNG_MAX_INDONESIA})."
                ),
            },
        )


def parse_cap_atom_xml(xml_text: str) -> Dict[str, Any]:
    """Mengurai feed Atom XML CAP v1.2 PVMBG menjadi struktur JSON snake_case."""
    root = ET.fromstring(xml_text)
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    title_el = root.find("atom:title", ns) or root.find("title")
    updated_el = root.find("atom:updated", ns) or root.find("updated")
    entries = []
    raw_entries = root.findall("atom:entry", ns) or root.findall("entry")
    for entry in raw_entries:
        id_el = entry.find("atom:id", ns) or entry.find("id")
        e_title_el = entry.find("atom:title", ns) or entry.find("title")
        e_upd_el = entry.find("atom:updated", ns) or entry.find("updated")
        link_el = entry.find("atom:link", ns) or entry.find("link")
        summary_el = entry.find("atom:summary", ns) or entry.find("summary")
        entries.append(
            {
                "entry_id": (id_el.text or "").strip() if id_el is not None else "",
                "title": (e_title_el.text or "").strip() if e_title_el is not None else "",
                "updated_iso": (e_upd_el.text or "").strip() if e_upd_el is not None else "",
                "link": link_el.attrib.get("href", "") if link_el is not None else "",
                "summary": (summary_el.text or "").strip() if summary_el is not None else "",
            }
        )
    return {
        "success": True,
        "feed_title": (title_el.text or "").strip()
        if title_el is not None
        else "MAGMA Indonesia — Volcano Alerts (CAP)",
        "updated_iso": (updated_el.text or "").strip()
        if updated_el is not None
        else datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "entries": entries,
    }


def normalize_my_location_payload(raw_data: Dict[str, Any]) -> Dict[str, Any]:
    """Menjaga data resmi PVMBG tanpa modifikasi serta menegakkan disclaimer volcano_advisory."""
    data_block = raw_data.get("data") if isinstance(raw_data, dict) and "data" in raw_data else raw_data
    if not isinstance(data_block, dict):
        data_block = {}

    volcano_raw = data_block.get("volcano")
    advisory_raw = data_block.get("volcano_advisory")
    gm_raw = data_block.get("ground_movement")
    eq_raw = data_block.get("earthquake")
    tsunami_raw = data_block.get("tsunami")

    advisory_block = {
        "is_provisional": bool(advisory_raw),
        "disclaimer_label": ADVISORY_DISCLAIMER,
        "remark": advisory_raw.get("remark") if isinstance(advisory_raw, dict) else None,
    }

    volcano_krb = None
    if isinstance(volcano_raw, dict):
        volcano_krb = {
            "volcano_name": volcano_raw.get("namobj"),
            "krb_level": volcano_raw.get("indga"),
            "remark": volcano_raw.get("remark"),
        }

    ground_movement_zkgt = None
    if isinstance(gm_raw, dict):
        ground_movement_zkgt = {
            "level": gm_raw.get("unsur"),
            "description": gm_raw.get("keterangan"),
            "zone_name": gm_raw.get("zona"),
        }

    earthquake_krb = None
    if isinstance(eq_raw, dict):
        earthquake_krb = {
            "class_name": eq_raw.get("kelas"),
            "mmi_description": eq_raw.get("namobj"),
        }

    tsunami_krb = None
    if isinstance(tsunami_raw, dict):
        tsunami_krb = {
            "level": tsunami_raw.get("unsur"),
            "area": tsunami_raw.get("wilayah"),
            "year": tsunami_raw.get("tahun"),
        }

    return {
        "administrative_area": {
            "province": str(data_block.get("provinsi") or ""),
            "city_regency": str(data_block.get("kab_kota") or ""),
        },
        "official_hazard": {
            "source_label": "Data Resmi PVMBG (Tidak Dimodifikasi)",
            "volcano_krb": volcano_krb,
            "volcano_advisory": advisory_block,
            "ground_movement_zkgt": ground_movement_zkgt,
            "earthquake_krb": earthquake_krb,
            "tsunami_krb": tsunami_krb,
        },
    }


async def _fetch_live_v2(path: str, params: Optional[dict] = None) -> Any:
    """Memanggil endpoint /api/v2/** PVMBG menggunakan TokenVault persisten."""
    settings = get_settings()
    vault = get_token_vault()
    token = await vault.get_valid_token()
    url = f"{settings.PVMBG_API_BASE_URL.rstrip('/')}{path}"
    async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
        response = await client.get(
            url,
            params=params,
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        )
        if response.status_code == 401:
            vault.invalidate_token()
            refreshed = await vault.get_valid_token(force_refresh=True)
            response = await client.get(
                url,
                params=params,
                headers={"Authorization": f"Bearer {refreshed}", "Accept": "application/json"},
            )
        response.raise_for_status()
        return response.json()


async def _fetch_live_public(path: str, params: Optional[dict] = None, is_xml: bool = False) -> Any:
    """Memanggil endpoint publik PVMBG (my-location atau CAP XML) tanpa Bearer token."""
    settings = get_settings()
    url = f"{settings.PVMBG_API_BASE_URL.rstrip('/')}{path}"
    async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        if is_xml:
            return parse_cap_atom_xml(response.text)
        return response.json()


def _load_mock_endpoint(mock_key: str, query_params: Optional[dict] = None) -> Any:
    """Mengambil data mock dari backend/snapshots/ sesuai endpoint yang diminta."""
    dashboard = load_snapshot_json("magma_dashboard_sample.json")
    feeds = load_snapshot_json("magma_feeds_sample.json")

    if mock_key == "volcano_list_status":
        return {"url": "https://vsi.esdm.go.id", "latest": dashboard["volcano_status_summary"]}
    if mock_key == "volcano_var":
        return feeds["volcano_var"]
    if mock_key == "volcano_ven_latest":
        return {"success": True, "data": dashboard["latest_events"]["ven_latest"]}
    if mock_key == "volcano_vona_latest":
        return feeds["vona_latest"]
    if mock_key == "volcano_visual":
        payload = feeds["visual"]
        volcano_code = (query_params or {}).get("volcano_code")
        search = ((query_params or {}).get("search") or "").strip().lower()
        items = payload["data"]["data"]
        if volcano_code:
            items = [i for i in items if i["volcano_code"].upper() == volcano_code.upper()]
        if search:
            items = [
                i
                for i in items
                if search in i["volcano_name"].lower() or search in i["station"].lower()
            ]
        return {
            "success": True,
            "data": {"total": len(items), "offset": 0, "limit": len(items), "data": items},
        }
    if mock_key == "volcano_helicorder":
        payload = feeds["helicorder"]
        volcano_code = (query_params or {}).get("volcano_code")
        search = ((query_params or {}).get("search") or "").strip().lower()
        items = payload["data"]["data"]
        if volcano_code:
            items = [i for i in items if i["volcano_code"].upper() == volcano_code.upper()]
        if search:
            items = [i for i in items if search in i["volcano_name"].lower()]
        return {
            "success": True,
            "data": {"total": len(items), "offset": 0, "limit": len(items), "data": items},
        }
    if mock_key == "ground_movement_latest":
        gm = dashboard["latest_events"]["ground_movement_latest"]
        return {
            "success": True,
            "data": {
                "laporan": {
                    "id": gm["id"],
                    "peta": None,
                    "pelapor": "Tim Tanggap Darurat PVMBG",
                    "judul": gm["judul"],
                    "local_datetime": gm["local_datetime"],
                    "time_zone": "WIB",
                    "tingkat_kerentanan": [],
                    "deskripsi": f"<p>{gm['judul']} ({gm['kabupaten_kota']}, {gm['provinsi']}).</p>",
                    "foto_sosialisasi": None,
                    "foto_kejadian": [],
                },
                "rekomendasi": [
                    "<p>Waspadai retakan tanah dan hindari lereng terjal saat hujan deras.</p>"
                ],
                "share": {"url": "https://magma.esdm.go.id", "description": gm["judul"]},
            },
        }
    if mock_key == "earthquake_latest":
        return {"success": True, "data": dashboard["latest_events"]["earthquake_latest"]}
    if mock_key == "press_release":
        return feeds["press_release"]
    if mock_key == "cap_feed":
        return {"success": True, **feeds["cap_feed"]}
    if mock_key == "dashboard":
        return dashboard
    raise KeyError(f"Mock key tidak dikenal: {mock_key}")


async def fetch_magma_resource(
    mock_key: str,
    upstream_path: str,
    ttl_seconds: int,
    params: Optional[dict] = None,
    requires_auth: bool = True,
    is_xml: bool = False,
) -> Tuple[Any, str, int]:
    """Mengambil data MAGMA sesuai DATA_MODE (mock vs live) dengan cache SQLite."""
    settings = get_settings()
    if settings.DATA_MODE.lower() != "live":
        return _load_mock_endpoint(mock_key, params), "mock", 0

    cache_mgr = get_cache_manager()

    async def _fetcher() -> Any:
        if requires_auth:
            return await _fetch_live_v2(upstream_path, params=params)
        return await _fetch_live_public(upstream_path, params=params, is_xml=is_xml)

    try:
        return await cache_mgr.get_or_fetch(
            namespace="magma",
            endpoint=upstream_path,
            ttl_seconds=ttl_seconds,
            fetcher=_fetcher,
            params=params,
            fallback_loader=lambda: _load_mock_endpoint(mock_key, params),
        )
    except TokenVaultError:
        return _load_mock_endpoint(mock_key, params), "mock", 0


async def fetch_my_location_official(lat: float, lng: float) -> Tuple[Dict[str, Any], str, int]:
    """Mengambil status kerentanan resmi /api/public/geohazard/my-location tanpa mengubah nilai."""
    validate_indonesia_coordinates(lat, lng)
    rounded_lat = round(lat, 4)
    rounded_lng = round(lng, 4)

    def _mock_my_location() -> Dict[str, Any]:
        sample = load_snapshot_json("location_risk_sample.json")
        return {
            "administrative_area": sample["administrative_area"],
            "official_hazard": sample["official_hazard"],
        }

    settings = get_settings()
    if settings.DATA_MODE.lower() != "live":
        return _mock_my_location(), "mock", 0

    cache_mgr = get_cache_manager()

    async def _fetcher() -> Dict[str, Any]:
        raw = await _fetch_live_public(
            "/api/public/geohazard/my-location",
            params={"lat": rounded_lat, "lng": rounded_lng},
        )
        return normalize_my_location_payload(raw)

    return await cache_mgr.get_or_fetch(
        namespace="magma_geo",
        endpoint="/api/public/geohazard/my-location",
        ttl_seconds=1800,
        fetcher=_fetcher,
        params={"lat": rounded_lat, "lng": rounded_lng},
        fallback_loader=_mock_my_location,
    )
